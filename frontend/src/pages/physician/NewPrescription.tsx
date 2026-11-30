import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { createPrescription } from '@/api/prescriptions';
import { PrescriptionForm } from '@/components/prescriptions/PrescriptionForm';
import { usePatientList } from '@/hooks/usePatientList';

export default function NewPrescription() {
  const { patientId = '' } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const name = usePatientList().data?.find((p) => p.patientId === patientId)?.name ?? 'patient';
  const create = useMutation({
    mutationFn: (v: Parameters<typeof createPrescription>[1]) => createPrescription(patientId, v),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ['prescriptions', patientId] }); navigate(`/physician/patients/${patientId}`); },
  });
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to={`/physician/patients/${patientId}`} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />Back to {name}</Link>
      <h1 className="text-2xl font-semibold text-slate-900">New prescription for {name}</h1>
      <p className="text-sm text-slate-500">Doses for the next 7 days are created as soon as you save. Times are in IST.</p>
      <PrescriptionForm onSubmit={(v) => create.mutate(v)} loading={create.isPending} error={create.error?.message ?? null} />
    </div>
  );
}
