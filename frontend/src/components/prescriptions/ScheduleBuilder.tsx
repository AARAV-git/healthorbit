import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { Button } from '@/components/common/Button';
import type { ScheduleEntry, ScheduleType } from '@/types';

interface Props { scheduleType: ScheduleType; value: ScheduleEntry[]; onChange: (v: ScheduleEntry[]) => void }

function TimesEditor({ times, onChange }: { times: string[]; onChange: (t: string[]) => void }) {
  const [draft, setDraft] = useState('08:00');
  const add = () => draft && !times.includes(draft) && onChange([...times, draft].sort());
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {times.map((t) => (
          <span key={t} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
            {t}
            <button type="button" onClick={() => onChange(times.filter((x) => x !== t))} aria-label={`Remove ${t}`}><X className="h-3 w-3" /></button>
          </span>
        ))}
        {times.length === 0 && <span className="text-xs text-danger-600">Add at least one time</span>}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <input type="time" value={draft} onChange={(e) => setDraft(e.target.value)} className="input w-32" aria-label="Dose time (IST)" />
        <Button type="button" size="sm" variant="secondary" onClick={add}><Plus className="h-3.5 w-3.5" />Add time</Button>
      </div>
    </div>
  );
}

const num = (v: string) => (v === '' ? undefined : Math.max(0, Number(v)));

/** Builds FIXED, VARIABLE (different doses per day-range), TAPERING and PRN schedules. Times are IST. */
export function ScheduleBuilder({ scheduleType, value, onChange }: Props) {
  if (scheduleType === 'PRN') {
    return <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">Taken only when needed. No reminders or missed-dose alerts are created.</p>;
  }
  const set = (i: number, patch: Partial<ScheduleEntry>) => onChange(value.map((e, idx) => (idx === i ? { ...e, ...patch } : e)));

  if (scheduleType === 'FIXED') {
    const e = value[0] ?? { fromDay: 1, times: ['08:00'], qty: 1 };
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><span className="label">Times each day (IST)</span><TimesEditor times={e.times} onChange={(times) => set(0, { times })} /></div>
        <div><label className="label">Quantity per dose</label><input type="number" min={0.25} step={0.25} value={e.qty} onChange={(ev) => set(0, { qty: Number(ev.target.value) })} className="input" /></div>
        <div><label className="label">Duration in days (optional)</label><input type="number" min={1} value={e.toDay ?? ''} onChange={(ev) => set(0, { toDay: num(ev.target.value) })} className="input" placeholder="Until prescription ends" /></div>
      </div>
    );
  }

  const addPeriod = () => {
    const last = value[value.length - 1];
    if (!last) return onChange([{ fromDay: 1, toDay: 5, times: ['08:00'], qty: 1 }]);
    const lastTo = last.toDay ?? last.fromDay + 6;
    const closed = value.map((x, i) => (i === value.length - 1 ? { ...x, toDay: lastTo } : x));
    onChange([...closed, { fromDay: lastTo + 1, times: last.times, qty: Math.max(0.5, last.qty - (scheduleType === 'TAPERING' ? 1 : 0)) }]);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">{scheduleType === 'TAPERING' ? 'Reduce the dose step by step. Day 1 is the prescription start date.' : 'Different doses or times in different day ranges. Day 1 is the prescription start date.'}</p>
      {value.map((e, i) => (
        <div key={i} className="rounded-md border border-slate-200 bg-slate-50/60 p-3">
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label">From day</label><input type="number" min={1} value={e.fromDay} onChange={(ev) => set(i, { fromDay: Number(ev.target.value) })} className="input" /></div>
            <div><label className="label">To day</label><input type="number" min={e.fromDay} value={e.toDay ?? ''} onChange={(ev) => set(i, { toDay: num(ev.target.value) })} className="input" placeholder={i === value.length - 1 ? 'No end' : ''} /></div>
            <div><label className="label">Qty / dose</label><input type="number" min={0.25} step={0.25} value={e.qty} onChange={(ev) => set(i, { qty: Number(ev.target.value) })} className="input" /></div>
          </div>
          <div className="mt-3"><span className="label">Times (IST)</span><TimesEditor times={e.times} onChange={(times) => set(i, { times })} /></div>
          {value.length > 1 && (
            <button type="button" onClick={() => onChange(value.filter((_, idx) => idx !== i))} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-danger-600 hover:underline"><Trash2 className="h-3.5 w-3.5" />Remove period</button>
          )}
        </div>
      ))}
      <Button type="button" size="sm" variant="secondary" onClick={addPeriod}><Plus className="h-4 w-4" />Add period</Button>
    </div>
  );
}
