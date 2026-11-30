import { Activity, AlertTriangle, Users } from 'lucide-react';
import { PatientTable } from '@/components/adherence/PatientTable';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { PendingInvites } from '@/components/links/PendingInvites';
import { usePatientList } from '@/hooks/usePatientList';
import { pct } from '@/utils/format';

function Stat({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string | number }) {
  return (
    <Card><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></span>
      <div><p className="text-2xl font-semibold tabular-nums text-slate-900">{value}</p><p className="text-xs text-slate-500">{label}</p></div></div></Card>
  );
}

export default function PhysicianHome() {
  const q = usePatientList();
  const list = q.data ?? [];
  const rated = list.filter((p) => p.adherencePct != null);
  const avg = rated.length ? rated.reduce((s, p) => s + (p.adherencePct as number), 0) / rated.length : null;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">Patients</h1>
      <PendingInvites />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat icon={Users} label="Patients" value={list.length} />
        <Stat icon={Activity} label="Average adherence (7 days)" value={pct(avg)} />
        <Stat icon={AlertTriangle} label="Missed a dose in last 24 h" value={list.filter((p) => p.missedLast24h > 0).length} />
      </div>
      <Card title="Lowest adherence first" padded={false}>
        {q.isLoading ? <Loader /> : q.error ? <div className="p-5"><ErrorNote error={q.error} onRetry={() => void q.refetch()} /></div> :
          list.length === 0 ? <EmptyState title="No patients yet" description="Patients appear here after they invite you and you accept." /> : <PatientTable patients={list} baseUrl="/physician/patients" />}
      </Card>
    </div>
  );
}
