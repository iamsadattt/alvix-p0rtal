export const colors = {
  brand950: '#0a0f1e',
  brand900: '#0e1630',
  brand800: '#14213d',
  brand700: '#1a2d52',
  brand600: '#213868',
  accent600: '#1d4ed8',
  accent500: '#2563eb',
  accent400: '#3b82f6',
  accentSoft: '#eff6ff',
  purple: '#7c3aed',
  purpleBg: '#ede9fe',
  purpleBorder: '#c4b5fd',
  surface: '#f8fafc',
  card: '#ffffff',
  border: '#e2e8f0',
  borderSubtle: '#f1f5f9',
  muted: '#64748b',
  subtle: '#94a3b8',
  ink: '#0f172a',
  inkSoft: '#334155',
  ok: '#059669',
  okBg: '#d1fae5',
  okBorder: '#6ee7b7',
  bad: '#dc2626',
  badBg: '#fee2e2',
  badBorder: '#fca5a5',
  warn: '#d97706',
  warnBg: '#fef3c7',
  warnBorder: '#fcd34d',
  sky: '#0284c7',
  skyBg: '#e0f2fe',
  skyBorder: '#7dd3fc',
};

export interface BadgeTone {
  bg: string;
  fg: string;
  border: string;
}

export function statusTone(value: string): BadgeTone {
  switch (value.toUpperCase()) {
    case 'PENDING':
      return { bg: colors.warnBg, fg: colors.warn, border: colors.warnBorder };
    case 'DOCUMENTS_COLLECTED':
    case 'RECEIVED':
      return { bg: colors.skyBg, fg: colors.sky, border: colors.skyBorder };
    case 'SUBMITTED':
    case 'VISA_PROCESSING':
      return { bg: colors.purpleBg, fg: colors.purple, border: colors.purpleBorder };
    case 'OFFER_RECEIVED':
    case 'VERIFIED':
    case 'VISA_APPROVED':
      return { bg: colors.okBg, fg: colors.ok, border: colors.okBorder };
    case 'REJECTED':
    case 'CANCELLED':
      return { bg: colors.badBg, fg: colors.bad, border: colors.badBorder };
    default:
      return { bg: colors.borderSubtle, fg: colors.inkSoft, border: colors.border };
  }
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};
