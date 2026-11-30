import { api, enc } from './client';
import type { CareLink } from '@/types';
import type { Relation } from '@/config/constants';

export const listLinks = (as: 'patient' | 'linked') => api<{ links: CareLink[] }>('GET', '/links', { query: { as } }).then((r) => r.links);

export const inviteLink = (body: { email: string; relation: Relation; notifyOnMissed?: boolean }) => api<CareLink>('POST', '/links', { body });

const put = (patientId: string, linkedUserId: string, body: unknown) =>
  api<CareLink>('PUT', `/links/${enc(patientId)}/${enc(linkedUserId)}`, { body });

export const acceptLink = (patientId: string, linkedUserId: string) => put(patientId, linkedUserId, { action: 'ACCEPT' });
export const declineLink = (patientId: string, linkedUserId: string) => put(patientId, linkedUserId, { action: 'DECLINE' });
export const revokeLink = (patientId: string, linkedUserId: string) => put(patientId, linkedUserId, { action: 'REVOKE' });
export const setNotifyOnMissed = (patientId: string, linkedUserId: string, notifyOnMissed: boolean) => put(patientId, linkedUserId, { notifyOnMissed });
