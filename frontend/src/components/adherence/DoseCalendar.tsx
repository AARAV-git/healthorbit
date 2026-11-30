import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getDoseRange } from '@/api/doses';
import { DoseCard } from '@/components/doses/DoseCard';
import { dayStatus, type DayStatus } from '@/utils/adherence';
import { daysInMonth, istDateKey, todayIST } from '@/utils/date';
import { cn } from '@/utils/format';
import type { DoseEvent } from '@/types';

const CELL: Record<DayStatus, string> = {
  'all-taken': 'bg-success-100 text-success-700',
  'some-missed': 'bg-warning-100 text-warning-700',
  'all-missed': 'bg-danger-100 text-danger-700',
  pending: 'bg-brand-50 text-brand-700',
  none: 'bg-slate-50 text-slate-400',
};
const LEGEND: [DayStatus, string][] = [['all-taken', 'All taken'], ['some-missed', 'Some missed'], ['all-missed', 'All missed'], ['pending', 'Upcoming']];

/** Month grid colour-coded by taken / missed days. Click a day to see its doses. */
export function DoseCalendar({ patientId }: { patientId: string }) {
  const { t } = useTranslation();
  const today = todayIST();
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [selected, setSelected] = useState<string | null>(null);

  const total = daysInMonth(cursor.y, cursor.m);
  const pad = (n: number) => String(n).padStart(2, '0');
  const from = `${cursor.y}-${pad(cursor.m + 1)}-01`;
  const to = `${cursor.y}-${pad(cursor.m + 1)}-${pad(total)}`;

  const { data = [], isLoading } = useQuery({ queryKey: ['doses', 'range', patientId, from, to], queryFn: () => getDoseRange(patientId, from, to) });

  const byDay = useMemo(() => {
    const m = new Map<string, DoseEvent[]>();
    data.forEach((d) => { const k = istDateKey(d.scheduledAt); m.set(k, [...(m.get(k) ?? []), d]); });
    return m;
  }, [data]);

  const lead = (new Date(Date.UTC(cursor.y, cursor.m, 1)).getUTCDay() + 6) % 7; // Monday first
  const monthLabel = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(cursor.y, cursor.m, 1)));
  const move = (delta: number) => { const d = new Date(Date.UTC(cursor.y, cursor.m + delta, 1)); setCursor({ y: d.getUTCFullYear(), m: d.getUTCMonth() }); setSelected(null); };
  const selectedDoses = selected ? byDay.get(selected) ?? [] : [];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => move(-1)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Previous month"><ChevronLeft className="h-5 w-5" /></button>
        <h3 className="text-sm font-semibold text-slate-900">{monthLabel}</h3>
        <button onClick={() => move(1)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Next month"><ChevronRight className="h-5 w-5" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-slate-500">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className={cn('mt-1 grid grid-cols-7 gap-1.5', isLoading && 'opacity-60')}>
        {Array.from({ length: lead }).map((_, i) => <div key={`l${i}`} />)}
        {Array.from({ length: total }, (_, i) => i + 1).map((day) => {
          const key = `${cursor.y}-${pad(cursor.m + 1)}-${pad(day)}`;
          const status = dayStatus(byDay.get(key) ?? []);
          return (
            <button key={key} onClick={() => setSelected(key)} disabled={status === 'none'}
              className={cn('aspect-square rounded-md text-sm font-medium transition-shadow', CELL[status], key === today && 'ring-2 ring-brand-600', selected === key && 'ring-2 ring-slate-800', status !== 'none' && 'hover:shadow-md')}
              aria-label={`${key}: ${status}`}>{day}</button>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {LEGEND.map(([s, label]) => <li key={s} className="flex items-center gap-1.5"><span className={cn('h-3 w-3 rounded-sm', CELL[s].split(' ')[0])} />{label}</li>)}
      </ul>
      {selected && (
        <div className="mt-4 space-y-3">
          <h4 className="text-sm font-semibold text-slate-800">{selected}</h4>
          {selectedDoses.length === 0 ? <p className="text-sm text-slate-500">{t('doses.empty')}</p> : selectedDoses.map((d) => <DoseCard key={d.id} dose={d} readOnly />)}
        </div>
      )}
    </div>
  );
}
