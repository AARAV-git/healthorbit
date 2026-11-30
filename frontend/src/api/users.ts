import { api } from './client';
import type { User, UserLookup } from '@/types';

export const getMe = () => api<User>('GET', '/me');
export const updateMe = (patch: { name?: string; phone?: string; language?: string; consent?: boolean }) => api<User>('PUT', '/me', { body: patch });
export const lookupUser = (email: string) => api<UserLookup>('GET', '/users/lookup', { query: { email } });
