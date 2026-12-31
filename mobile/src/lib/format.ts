import type { ApplicationStatus, DocumentStatus } from './types';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'PENDING',
  'DOCUMENTS_COLLECTED',
  'SUBMITTED',
  'OFFER_RECEIVED',
  'VISA_PROCESSING',
  'VISA_APPROVED',
  'REJECTED',
  'CANCELLED',
];

export const POSITIVE_PIPELINE: ApplicationStatus[] = [
  'PENDING',
  'DOCUMENTS_COLLECTED',
  'SUBMITTED',
  'OFFER_RECEIVED',
  'VISA_PROCESSING',
  'VISA_APPROVED',
];

export const DOCUMENT_STATUSES: DocumentStatus[] = [
  'PENDING',
  'RECEIVED',
  'VERIFIED',
  'REJECTED',
];

export function label(value: string): string {
  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\B\w+/g, (w) => w.toLowerCase());
}

export function fullName(first?: string | null, last?: string | null): string {
  return [first, last].filter(Boolean).join(' ').trim() || '—';
}

export function money(v: string | number | null | undefined): string {
  if (v == null || v === '') return '—';
  const num = Number(v);
  if (Number.isNaN(num)) return '—';
  return num.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  return dateStr.slice(0, 10);
}

export function daysUntil(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(dateStr.slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function urgencyLabel(dateStr?: string | null): string | null {
  const days = daysUntil(dateStr);
  if (days === null) return null;
  if (days < 0) return `Expired ${Math.abs(days)}d ago`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export function stageProgress(status: ApplicationStatus): { step: number; total: number; terminalBad: boolean } {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return { step: 0, total: POSITIVE_PIPELINE.length, terminalBad: true };
  }
  const idx = POSITIVE_PIPELINE.indexOf(status);
  return { step: idx >= 0 ? idx + 1 : 1, total: POSITIVE_PIPELINE.length, terminalBad: false };
}
