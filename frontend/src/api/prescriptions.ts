import { api, enc } from './client';
import type { Prescription, PrescriptionInput } from '@/types';

export const listPrescriptions = (patientId: string) =>
  api<{ prescriptions: Prescription[] }>('GET', `/patients/${enc(patientId)}/prescriptions`).then((r) => r.prescriptions);

export const createPrescription = (patientId: string, body: PrescriptionInput) =>
  api<Prescription & { dosesGenerated: number }>('POST', `/patients/${enc(patientId)}/prescriptions`, { body });

export const updatePrescription = (patientId: string, prescriptionId: string, body: Partial<PrescriptionInput> & { status?: Prescription['status'] }) =>
  api<Prescription>('PUT', `/patients/${enc(patientId)}/prescriptions/${enc(prescriptionId)}`, { body });
