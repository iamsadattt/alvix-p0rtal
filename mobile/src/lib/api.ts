import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { clearTokens, getApiUrl, getTokens, saveTokens } from './storage';
import type { TokenPair } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type SessionExpiredListener = () => void;
let onSessionExpired: SessionExpiredListener | null = null;
export function setSessionExpiredListener(fn: SessionExpiredListener | null) {
  onSessionExpired = fn;
}

let inFlightRefresh: Promise<string | null> | null = null;

async function parseErrorMessage(res: Response): Promise<string> {
  if (res.status === 429) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  try {
    const body = await res.json();
    if (Array.isArray(body?.message)) return body.message.join(', ');
    if (typeof body?.message === 'string') return body.message;
  } catch {
    // ignore json parse errors
  }
  return res.statusText || `Request failed (${res.status})`;
}

/** Single-flight refresh so concurrent 401s share one rotating refresh request. */
export async function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefresh) return inFlightRefresh;

  inFlightRefresh = (async () => {
    const { refreshToken } = await getTokens();
    if (!refreshToken) return null;

    const baseUrl = await getApiUrl();
    const res = await fetch(`${baseUrl}/auth/mobile/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      await clearTokens();
      onSessionExpired?.();
      return null;
    }
    const pair = (await res.json()) as TokenPair;
    await saveTokens(pair.accessToken, pair.refreshToken);
    return pair.accessToken;
  })();

  try {
    return await inFlightRefresh;
  } finally {
    inFlightRefresh = null;
  }
}

interface RequestOptions extends RequestInit {
  skipAuth?: boolean;
  _retried?: boolean;
}

export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<T> {
  const { skipAuth = false, _retried = false, headers: customHeaders, ...rest } = options;
  const baseUrl = await getApiUrl();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string> | undefined),
  };

  if (!skipAuth) {
    const { accessToken } = await getTokens();
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  }

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, { ...rest, headers });
  } catch {
    throw new ApiError(
      `Cannot reach server at ${baseUrl}. Check that the backend is running and your Server URL is correct.`,
      0,
    );
  }

  if (res.status === 401 && !skipAuth && !_retried) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return api<T>(path, { ...options, _retried: true });
    }
  }

  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res), res.status);
  }

  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export const post = <T = unknown>(path: string, body: unknown = {}, opts?: RequestOptions) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(body), ...opts });

export const patch = <T = unknown>(path: string, body: unknown, opts?: RequestOptions) =>
  api<T>(path, { method: 'PATCH', body: JSON.stringify(body), ...opts });

export const del = <T = unknown>(path: string, opts?: RequestOptions) =>
  api<T>(path, { method: 'DELETE', ...opts });

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Downloads an authenticated binary file (PDF or Excel) with Bearer header and opens the native share sheet. */
export async function downloadAndShareFile(
  apiPath: string,
  filename: string,
  mimeType: string,
  uti?: string,
): Promise<void> {
  const baseUrl = await getApiUrl();
  const url = `${baseUrl}${apiPath}`;

  let { accessToken } = await getTokens();
  if (!accessToken) {
    accessToken = await refreshAccessToken();
  }
  if (!accessToken) throw new ApiError('Session expired. Please sign in again.', 401);

  if (Platform.OS === 'web') {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
    if (!res.ok) throw new ApiError(await parseErrorMessage(res), res.status);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    window.open(objectUrl, '_blank');
    return;
  }

  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  const destination = new File(Paths.cache, safeName);

  const attempt = async (token: string) => {
    const task = File.createDownloadTask(url, destination, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return task.downloadAsync();
  };

  let file: File | null;
  try {
    file = await attempt(accessToken);
  } catch {
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      throw new ApiError('Could not download file. Please check your connection or sign in again.', 401);
    }
    file = await attempt(refreshed);
  }
  if (!file) throw new ApiError('Download was cancelled.', 0);

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType,
      dialogTitle: safeName,
      UTI: uti,
    });
  } else {
    throw new ApiError('Sharing is not available on this device.', 0);
  }
}

/** Downloads an authenticated PDF with Bearer header and opens the native share/preview sheet. */
export async function downloadAndSharePdf(apiPath: string, filename: string): Promise<void> {
  const sep = apiPath.includes('?') ? '&' : '?';
  return downloadAndShareFile(`${apiPath}${sep}download=1`, filename, 'application/pdf', 'com.adobe.pdf');
}

/** Downloads an authenticated Excel (.xlsx) export and opens the native share sheet. */
export async function downloadAndShareXlsx(apiPath: string, filename: string): Promise<void> {
  return downloadAndShareFile(apiPath, filename, XLSX_MIME);
}
