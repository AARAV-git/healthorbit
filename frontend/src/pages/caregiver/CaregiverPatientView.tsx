import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AdherenceRing } from '@/components/adherence/AdherenceRing';
import { AdherenceTrendChart } from '@/components/adherence/AdherenceTrendChart';
import { DoseCalendar } from '@/components/adherence/DoseCalendar';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { DoseCard } from '@/components/doses/DoseCard';
import { useAdherence } from '@/hooks/useAdherence';
import { usePatientList } from '@/hooks/usePatientList';
import { useTodayDoses } from '@/hooks/useTodayDoses';

export default function CaregiverPatientView() {
  const { t } = useTranslation();
  const { patientId } = useParams();
  const name = usePatientList().data?.find((p) => p.patientId === patientId)?.name ?? '';
  const doses = useTodayDoses(patientId);
  const adherence = useAdherence(patientId, 30);
  return (
    <div className="space-y-6">
      <Link to="/caregiver" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />{t('common.back')}</Link>
      <div className="flex flex-wrap items-center gap-3"><h1 className="text-2xl font-semibold text-slate-900">{name}</h1>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600"><Eye className="h-3.5 w-3.5" />{t('caregiver.readOnly')}</span></div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900">{t('doses.title')}</h2>
          {doses.isLoading ? <Loader /> : doses.error ? <ErrorNote error={doses.error} /> : (doses.data ?? []).length === 0 ? <Card><EmptyState title={t('doses.empty')} /></Card> :
            doses.data!.map((d) => <DoseCard key={d.id} dose={d} readOnly />)}
        </div>
        <Card title={t('adherence.title')} subtitle={t('adherence.lastDays', { days: 30 })} className="h-fit"><div className="flex justify-center"><AdherenceRing value={adherence.data?.overall.adherencePct} /></div></Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('patient.calendar')}>{patientId && <DoseCalendar patientId={patientId} />}</Card>
        <Card title={t('adherence.title')}>{adherence.data ? <AdherenceTrendChart trend={adherence.data.trend} /> : <Loader />}</Card>
      </div>
    </div>
  );
}
