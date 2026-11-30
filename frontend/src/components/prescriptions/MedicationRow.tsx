import { Trash2 } from 'lucide-react';
import { MED_FORMS, SCHEDULE_TYPES } from '@/config/constants';
import type { Medication, ScheduleEntry, ScheduleType } from '@/types';
import { cn, titleCase } from '@/utils/format';
import { ScheduleBuilder } from './ScheduleBuilder';

const DEFAULTS: Record<ScheduleType, ScheduleEntry[]> = {
  FIXED: [{ fromDay: 1, times: ['08:00'], qty: 1 }],
  VARIABLE: [{ fromDay: 1, toDay: 5, times: ['08:00', '20:00'], qty: 1 }, { fromDay: 6, times: ['08:00'], qty: 1 }],
  TAPERING: [{ fromDay: 1, toDay: 5, times: ['08:00'], qty: 3 }, { fromDay: 6, toDay: 10, times: ['08:00'], qty: 2 }, { fromDay: 11, times: ['08:00'], qty: 1 }],
  PRN: [],
};

export const emptyMedication = (): Medication => ({ name: '', strength: '', form: 'tablet', instructions: '', scheduleType: 'FIXED', schedule: DEFAULTS.FIXED });

interface Props { index: number; value: Medication; onChange: (m: Medication) => void; onRemove?: () => void }

export function MedicationRow({ index, value, onChange, onRemove }: Props) {
  const patch = (p: Partial<Medication>) => onChange({ ...value, ...p });
  return (
    <fieldset className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
      <legend className="px-1 text-sm font-semibold text-brand-700">Medicine {index + 1}</legend>
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="sm:col-span-2"><label className="label">Name</label><input required value={value.name} onChange={(e) => patch({ name: e.target.value })} className="input" placeholder="e.g. Metformin" /></div>
        <div><label className="label">Strength</label><input value={value.strength ?? ''} onChange={(e) => patch({ strength: e.target.value })} className="input" placeholder="500 mg" /></div>
        <div><label className="label">Form</label><select value={value.form ?? 'tablet'} onChange={(e) => patch({ form: e.target.value })} className="input">{MED_FORMS.map((f) => <option key={f} value={f}>{titleCase(f)}</option>)}</select></div>
        <div className="sm:col-span-4"><label className="label">Instructions</label><input value={value.instructions ?? ''} onChange={(e) => patch({ instructions: e.target.value })} className="input" placeholder="after food" /></div>
      </div>
      <div className="mt-4">
        <span className="label">Schedule type</span>
        <div role="radiogroup" className="inline-flex overflow-hidden rounded-md border border-slate-300">
          {SCHEDULE_TYPES.map((s) => (
            <button key={s} type="button" role="radio" aria-checked={value.scheduleType === s} onClick={() => patch({ scheduleType: s, schedule: DEFAULTS[s] })}
              className={cn('px-3 py-1.5 text-xs font-medium', value.scheduleType === s ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50')}>{s === 'PRN' ? 'As needed' : titleCase(s)}</button>
          ))}
        </div>
      </div>
      <div className="mt-4"><ScheduleBuilder scheduleType={value.scheduleType} value={value.schedule} onChange={(schedule) => patch({ schedule })} /></div>
      {onRemove && <button type="button" onClick={onRemove} className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-danger-600 hover:underline"><Trash2 className="h-3.5 w-3.5" />Remove medicine</button>}
    </fieldset>
  );
}
