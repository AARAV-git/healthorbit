import { api, enc } from './client';
import type { AppNotification } from '@/types';

export const listNotifications = (opts: { unread?: boolean; limit?: number } = {}) =>
  api<{ notifications: AppNotification[] }>('GET', '/notifications', { query: { unread: opts.unread ? 'true' : undefined, limit: opts.limit } }).then((r) => r.notifications);
export const markNotificationRead = (id: string) => api<{ id: string; read: boolean }>('PUT', `/notifications/${enc(id)}/read`);
