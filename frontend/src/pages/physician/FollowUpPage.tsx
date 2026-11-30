import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { getAdherence } from '@/api/adherence';
import { createFollowUp, listFollowUps } from '@/api/followups';
import { AdherenceRing } from '@/components/adherence/AdherenceRing';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { usePatientList } from '@/hooks/usePatientList';
import { formatDate } from '@/utils/date';
import { pct } from '@/utils/format';

export default function FollowUpPage() {
  const { patientId = '' } = useParams();
  const qc = useQueryClient();
  const name = usePatientList().data?.find((p) => p.patientId === patientId)?.name ?? 'Patient';
  const adherence = useQuery({ queryKey: ['adherence', patientId, 30], queryFn: () => getAdherence(patientId, 30) });
  const past = useQuery({ queryKey: ['followups', patientId], queryFn: () => listFollowUps(patientId) });
  const [notes, setNotes] = useState('');
  const [next, setNext] = useState('');
  const save = useMutation({
    mutationFn: () => createFollowUp(patientId, { notes: notes.trim(), nextFollowUpDate: next || undefined }),
    onSuccess: () => { setNotes(''); setNext(''); void qc.invalidateQueries({ queryKey: ['followups', patientId] }); },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };
  const top = adherence.data?.topReasons.slice(0, 3) ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/physician/patients/${patientId}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />Back to {name}</Link>
      <h1 className="text-2xl font-semibold text-slate-900">Monthly follow-up: {name}</h1>
      <Card title="Adherence snapshot" subtitle="Last 30 days. This value is saved with the note.">
        <div className="flex items-center gap-6"><AdherenceRing value={adherence.data?.overall.adherencePct} size={96} />
          <div className="text-sm text-slate-600"><p>{adherence.data?.overall.taken ?? 0} taken, {adherence.data?.overall.missed ?? 0} missed</p>
            {top.length > 0 && <p className="mt-1">Main reasons: {top.map((r) => `${r.label} (${r.count})`).join(', ')}</p>}</div></div>
      </Card>
      <Card title="Note">
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">Clinical notes</label><textarea required rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} className="input" placeholder="Observations, changes, advice..." /></div>
          <div className="max-w-xs"><label className="label">Next follow-up date</label><input type="date" value={next} onChange={(e) => setNext(e.target.value)} className="input" /></div>
          {save.error && <p role="alert" className="text-sm text-danger-600">{save.error.message}</p>}
          {save.isSuccess && <p role="status" className="text-sm text-success-700">Follow-up saved.</p>}
          <Button type="submit" loading={save.isPending}>Save follow-up</Button>
        </form>
      </Card>
      {(past.data ?? []).length > 0 && (
        <Card title="Previous follow-ups" padded={false}><ul className="divide-y divide-slate-100">{past.data!.map((f) => (
          <li key={f.sk} className="px-5 py-3"><p className="text-sm text-slate-800">{f.notes}</p><p className="mt-1 text-xs text-slate-500">{formatDate(f.createdAt)} - adherence {pct(f.adherencePct)}</p></li>))}</ul></Card>
      )}
    </div>
  );
}
