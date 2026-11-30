import { useTranslation } from 'react-i18next';
import { BAND_STROKE, BAND_TEXT, band } from '@/utils/adherence';
import { cn } from '@/utils/format';

interface Props { value: number | null | undefined; size?: number; label?: string; className?: string }

export function AdherenceRing({ value, size = 140, label, className }: Props) {
  const { t } = useTranslation();
  const b = band(value);
  const stroke = Math.max(8, size / 12);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = value == null ? 0 : Math.max(0, Math.min(100, value)) / 100;
  return (
    <div className={cn('inline-flex flex-col items-center', className)}>
      <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`${t('adherence.title')}: ${value == null ? t('adherence.noData') : `${Math.round(value)}%`}`}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={BAND_STROKE[b]} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - filled)} style={{ transition: 'stroke-dashoffset .6s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={cn('text-3xl font-semibold tabular-nums', BAND_TEXT[b])}>{value == null ? '-' : Math.round(value)}{value != null && <span className="text-lg">%</span>}</span>
        </div>
      </div>
      {label && <span className="mt-2 text-sm text-slate-600">{label}</span>}
    </div>
  );
}
