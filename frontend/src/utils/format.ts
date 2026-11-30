import type { Medication, ScheduleEntry } from '@/types';

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

export const pct = (v: number | null | undefined) => (v == null ? '-' : `${Math.round(v)}%`);

/** "1 tablet, 500 mg, after food" */
export function doseText(d: { qty: number; form?: string; strength?: string; instructions?: string }): string {
  const form = d.form ? (d.qty === 1 ? d.form : `${d.form}s`) : d.qty === 1 ? 'dose' : 'doses';
  return [`${d.qty} ${form}`, d.strength, d.instructions].filter(Boolean).join(', ');
}

export function dayRange(e: ScheduleEntry): string {
  if (e.toDay == null) return `Day ${e.fromDay} onwards`;
  return e.fromDay === e.toDay ? `Day ${e.fromDay}` : `Days ${e.fromDay}-${e.toDay}`;
}

export function scheduleSummary(med: Medication): string[] {
  if (med.scheduleType === 'PRN') return ['Only when needed (no reminders)'];
  return med.schedule.map((e) => `${dayRange(e)}: ${e.times.join(', ')} - ${e.qty} per dose`);
}

export const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');
