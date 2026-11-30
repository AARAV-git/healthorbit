import { api, enc } from './client';
import type { AdherenceStats, HospitalOverviewData, PatientSummary } from '@/types';

export const getAdherence = (patientId: string, days = 30) => api<AdherenceStats>('GET', `/patients/${enc(patientId)}/adherence`, { query: { days } });
export const getPatientsSummary = () => api<{ patients: PatientSummary[] }>('GET', '/patients/summary').then((r) => r.patients);
export const getHospitalOverview = () => api<HospitalOverviewData>('GET', '/hospital/overview');
