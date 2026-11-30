import { api, enc } from './client';
import type { DoseEvent } from '@/types';
import type { ReasonCode } from '@/config/constants';

export const getTodayDoses = (patientId?: string) =>
  api<{ date: string; doses: DoseEvent[] }>('GET', '/doses/today', { query: { patientId } }).then((r) => r.doses);

export const getDoseRange = (patientId: string, from: string, to: string) =>
  api<{ doses: DoseEvent[] }>('GET', `/patients/${enc(patientId)}/doses`, { query: { from, to } }).then((r) => r.doses);

export const markTaken = (doseId: string) => api<DoseEvent>('POST', `/doses/${enc(doseId)}/taken`);
export const markMissed = (doseId: string, body: { reasonCode: ReasonCode; reasonNote?: string }) =>
  api<DoseEvent>('POST', `/doses/${enc(doseId)}/missed`, { body });
