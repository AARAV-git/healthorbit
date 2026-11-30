import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardPlus, NotebookPen } from 'lucide-react';
import { getAdherence } from '@/api/adherence';
import { listPatientDispense } from '@/api/dispense';
import { listFollowUps } from '@/api/followups';
import { listPrescriptions, updatePrescription } from '@/api/prescriptions';
import { AdherenceRing } from '@/components/adherence/AdherenceRing';
import { AdherenceTrendChart } from '@/components/adherence/AdherenceTrendChart';
import { MissedReasonsChart } from '@/components/adherence/MissedReasonsChart';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { PrescriptionCard } from '@/components/prescriptions/PrescriptionCard';
import { usePatientList } from '@/hooks/usePatientList';
import { BAND_BADGE, BAND_LABEL, band } from '@/utils/adherence';
import { formatDate } from '@/utils/date';
import { pct, cn } from '@/utils/format';
import { Badge } from '@/components/common/Badge';

export default function PatientDetail() {
  const { patientId = '' } = useParams();
  const qc = useQueryClient();
  const [days, setDays] = useState(30);
  const name = usePatientList().data?.find((p) => p.patientId === patientId)?.name ?? 'Patient';
  const adherence = useQuery({ queryKey: ['adherence', patientId, days], queryFn: () => getAdherence(patientId, days) });
  const prescriptions = useQuery({ queryKey: ['prescriptions', patientId], queryFn: () => listPrescriptions(patientId) });
  const dispense = useQuery({ queryKey: ['dispense', patientId], queryFn: () => listPatientDispense(patientId) });
  const followUps = useQuery({ queryKey: ['followups', patientId], queryFn: () => listFollowUps(patientId) });
  const stop = useMutation({
    mutationFn: (id: string) => updatePrescription(patientId, id, { status: 'CANCELLED' }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['prescriptions', patientId] }); void qc.invalidateQueries({ queryKey: ['doses'] }); },
  });
  const o = adherence.data?.overall;

  return (
    <div className="space-y-6">
      <Link to="/physician" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />All patients</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-slate-900">{name}</h1>
        <div className="flex gap-2">
          <Link to={`/physician/patients/${patientId}/followup`}><Button variant="secondary"><NotebookPen className="h-4 w-4" />Follow-up note</Button></Link>
          <Link to={`/physician/patients/${patientId}/prescribe`}><Button><ClipboardPlus className="h-4 w-4" />New prescription</Button></Link>
        </div>
      </div>

      <div className="inline-flex overflow-hidden rounded-md border border-slate-300" role="group" aria-label="Period">
        {[7, 30, 90].map((d) => <button key={d} onClick={() => setDays(d)} className={cn('px-3 py-1.5 text-sm font-medium', days === d ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-50')}>{d} days</button>)}
      </div>

      {adherence.isLoading ? <Loader /> : adherence.error ? <ErrorNote error={adherence.error} onRetry={() => void adherence.refetch()} /> : adherence.data && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Adherence" className="h-fit">
            <div className="flex flex-col items-center gap-3"><AdherenceRing value={o?.adherencePct} /><Badge tone={BAND_BADGE[band(o?.adherencePct)]}>{BAND_LABEL[band(o?.adherencePct)]}</Badge>
              <p className="text-sm text-slate-600">{o?.taken} taken - {o?.missed} missed</p></div>
            {adherence.data.byMedicine.length > 0 && (
              <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4">{adherence.data.byMedicine.map((m) => <li key={m.medId} className="flex justify-between text-sm"><span className="text-slate-700">{m.medName}</span><span className="font-medium tabular-nums text-slate-900">{pct(m.adherencePct)}</span></li>)}</ul>
            )}
          </Card>
          <div className="space-y-6 lg:col-span-2">
            <Card title="Weekly trend" subtitle="Dashed lines mark 90% and 70%"><AdherenceTrendChart trend={adherence.data.trend} /></Card>
            <Card title="Why doses were missed"><MissedReasonsChart reasons={adherence.data.topReasons} /></Card>
          </div>
        </div>
      )}

      <section><h2 className="mb-3 text-base font-semibold text-slate-900">Prescriptions</h2>
        {prescriptions.isLoading ? <Loader /> : (prescriptions.data ?? []).length === 0 ? <Card><EmptyState title="No prescriptions yet" /></Card> :
          <div className="grid gap-4 md:grid-cols-2">{prescriptions.data!.map((p) => (
            <PrescriptionCard key={p.prescriptionId} p={p} actions={p.status === 'ACTIVE' ? (
              <Button size="sm" variant="secondary" loading={stop.isPending && stop.variables === p.prescriptionId} onClick={() => window.confirm('Stop this prescription? Future doses will be removed.') && stop.mutate(p.prescriptionId)}>Stop prescription</Button>) : undefined} />
          ))}</div>}
        {stop.error && <div className="mt-3"><ErrorNote error={stop.error} /></div>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Dispensing history" padded={false}>
          {(dispense.data ?? []).length === 0 ? <EmptyState title="Nothing dispensed yet" /> : (
            <ul className="divide-y divide-slate-100">{dispense.data!.map((r) => <li key={r.recordId} className="px-5 py-3"><p className="text-sm font-medium text-slate-900">{r.medName ?? r.medId} - {r.qty} for {r.daysSupply} days</p><p className="text-xs text-slate-500">{formatDate(r.dispensedAt)} - refill due {r.refillDueOn}</p></li>)}</ul>)}
        </Card>
        <Card title="Follow-up notes" padded={false}>
          {(followUps.data ?? []).length === 0 ? <EmptyState title="No follow-ups yet" /> : (
            <ul className="divide-y divide-slate-100">{followUps.data!.map((f) => <li key={f.sk} className="px-5 py-3"><p className="text-sm text-slate-800">{f.notes}</p><p className="mt-1 text-xs text-slate-500">{formatDate(f.createdAt)} - adherence {pct(f.adherencePct)}</p></li>)}</ul>)}
        </Card>
      </div>
    </div>
  );
}
