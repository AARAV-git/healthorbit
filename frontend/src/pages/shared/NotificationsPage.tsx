import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorNote, Loader } from '@/components/common/Loader';
import { NotificationItem } from '@/components/notifications/NotificationItem';
import { useNotifications } from '@/hooks/useNotifications';

export default function NotificationsPage() {
  const { t } = useTranslation();
  const { notifications, isLoading, error, markRead, refetch } = useNotifications();
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">{t('notifications.title')}</h1>
      <Card padded={false}>
        {isLoading ? <Loader /> : error ? <div className="p-5"><ErrorNote error={error} onRetry={() => void refetch()} /></div> :
          notifications.length === 0 ? <EmptyState title={t('notifications.empty')} /> :
            <ul className="divide-y divide-slate-100">{notifications.map((n) => <NotificationItem key={n.id} n={n} onRead={(id) => markRead.mutate(id)} />)}</ul>}
      </Card>
    </div>
  );
}
