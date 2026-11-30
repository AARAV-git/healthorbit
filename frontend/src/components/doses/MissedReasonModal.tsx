import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { REASON_CODES, type ReasonCode } from '@/config/constants';
import type { DoseEvent } from '@/types';
import { cn } from '@/utils/format';

interface Props {
  dose: DoseEvent | null;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (reasonCode: ReasonCode, reasonNote?: string) => void;
}

/** Signature feature: a reason must be chosen before submit. Large tap targets for older users. */
export function MissedReasonModal({ dose, loading, error, onClose, onSubmit }: Props) {
  const { t } = useTranslation();
  const [reason, setReason] = useState<ReasonCode | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => { if (dose) { setReason(null); setNote(''); } }, [dose]);

  return (
    <Modal open={!!dose} onClose={onClose} title={t('missed.title')} subtitle={dose ? `${dose.medName} - ${t('missed.subtitle')}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>{t('common.cancel')}</Button>
          <Button disabled={!reason} loading={loading} onClick={() => reason && onSubmit(reason, note.trim() || undefined)}>{t('missed.submit')}</Button>
        </>
      }>
      <div role="radiogroup" aria-label={t('missed.title')} className="grid grid-cols-2 gap-3">
        {REASON_CODES.map((code) => (
          <button key={code} type="button" role="radio" aria-checked={reason === code} onClick={() => setReason(code)}
            className={cn('min-h-14 rounded-lg border px-3 py-3 text-left text-sm font-medium transition-colors',
              reason === code ? 'border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600' : 'border-slate-300 text-slate-700 hover:bg-slate-50',
              code === 'OTHER' && 'col-span-2')}>
            {t(`reasons.${code}`)}
          </button>
        ))}
      </div>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder={t('missed.note')} className="input mt-4" />
      {!reason && <p className="mt-2 text-xs text-slate-500">{t('missed.choose')}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-danger-600">{error}</p>}
    </Modal>
  );
}
