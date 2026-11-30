import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listPrescriptions } from '@/api/prescriptions';
import { logDispense } from '@/api/dispense';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { usePatientList } from '@/hooks/usePatientList';

export default function DispenseForm() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const patients = usePatientList().data ?? [];
  const [patientId, setPatientId] = useState(params.get('patientId') ?? '');
  const [prescriptionId, setPrescriptionId] = useState('');
  const [medId, setMedId] = useState('');
  const [qty, setQty] = useState(30);
  const [daysSupply, setDaysSupply] = useState(30);
  const [batchNo, setBatchNo] = useState('');
  const [expiresOn, setExpiresOn] = useState('');

  const rx = useQuery({ queryKey: ['prescriptions', patientId], queryFn: () => listPrescriptions(patientId), enabled: !!patientId });
  const active = (rx.data ?? []).filter((p) => p.status === 'ACTIVE');
  const meds = active.find((p) => p.prescriptionId === prescriptionId)?.medications ?? [];

  useEffect(() => { setPrescriptionId(active[0]?.prescriptionId ?? ''); }, [patientId, rx.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setMedId(meds[0]?.medId ?? ''); }, [prescriptionId]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = useMutation({
    mutationFn: () => logDispense(patientId, { prescriptionId, medId, qty, daysSupply, batchNo: batchNo || undefined, expiresOn: expiresOn || undefined }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['dispense'] }); navigate('/pharmacist/history'); },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">Dispense medicine</h1>
      <Card>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Patient</label>
            <select required value={patientId} onChange={(e) => setPatientId(e.target.value)} className="input"><option value="">Select a patient</option>{patients.map((p) => <option key={p.patientId} value={p.patientId}>{p.name}</option>)}</select></div>
          <div><label className="label">Prescription</label>
            <select required value={prescriptionId} onChange={(e) => setPrescriptionId(e.target.value)} className="input" disabled={!patientId}>{active.length === 0 && <option value="">No active prescription</option>}{active.map((p) => <option key={p.prescriptionId} value={p.prescriptionId}>{p.condition}</option>)}</select></div>
          <div><label className="label">Medicine</label>
            <select required value={medId} onChange={(e) => setMedId(e.target.value)} className="input" disabled={!prescriptionId}>{meds.map((m) => <option key={m.medId} value={m.medId}>{m.name}{m.strength ? ` ${m.strength}` : ''}</option>)}</select></div>
          <div><label className="label">Quantity</label><input type="number" min={1} required value={qty} onChange={(e) => setQty(Number(e.target.value))} className="input" /></div>
          <div><label className="label">Days of supply</label><input type="number" min={1} required value={daysSupply} onChange={(e) => setDaysSupply(Number(e.target.value))} className="input" /></div>
          <div><label className="label">Batch number</label><input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} className="input" /></div>
          <div><label className="label">Expiry date</label><input type="date" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} className="input" /></div>
          {save.error && <p role="alert" className="text-sm text-danger-600 sm:col-span-2">{save.error.message}</p>}
          <div className="sm:col-span-2"><Button type="submit" size="lg" loading={save.isPending} disabled={!medId}>Save dispense record</Button></div>
        </form>
      </Card>
    </div>
  );
}
