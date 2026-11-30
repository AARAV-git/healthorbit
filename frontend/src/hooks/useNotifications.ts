import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listNotifications, markNotificationRead } from '@/api/notifications';
import { POLL_MS } from '@/config/constants';

/** Simple polling (no WebSockets) to keep the build small. */
export function useNotifications() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ['notifications'], queryFn: () => listNotifications({ limit: 50 }), refetchInterval: POLL_MS.notifications });
  const markRead = useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const unreadCount = (query.data ?? []).filter((n) => !n.read).length;
  return { ...query, notifications: query.data ?? [], unreadCount, markRead };
}
