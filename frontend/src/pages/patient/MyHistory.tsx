import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getDoseRange } from '@/api/doses';
import { listFollowUps } from '@/api/followups';
import { useAuth } from '@/auth/useAuth';
import { DoseCalendar } from '@/components/adherence/DoseCalendar';
import { Badge } from '@/components/common/Badge';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { Loader } from '@/components/common/Loader';
import { addDays, formatDate, formatTime, todayIST } from '@/utils/date';
import { pct } from '@/utils/format';

export default function MyHistory() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const id = user!.userId;
  const to = todayIST();
  const log = useQuery({ queryKey: ['doses', 'log', id, to], queryFn: () => getDoseRange(id, addDays(to, -13), to) });
  const followUps = useQuery({ queryKey: ['followups', id], queryFn: () => listFollowUps(id) });
  const past = (log.data ?? []).filter((d) => d.status !== 'SCHEDULED').reverse().slice(0, 40);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-slate-900">{t('patient.history')}</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t('patient.calendar')}><DoseCalendar patientId={id} /></Card>
        <Card title={t('patient.log')} padded={false}>
          {log.isLoading ? <Loader /> : past.length === 0 ? <EmptyState title={t('patient.noHistory')} /> : (
            <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">
              {past.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div><p className="text-sm font-medium text-slate-900">{d.medName}</p><p className="text-xs text-slate-500">{formatDate(d.scheduledAt)}, {formatTime(d.scheduledAt)}{d.reasonCode ? ` - ${t(`reasons.${d.reasonCode}`)}` : ''}</p></div>
                  <Badge tone={d.status === 'TAKEN' ? 'success' : 'danger'}>{t(`doses.${d.status.toLowerCase()}`)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      {(followUps.data ?? []).length > 0 && (
        <Card title="Doctor follow-ups" padded={false}>
          <ul className="divide-y divide-slate-100">
            {followUps.data!.map((f) => (
              <li key={f.sk} className="px-5 py-3"><p className="text-sm text-slate-800">{f.notes}</p><p className="mt-1 text-xs text-slate-500">{formatDate(f.createdAt)} - adherence {pct(f.adherencePct)}{f.nextFollowUpDate ? ` - next: ${f.nextFollowUpDate}` : ''}</p></li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
