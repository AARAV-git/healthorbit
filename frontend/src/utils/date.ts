/** All time display goes through this file. Backend timestamps are UTC ISO strings; the UI shows IST. */
const TZ = 'Asia/Kolkata';

const fmt = (opts: Intl.DateTimeFormatOptions, locale = 'en-IN') => new Intl.DateTimeFormat(locale, { timeZone: TZ, ...opts });

export const formatTime = (iso: string) => fmt({ hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso));
export const formatDate = (iso: string) => fmt({ day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));
export const formatDateTime = (iso: string) => `${formatDate(iso)}, ${formatTime(iso)}`;
export const formatDay = (iso: string) => fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));

/** YYYY-MM-DD in IST for an ISO timestamp (or for now). */
export const istDateKey = (iso?: string | Date): string => {
  const d = iso ? new Date(iso) : new Date();
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
};

export const todayIST = () => istDateKey();

export function addDays(dateKey: string, n: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2 hours ago" style label. */
export function timeAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return formatDate(iso);
}

export const minutesUntil = (iso: string) => Math.round((new Date(iso).getTime() - Date.now()) / 60000);

export function daysInMonth(year: number, month0: number): number {
  return new Date(Date.UTC(year, month0 + 1, 0)).getUTCDate();
}
