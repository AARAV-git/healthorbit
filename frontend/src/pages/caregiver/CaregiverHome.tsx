import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdherenceRing } from '@/components/adherence/AdherenceRing';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { PendingInvites } from '@/components/links/PendingInvites';
import { usePatientList } from '@/hooks/usePatientList';
import { timeAgo } from '@/utils/date';
import { cn } from '@/utils/format';

export default function CaregiverHome() {
  const { t } = useTranslation();
  const q = usePatientList();
  const patients = [...(q.data ?? [])].sort((a, b) => b.missedLast24h - a.missedLast24h);
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">{t('caregiver.title')}</h1>
      <PendingInvites />
      {q.isLoading ? <Loader /> : q.error ? <ErrorNote error={q.error} onRetry={() => void q.refetch()} /> :
        patients.length === 0 ? <Card><EmptyState title={t('caregiver.empty')} /></Card> : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {patients.map((p) => (
              <Link key={p.patientId} to={`/caregiver/patients/${p.patientId}`}
                className={cn('block rounded-lg border bg-white p-5 shadow-card transition-shadow hover:shadow-md', p.missedLast24h > 0 ? 'border-danger-100 border-l-4 border-l-danger-500' : 'border-slate-200')}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0"><h2 className="truncate text-base font-semibold text-slate-900">{p.name}</h2><Badge tone="info" className="mt-1">{t(`circle.rel.${p.relation}`)}</Badge></div>
                  <AdherenceRing value={p.adherencePct} size={72} />
                </div>
                {p.missedLast24h > 0 && (
                  <p className="mt-3 flex items-center gap-2 text-sm font-medium text-danger-700"><AlertTriangle className="h-4 w-4" aria-hidden />{t('caregiver.flag')}{p.lastMissedAt ? ` (${timeAgo(p.lastMissedAt)})` : ''}</p>
                )}
              </Link>
            ))}
          </div>
        )}
    </div>
  );
}
