import type { DealStage, TaskPriority, TaskStatus } from './types';

export const STAGES: { id: DealStage; label: string; color: string }[] = [
  { id: 'LEAD', label: 'Lead', color: 'var(--color-stage-lead)' },
  { id: 'QUALIFIED', label: 'Qualified', color: 'var(--color-stage-qualified)' },
  { id: 'PROPOSAL', label: 'Proposal', color: 'var(--color-stage-proposal)' },
  { id: 'NEGOTIATION', label: 'Negotiation', color: 'var(--color-stage-negotiation)' },
  { id: 'WON', label: 'Won', color: 'var(--color-stage-won)' },
  { id: 'LOST', label: 'Lost', color: 'var(--color-stage-lost)' },
];

export const stageMeta = (id: DealStage) => STAGES.find((s) => s.id === id)!;

export const STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
};

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const money = (n: number) => usd.format(n);
export const moneyShort = (n: number) => usdCompact.format(n);

export function shortDate(iso?: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

/** Days until a date: negative when overdue. */
export function daysUntil(iso: string) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const due = new Date(iso);
  due.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - start.getTime()) / 86400000);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/** yyyy-mm-dd for <input type="date">, from an ISO string. */
export function toDateInput(iso?: string | null) {
  return iso ? new Date(iso).toISOString().slice(0, 10) : '';
}
