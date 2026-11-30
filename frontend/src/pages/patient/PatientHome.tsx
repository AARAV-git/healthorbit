import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AdherenceRing } from '@/components/adherence/AdherenceRing';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { DoseCard } from '@/components/doses/DoseCard';
import { MissedReasonModal } from '@/components/doses/MissedReasonModal';
import { useAuth } from '@/auth/useAuth';
import { useAdherence } from '@/hooks/useAdherence';
import { useDoseActions, useTodayDoses } from '@/hooks/useTodayDoses';
import type { DoseEvent } from '@/types';
import { formatTime } from '@/utils/date';

export default function PatientHome() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const doses = useTodayDoses();
  const adherence = useAdherence(user?.userId, 30);
  const { taken, missed } = useDoseActions();
  const [missing, setMissing] = useState<DoseEvent | null>(null);

  const list = doses.data ?? [];
  const next = useMemo(() => list.find((d) => d.status === 'SCHEDULED'), [list]);
  const done = list.filter((d) => d.status !== 'SCHEDULED').length;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold text-slate-900">{t('patient.greeting', { name: user?.name?.split(' ')[0] })}</h1>
        {list.length > 0 && <p className="mt-1 text-sm text-slate-500">{t('doses.summary', { done, total: list.length })}</p>}</div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {next && (
            <Card className="border-brand-200 bg-brand-50/50">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{t('doses.next')}</p>
              <p className="mt-1 text-lg font-semibold text-slate-900">{next.medName} <span className="font-normal text-slate-600">- {t('doses.due', { time: formatTime(next.scheduledAt) })}</span></p>
            </Card>
          )}
          <section aria-labelledby="today-h">
            <h2 id="today-h" className="mb-3 text-base font-semibold text-slate-900">{t('doses.title')}</h2>
            {doses.isLoading ? <Loader label={t('common.loading')} /> : doses.error ? <ErrorNote error={doses.error} onRetry={() => void doses.refetch()} /> :
              list.length === 0 ? <Card><EmptyState title={t('doses.empty')} /></Card> : (
                <div className="space-y-3">
                  {list.every((d) => d.status !== 'SCHEDULED') && <p className="rounded-md bg-success-50 px-4 py-3 text-sm font-medium text-success-700">{t('doses.allDone')}</p>}
                  {list.map((d) => (
                    <DoseCard key={d.id} dose={d} highlight={d.id === next?.id} busy={taken.isPending && taken.variables === d.id}
                      onTaken={(x) => taken.mutate(x.id)} onMissed={(x) => { missed.reset(); setMissing(x); }} />
                  ))}
                  {taken.error && <ErrorNote error={taken.error} />}
                </div>
              )}
          </section>
        </div>
        <Card title={t('adherence.title')} subtitle={t('adherence.lastDays', { days: 30 })} className="h-fit">
          <div className="flex justify-center"><AdherenceRing value={adherence.data?.overall.adherencePct} /></div>
          {adherence.data && <p className="mt-4 text-center text-sm text-slate-600">{adherence.data.overall.taken} {t('adherence.taken')} - {adherence.data.overall.missed} {t('adherence.missed')}</p>}
        </Card>
      </div>

      <MissedReasonModal dose={missing} loading={missed.isPending} error={missed.error?.message ?? null} onClose={() => setMissing(null)}
        onSubmit={(reasonCode, reasonNote) => missing && missed.mutate({ id: missing.id, reasonCode, reasonNote }, { onSuccess: () => setMissing(null) })} />
    </div>
  );
}
