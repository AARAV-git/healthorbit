import { useQuery } from '@tanstack/react-query';
import { listPharmacyDispense } from '@/api/dispense';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { usePatientList } from '@/hooks/usePatientList';
import { formatDate } from '@/utils/date';

export default function DispenseHistory() {
  const q = useQuery({ queryKey: ['dispense', 'pharmacy'], queryFn: listPharmacyDispense });
  const names = new Map((usePatientList().data ?? []).map((p) => [p.patientId, p.name]));
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">Dispensing log</h1>
      <Card padded={false}>
        {q.isLoading ? <Loader /> : q.error ? <div className="p-5"><ErrorNote error={q.error} /></div> : (q.data ?? []).length === 0 ? <EmptyState title="Nothing dispensed yet" /> : (
          <div className="overflow-x-auto"><table className="min-w-full divide-y divide-slate-200"><thead className="bg-slate-50"><tr><th className="th">Date</th><th className="th">Patient</th><th className="th">Medicine</th><th className="th">Qty</th><th className="th">Supply</th><th className="th">Batch</th><th className="th">Refill due</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{q.data!.map((r) => (
              <tr key={r.recordId}><td className="td">{formatDate(r.dispensedAt)}</td><td className="td font-medium">{names.get(r.patientId) ?? r.patientName ?? r.patientId}</td><td className="td">{r.medName ?? r.medId}</td>
                <td className="td tabular-nums">{r.qty}</td><td className="td">{r.daysSupply} days</td><td className="td">{r.batchNo ?? '-'}</td><td className="td">{r.refillDueOn}</td></tr>))}</tbody></table></div>)}
      </Card>
    </div>
  );
}
