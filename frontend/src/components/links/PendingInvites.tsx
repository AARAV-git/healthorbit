import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { acceptLink, declineLink } from '@/api/careLinks';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { useLinkedLinks } from '@/hooks/usePatientList';

/** Invitations sent to me (caregiver / physician / pharmacist) that I can accept or decline. */
export function PendingInvites() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data = [] } = useLinkedLinks();
  const pending = data.filter((l) => l.status === 'PENDING');
  const done = () => { void qc.invalidateQueries({ queryKey: ['links'] }); void qc.invalidateQueries({ queryKey: ['patients'] }); };
  const accept = useMutation({ mutationFn: (pid: string) => acceptLink(pid, user!.userId), onSuccess: done });
  const decline = useMutation({ mutationFn: (pid: string) => declineLink(pid, user!.userId), onSuccess: done });
  if (pending.length === 0) return null;

  return (
    <Card title={t('caregiver.invites')} className="border-accent-100 bg-accent-50/30">
      <ul className="divide-y divide-slate-100">
        {pending.map((l) => (
          <li key={l.patientId} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <p className="text-sm text-slate-800"><span className="font-medium">{l.name}</span> invited you as {t(`circle.rel.${l.relation}`).toLowerCase()}.</p>
            <div className="flex gap-2">
              <Button size="sm" loading={accept.isPending && accept.variables === l.patientId} onClick={() => accept.mutate(l.patientId)}>{t('notifications.accept')}</Button>
              <Button size="sm" variant="secondary" disabled={decline.isPending} onClick={() => decline.mutate(l.patientId)}>{t('notifications.decline')}</Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
