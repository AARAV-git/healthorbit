import { api, enc } from './client';
import type { Organization } from '@/types';

export const listOrgs = (type?: 'HOSPITAL' | 'PHARMACY') =>
  api<{ organizations: Organization[] }>('GET', '/orgs', { query: { type } }).then((r) => r.organizations);
export const createOrg = (body: { type: 'HOSPITAL' | 'PHARMACY'; name: string; city?: string }) => api<Organization>('POST', '/orgs', { body });
export const addOrgMember = (orgId: string, email: string) => api<{ userId: string; orgId: string }>('POST', `/orgs/${enc(orgId)}/members`, { body: { email } });
