import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import type { Medication, PrescriptionInput } from '@/types';
import { todayIST } from '@/utils/date';
import { MedicationRow, emptyMedication } from './MedicationRow';

interface Props { onSubmit: (v: PrescriptionInput) => void; loading?: boolean; error?: string | null }

function validate(meds: Medication[]): string | null {
  for (const [i, m] of meds.entries()) {
    if (!m.name.trim()) return `Medicine ${i + 1}: name is required`;
    if (m.scheduleType !== 'PRN') {
      if (m.schedule.length === 0) return `${m.name}: add a schedule`;
      for (const e of m.schedule) {
        if (e.times.length === 0) return `${m.name}: every period needs at least one time`;
        if (!(e.qty > 0)) return `${m.name}: quantity must be greater than 0`;
        if (e.toDay != null && e.toDay < e.fromDay) return `${m.name}: "To day" cannot be before "From day"`;
      }
    }
  }
  return null;
}

const strip = (m: Medication): Medication => ({
  ...m, name: m.name.trim(), strength: m.strength?.trim() || undefined, instructions: m.instructions?.trim() || undefined,
  schedule: m.scheduleType === 'PRN' ? [] : m.schedule.map((e) => ({ ...e, toDay: e.toDay || undefined })),
});

export function PrescriptionForm({ onSubmit, loading, error }: Props) {
  const [condition, setCondition] = useState('');
  const [conditionType, setConditionType] = useState<'ACUTE' | 'CHRONIC'>('CHRONIC');
  const [startDate, setStartDate] = useState(todayIST());
  const [endDate, setEndDate] = useState('');
  const [meds, setMeds] = useState<Medication[]>([emptyMedication()]);
  const [localError, setLocalError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = validate(meds) ?? (endDate && endDate < startDate ? 'End date cannot be before start date' : null);
    setLocalError(problem);
    if (problem) return;
    onSubmit({ condition: condition.trim(), conditionType, startDate, endDate: endDate || undefined, medications: meds.map(strip) });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Card title="Diagnosis">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Condition</label><input required value={condition} onChange={(e) => setCondition(e.target.value)} className="input" placeholder="e.g. Type 2 Diabetes" /></div>
          <div><label className="label">Type</label><select value={conditionType} onChange={(e) => setConditionType(e.target.value as 'ACUTE' | 'CHRONIC')} className="input"><option value="CHRONIC">Chronic (long-term)</option><option value="ACUTE">Acute (short course)</option></select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Start date</label><input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" /></div>
            <div><label className="label">End date</label><input type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input" /></div>
          </div>
        </div>
      </Card>
      {meds.map((m, i) => (
        <MedicationRow key={i} index={i} value={m} onChange={(nm) => setMeds(meds.map((x, idx) => (idx === i ? nm : x)))} onRemove={meds.length > 1 ? () => setMeds(meds.filter((_, idx) => idx !== i)) : undefined} />
      ))}
      <Button type="button" variant="secondary" onClick={() => setMeds([...meds, emptyMedication()])}><Plus className="h-4 w-4" />Add another medicine</Button>
      {(localError || error) && <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-700">{localError ?? error}</p>}
      <div className="flex justify-end border-t border-slate-200 pt-4"><Button type="submit" size="lg" loading={loading}>Save prescription</Button></div>
    </form>
  );
}
