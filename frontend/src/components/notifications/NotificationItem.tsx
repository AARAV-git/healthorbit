import { AlertTriangle, Bell, CalendarClock, UserPlus } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { acceptLink, declineLink } from '@/api/careLinks';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/auth/useAuth';
import type { AppNotification } from '@/types';
import { timeAgo } from '@/utils/date';
import { cn } from '@/utils/format';

const ICON = {
  MISSED_DOSE: { Icon: AlertTriangle, cls: 'bg-danger-50 text-danger-600' },
  DOSE_REMINDER: { Icon: Bell, cls: 'bg-brand-50 text-brand-600' },
  LINK_INVITE: { Icon: UserPlus, cls: 'bg-accent-50 text-accent-600' },
  FOLLOWUP_DUE: { Icon: CalendarClock, cls: 'bg-warning-50 text-warning-600' },
} as const;

export function NotificationItem({ n, onRead, compact }: { n: AppNotification; onRead: (id: string) => void; compact?: boolean }) {
  const { t } = useTranslation();
  const { user, refresh } = useAuth();
  const qc = useQueryClient();
  const { Icon, cls } = ICON[n.type] ?? ICON.DOSE_REMINDER;

  const respond = useMutation({
    mutationFn: (accept: boolean) => (accept ? acceptLink(n.patientId as string, user!.userId) : declineLink(n.patientId as string, user!.userId)),
    onSuccess: () => { onRead(n.id); void qc.invalidateQueries({ queryKey: ['links'] }); void qc.invalidateQueries({ queryKey: ['patients'] }); void refresh(); },
  });

  return (
    <li className={cn('flex gap-3 px-4 py-3', !n.read && 'bg-brand-50/40')}>
      <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full', cls)}><Icon className="h-4 w-4" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm text-slate-800', !compact && 'leading-relaxed')}>{n.message}</p>
        <p className="mt-0.5 text-xs text-slate-500">{timeAgo(n.createdAt)}</p>
        {n.type === 'LINK_INVITE' && !n.read && n.patientId && (
          <div className="mt-2 flex gap-2">
            <Button size="sm" loading={respond.isPending} onClick={() => respond.mutate(true)}>{t('notifications.accept')}</Button>
            <Button size="sm" variant="secondary" disabled={respond.isPending} onClick={() => respond.mutate(false)}>{t('notifications.decline')}</Button>
          </div>
        )}
        {n.type !== 'LINK_INVITE' && !n.read && (
          <button onClick={() => onRead(n.id)} className="mt-1 text-xs font-medium text-brand-600 hover:underline">{t('notifications.markRead')}</button>
        )}
      </div>
      {!n.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="unread" />}
    </li>
  );
}
