import type { AdherenceStats, DoseEvent } from '@/types';
import { addDays } from './date';

/** Colour bands: green > 90%, amber 70-90%, red < 70%. The real maths stays in the backend. */
export type Band = 'good' | 'fair' | 'poor' | 'none';

export const band = (p: number | null | undefined): Band => (p == null ? 'none' : p > 90 ? 'good' : p >= 70 ? 'fair' : 'poor');

export const BAND_TEXT: Record<Band, string> = {
  good: 'text-success-600', fair: 'text-warning-600', poor: 'text-danger-600', none: 'text-slate-400',
};
export const BAND_STROKE: Record<Band, string> = {
  good: '#2E7D5B', fair: '#B7791F', poor: '#B4443C', none: '#CBD5E1',
};
export const BAND_BADGE: Record<Band, 'success' | 'warning' | 'danger' | 'neutral'> = {
  good: 'success', fair: 'warning', poor: 'danger', none: 'neutral',
};
export const BAND_LABEL: Record<Band, string> = { good: 'On track', fair: 'Needs attention', poor: 'At risk', none: 'No data' };

/** Weekly roll-up of the daily trend (weeks start Monday). */
export function weeklyTrend(trend: AdherenceStats['trend']) {
  const weeks = new Map<string, { taken: number; missed: number }>();
  for (const t of trend) {
    const d = new Date(`${t.date}T00:00:00Z`);
    const dow = (d.getUTCDay() + 6) % 7;
    const key = addDays(t.date, -dow);
    const w = weeks.get(key) ?? { taken: 0, missed: 0 };
    w.taken += t.taken; w.missed += t.missed;
    weeks.set(key, w);
  }
  return [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([weekStart, w]) => ({
    weekStart, taken: w.taken, missed: w.missed,
    adherencePct: w.taken + w.missed ? Math.round((1000 * w.taken) / (w.taken + w.missed)) / 10 : null,
  }));
}

export type DayStatus = 'all-taken' | 'some-missed' | 'all-missed' | 'pending' | 'none';

export function dayStatus(doses: DoseEvent[]): DayStatus {
  if (!doses.length) return 'none';
  const resolved = doses.filter((d) => d.status !== 'SCHEDULED');
  if (!resolved.length) return 'pending';
  const missed = resolved.filter((d) => d.status === 'MISSED').length;
  if (missed === 0) return 'all-taken';
  return missed === resolved.length ? 'all-missed' : 'some-missed';
}
