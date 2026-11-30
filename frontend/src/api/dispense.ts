import { api, enc } from './client';
import type { DispenseInput, DispenseRecord } from '@/types';

export const logDispense = (patientId: string, body: DispenseInput) => api<DispenseRecord>('POST', `/patients/${enc(patientId)}/dispense`, { body });
export const listPatientDispense = (patientId: string) =>
  api<{ records: DispenseRecord[] }>('GET', `/patients/${enc(patientId)}/dispense`).then((r) => r.records);
/** Pharmacist: everything this pharmacy has dispensed. */
export const listPharmacyDispense = () => api<{ records: DispenseRecord[] }>('GET', '/dispense').then((r) => r.records);
export const listRefillsDue = () => api<{ records: DispenseRecord[] }>('GET', '/dispense/refills-due').then((r) => r.records);
