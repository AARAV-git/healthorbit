import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import type { AdherenceStats } from '@/types';
import { weeklyTrend } from '@/utils/adherence';
import { formatDate } from '@/utils/date';

export function AdherenceTrendChart({ trend }: { trend: AdherenceStats['trend'] }) {
  const { t } = useTranslation();
  const data = weeklyTrend(trend).map((w) => ({ ...w, label: formatDate(`${w.weekStart}T00:00:00+05:30`).replace(/,? \d{4}$/, '') }));
  if (data.length === 0) return <p className="py-10 text-center text-sm text-slate-500">{t('adherence.noData')}</p>;
  return (
    <div className="h-64 w-full" role="img" aria-label="Weekly adherence trend">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={{ stroke: '#CBD5E1' }} />
          <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748B' }} tickLine={false} axisLine={false} />
          <ReferenceLine y={90} stroke="#2E7D5B" strokeDasharray="4 4" />
          <ReferenceLine y={70} stroke="#B7791F" strokeDasharray="4 4" />
          <Tooltip formatter={(v: number) => [`${v}%`, t('adherence.title')]} labelFormatter={(l) => `Week of ${l}`} contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
          <Line type="monotone" dataKey="adherencePct" stroke="#1F5A88" strokeWidth={2.5} dot={{ r: 4, fill: '#1F5A88' }} activeDot={{ r: 6 }} connectNulls />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
