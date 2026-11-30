import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTranslation } from 'react-i18next';
import type { AdherenceStats } from '@/types';

export function MissedReasonsChart({ reasons }: { reasons: AdherenceStats['topReasons'] }) {
  const { t } = useTranslation();
  if (reasons.length === 0) return <p className="py-10 text-center text-sm text-slate-500">No missed doses in this period.</p>;
  const data = reasons.map((r) => ({ name: t(`reasons.${r.reasonCode}`, { defaultValue: r.label }), count: r.count, pct: r.pct }));
  return (
    <div className="w-full" style={{ height: Math.max(180, data.length * 44 + 24) }} role="img" aria-label="Reasons for missed doses">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 24, bottom: 0, left: 8 }}>
          <CartesianGrid stroke="#E2E8F0" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} tickLine={false} />
          <Tooltip formatter={(v: number, _n, p) => [`${v} (${p.payload.pct}%)`, 'Missed doses']} cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 12 }} />
          <Bar dataKey="count" fill="#1B7F86" radius={[0, 4, 4, 0]} barSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
