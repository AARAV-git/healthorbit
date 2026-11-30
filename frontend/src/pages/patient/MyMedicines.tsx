import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { listPrescriptions } from '@/api/prescriptions';
import { useAuth } from '@/auth/useAuth';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { PrescriptionCard } from '@/components/prescriptions/PrescriptionCard';

export default function MyMedicines() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const q = useQuery({ queryKey: ['prescriptions', user?.userId], queryFn: () => listPrescriptions(user!.userId), enabled: !!user });
  const items = [...(q.data ?? [])].sort((a, b) => (a.status === 'ACTIVE' ? -1 : 1) - (b.status === 'ACTIVE' ? -1 : 1));
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">{t('patient.medicines')}</h1>
      {q.isLoading ? <Loader /> : q.error ? <ErrorNote error={q.error} onRetry={() => void q.refetch()} /> :
        items.length === 0 ? <Card><EmptyState title={t('patient.noMedicines')} /></Card> :
          <div className="grid gap-4 md:grid-cols-2">{items.map((p) => <PrescriptionCard key={p.prescriptionId} p={p} />)}</div>}
    </div>
  );
}
