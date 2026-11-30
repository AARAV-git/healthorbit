import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PillBottle } from 'lucide-react';
import { listRefillsDue } from '@/api/dispense';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { PendingInvites } from '@/components/links/PendingInvites';
import { usePatientList } from '@/hooks/usePatientList';

export default function PharmacistHome() {
  const patients = usePatientList();
  const refills = useQuery({ queryKey: ['dispense', 'refills'], queryFn: listRefillsDue });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">Pharmacy</h1>
        <Link to="/pharmacist/dispense"><Button><PillBottle className="h-4 w-4" />Dispense medicine</Button></Link>
      </div>
      <PendingInvites />
      <Card title="Refills coming due" subtitle="Latest supply per patient and medicine, due within 3 days" padded={false}>
        {refills.isLoading ? <Loader /> : refills.error ? <div className="p-5"><ErrorNote error={refills.error} /></div> :
          (refills.data ?? []).length === 0 ? <EmptyState title="No refills due soon" /> : (
            <table className="min-w-full divide-y divide-slate-200"><thead className="bg-slate-50"><tr><th className="th">Patient</th><th className="th">Medicine</th><th className="th">Refill due</th><th className="th" /></tr></thead>
              <tbody className="divide-y divide-slate-100">{refills.data!.map((r) => (
                <tr key={r.recordId}><td className="td font-medium">{r.patientName ?? r.patientId}</td><td className="td">{r.medName ?? r.medId}</td>
                  <td className="td"><Badge tone={r.daysUntilRefill < 0 ? 'danger' : 'warning'}>{r.daysUntilRefill < 0 ? `${-r.daysUntilRefill} days overdue` : r.daysUntilRefill === 0 ? 'Today' : `In ${r.daysUntilRefill} days`}</Badge></td>
                  <td className="td text-right"><Link to={`/pharmacist/dispense?patientId=${r.patientId}`} className="text-sm font-medium text-brand-600 hover:underline">Dispense</Link></td></tr>))}</tbody></table>)}
      </Card>
      <Card title="Patients you serve" padded={false}>
        {patients.isLoading ? <Loader /> : (patients.data ?? []).length === 0 ? <EmptyState title="No patients yet" description="Patients appear after they invite you and you accept." /> : (
          <ul className="divide-y divide-slate-100">{patients.data!.map((p) => <li key={p.patientId} className="flex items-center justify-between px-5 py-3"><span className="text-sm font-medium text-slate-900">{p.name}</span>
            <Link to={`/pharmacist/dispense?patientId=${p.patientId}`} className="text-sm font-medium text-brand-600 hover:underline">Dispense</Link></li>)}</ul>)}
      </Card>
    </div>
  );
}
