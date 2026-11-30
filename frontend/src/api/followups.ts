import { api, enc } from './client';
import type { FollowUp } from '@/types';

export const listFollowUps = (patientId: string) =>
  api<{ followUps: FollowUp[] }>('GET', `/patients/${enc(patientId)}/followups`).then((r) => r.followUps);
export const createFollowUp = (patientId: string, body: { notes: string; nextFollowUpDate?: string }) =>
  api<FollowUp>('POST', `/patients/${enc(patientId)}/followups`, { body });
