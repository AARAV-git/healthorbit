import { Link } from 'react-router-dom';
import { Flag } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import type { PatientSummary } from '@/types';
import { BAND_BADGE, BAND_LABEL, band } from '@/utils/adherence';
import { timeAgo } from '@/utils/date';
import { pct } from '@/utils/format';

/** Patient list sorted by lowest adherence first. Used by physician and pharmacist homes. */
export function PatientTable({ patients, baseUrl }: { patients: PatientSummary[]; baseUrl: string }) {
  const rows = [...patients].sort((a, b) => (a.adherencePct ?? 101) - (b.adherencePct ?? 101));
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200">
        <thead className="bg-slate-50"><tr><th className="th">Patient</th><th className="th">7-day adherence</th><th className="th">Status</th><th className="th">Last missed</th><th className="th">Top reason</th></tr></thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((p) => (
            <tr key={p.patientId} className="hover:bg-slate-50">
              <td className="td font-medium"><Link to={`${baseUrl}/${p.patientId}`} className="text-brand-700 hover:underline">{p.name}</Link>{p.missedLast24h > 0 && <Flag className="ml-2 inline h-3.5 w-3.5 text-danger-600" aria-label="Missed a dose in the last 24 hours" />}</td>
              <td className="td tabular-nums">{pct(p.adherencePct)}</td>
              <td className="td"><Badge tone={BAND_BADGE[band(p.adherencePct)]}>{BAND_LABEL[band(p.adherencePct)]}</Badge></td>
              <td className="td text-slate-500">{p.lastMissedAt ? timeAgo(p.lastMissedAt) : '-'}</td>
              <td className="td text-slate-500">{p.topReason ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
