import { Check, Clock, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, type Tone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { DoseEvent } from '@/types';
import { formatTime } from '@/utils/date';
import { cn, doseText } from '@/utils/format';

const TONE: Record<DoseEvent['status'], Tone> = { SCHEDULED: 'info', TAKEN: 'success', MISSED: 'danger' };
const ACCENT: Record<DoseEvent['status'], string> = { SCHEDULED: 'border-l-brand-500', TAKEN: 'border-l-success-500', MISSED: 'border-l-danger-500' };

interface Props {
  dose: DoseEvent;
  onTaken?: (dose: DoseEvent) => void;
  onMissed?: (dose: DoseEvent) => void;
  busy?: boolean;
  readOnly?: boolean;
  highlight?: boolean;
}

export function DoseCard({ dose, onTaken, onMissed, busy, readOnly, highlight }: Props) {
  const { t } = useTranslation();
  const overdue = dose.status === 'SCHEDULED' && new Date(dose.scheduledAt).getTime() < Date.now();
  const statusLabel = dose.status === 'SCHEDULED' ? (overdue ? t('doses.overdue') : t('doses.upcoming')) : t(`doses.${dose.status.toLowerCase()}`);
  const actionable = !readOnly && dose.status === 'SCHEDULED';

  return (
    <article className={cn('rounded-lg border border-l-4 border-slate-200 bg-white p-4 shadow-card', ACCENT[dose.status], highlight && 'ring-2 ring-brand-200')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate text-base font-semibold text-slate-900">{dose.medName}</h3>
          <p className="mt-0.5 text-sm text-slate-600">{doseText(dose)}</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Clock className="h-4 w-4 text-slate-400" aria-hidden />{formatTime(dose.scheduledAt)}
          </p>
        </div>
        <Badge tone={overdue ? 'warning' : TONE[dose.status]}>{statusLabel}</Badge>
      </div>

      {dose.status === 'TAKEN' && dose.takenAt && <p className="mt-2 text-xs text-slate-500">{t('doses.takenAt', { time: formatTime(dose.takenAt) })}</p>}
      {dose.status === 'MISSED' && dose.reasonCode && (
        <p className="mt-2 text-xs text-slate-500">{t('doses.reason', { reason: t(`reasons.${dose.reasonCode}`) })}{dose.reasonNote ? ` - ${dose.reasonNote}` : ''}</p>
      )}

      {actionable && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button size="lg" loading={busy} onClick={() => onTaken?.(dose)} className="min-h-12 bg-success-600 hover:bg-success-700 focus-visible:outline-success-600">
            <Check className="h-5 w-5" aria-hidden />{t('doses.markTaken')}
          </Button>
          <Button size="lg" variant="secondary" disabled={busy} onClick={() => onMissed?.(dose)} className="min-h-12 border-danger-100 text-danger-700 hover:bg-danger-50">
            <X className="h-5 w-5" aria-hidden />{t('doses.markMissed')}
          </Button>
        </div>
      )}
    </article>
  );
}
