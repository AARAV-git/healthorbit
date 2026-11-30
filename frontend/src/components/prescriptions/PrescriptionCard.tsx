import type { ReactNode } from 'react';
import { Badge, type Tone } from '@/components/common/Badge';
import type { Prescription } from '@/types';
import { formatDate } from '@/utils/date';
import { doseText, scheduleSummary } from '@/utils/format';

const TONE: Record<Prescription['status'], Tone> = { ACTIVE: 'success', COMPLETED: 'neutral', CANCELLED: 'danger' };

export function PrescriptionCard({ p, actions }: { p: Prescription; actions?: ReactNode }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{p.condition}</h3>
          <p className="text-xs text-slate-500">{p.conditionType === 'CHRONIC' ? 'Long-term' : 'Short course'} - from {formatDate(`${p.startDate}T00:00:00+05:30`)}{p.endDate ? ` to ${formatDate(`${p.endDate}T00:00:00+05:30`)}` : ''}</p>
        </div>
        <Badge tone={TONE[p.status]}>{p.status.charAt(0) + p.status.slice(1).toLowerCase()}</Badge>
      </div>
      <ul className="mt-3 divide-y divide-slate-100">
        {p.medications.map((m) => (
          <li key={m.medId ?? m.name} className="py-2.5">
            <p className="text-sm font-medium text-slate-900">{m.name}{m.strength ? ` ${m.strength}` : ''}</p>
            <p className="text-xs text-slate-500">{doseText({ qty: 1, form: m.form, instructions: m.instructions }).replace(/^1 /, '')}</p>
            <ul className="mt-1 space-y-0.5">{scheduleSummary(m).map((s) => <li key={s} className="text-xs text-slate-600">{s}</li>)}</ul>
          </li>
        ))}
      </ul>
      {actions && <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">{actions}</div>}
    </article>
  );
}
