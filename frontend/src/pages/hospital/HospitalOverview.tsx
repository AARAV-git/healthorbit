import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, Stethoscope, Users } from 'lucide-react';
import { getHospitalOverview } from '@/api/adherence';
import { addOrgMember, createOrg } from '@/api/organizations';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { useAuth } from '@/auth/useAuth';
import { BAND_BADGE, BAND_LABEL, band } from '@/utils/adherence';
import { pct } from '@/utils/format';

export default function HospitalOverview() {
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const q = useQuery({ queryKey: ['hospital'], queryFn: getHospitalOverview });
  const [org, setOrg] = useState({ name: '', city: '', type: 'HOSPITAL' as 'HOSPITAL' | 'PHARMACY' });
  const [email, setEmail] = useState('');
  const create = useMutation({ mutationFn: () => createOrg(org), onSuccess: async () => { await refresh(); void qc.invalidateQueries({ queryKey: ['hospital'] }); } });
  const add = useMutation({ mutationFn: () => addOrgMember(q.data!.org!.orgId, email.trim().toLowerCase()), onSuccess: () => { setEmail(''); void qc.invalidateQueries({ queryKey: ['hospital'] }); } });

  if (q.isLoading) return <Loader />;
  if (q.error) return <ErrorNote error={q.error} onRetry={() => void q.refetch()} />;
  const d = q.data!;

  if (!d.org) {
    return (
      <div className="mx-auto max-w-lg space-y-5"><h1 className="text-2xl font-semibold text-slate-900">Set up your organization</h1>
        <Card><form className="space-y-4" onSubmit={(e: FormEvent) => { e.preventDefault(); create.mutate(); }}>
          <div><label className="label">Name</label><input required value={org.name} onChange={(e) => setOrg({ ...org, name: e.target.value })} className="input" /></div>
          <div className="grid grid-cols-2 gap-3"><div><label className="label">City</label><input value={org.city} onChange={(e) => setOrg({ ...org, city: e.target.value })} className="input" /></div>
            <div><label className="label">Type</label><select value={org.type} onChange={(e) => setOrg({ ...org, type: e.target.value as 'HOSPITAL' | 'PHARMACY' })} className="input"><option value="HOSPITAL">Hospital</option><option value="PHARMACY">Pharmacy</option></select></div></div>
          {create.error && <p role="alert" className="text-sm text-danger-600">{create.error.message}</p>}
          <Button type="submit" loading={create.isPending}>Create organization</Button></form></Card></div>
    );
  }

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold text-slate-900">{d.org.name}</h1><p className="text-sm text-slate-500">{d.org.type === 'HOSPITAL' ? 'Hospital' : 'Pharmacy'}{d.org.city ? ` - ${d.org.city}` : ''}</p></div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[{ i: Stethoscope, l: 'Physicians', v: d.physicians.length }, { i: Users, l: 'Patients', v: d.patientCount }, { i: Activity, l: 'Average adherence (30 days)', v: pct(d.avgAdherence) }].map(({ i: Icon, l, v }) => (
          <Card key={l}><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><Icon className="h-5 w-5" /></span><div><p className="text-2xl font-semibold tabular-nums text-slate-900">{v}</p><p className="text-xs text-slate-500">{l}</p></div></div></Card>
        ))}
      </div>
      <Card title="Physicians" padded={false}>
        {d.physicians.length === 0 ? <EmptyState title="No physicians yet" description="Add a doctor by email below." /> : (
          <table className="min-w-full divide-y divide-slate-200"><thead className="bg-slate-50"><tr><th className="th">Name</th><th className="th">Patients</th><th className="th">Avg adherence</th><th className="th">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{d.physicians.map((p) => <tr key={p.userId}><td className="td font-medium">{p.name}</td><td className="td tabular-nums">{p.patientCount}</td><td className="td tabular-nums">{pct(p.avgAdherence)}</td><td className="td"><Badge tone={BAND_BADGE[band(p.avgAdherence)]}>{BAND_LABEL[band(p.avgAdherence)]}</Badge></td></tr>)}</tbody></table>)}
      </Card>
      <Card title="Add a staff member"><form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1"><label className="label">Email of an existing {d.org.type === 'HOSPITAL' ? 'physician' : 'pharmacist'} account</label><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" /></div>
        <Button type="submit" loading={add.isPending}>Add</Button></form>
        {add.error && <p role="alert" className="mt-2 text-sm text-danger-600">{add.error.message}</p>}{add.isSuccess && <p className="mt-2 text-sm text-success-700">Added.</p>}</Card>
    </div>
  );
}
