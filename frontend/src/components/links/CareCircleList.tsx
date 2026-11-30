import { ShieldOff } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { revokeLink, setNotifyOnMissed } from '@/api/careLinks';
import { Badge, type Tone } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import type { CareLink, LinkStatus } from '@/types';

const TONE: Record<LinkStatus, Tone> = { ACTIVE: 'success', PENDING: 'warning', REVOKED: 'neutral' };

export function CareCircleList({ links }: { links: CareLink[] }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const refresh = () => void qc.invalidateQueries({ queryKey: ['links'] });
  const revoke = useMutation({ mutationFn: (l: CareLink) => revokeLink(l.patientId, l.linkedUserId), onSuccess: refresh });
  const toggle = useMutation({ mutationFn: (l: CareLink) => setNotifyOnMissed(l.patientId, l.linkedUserId, !l.notifyOnMissed), onSuccess: refresh });

  const visible = links.filter((l) => l.status !== 'REVOKED');
  if (visible.length === 0) return <EmptyState title={t('circle.empty')} />;

  return (
    <ul className="divide-y divide-slate-100">
      {visible.map((l) => (
        <li key={l.linkedUserId} className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{l.name}</p>
            <div className="mt-1 flex items-center gap-2">
              <Badge tone="info">{t(`circle.rel.${l.relation}`)}</Badge>
              <Badge tone={TONE[l.status]}>{t(`circle.status.${l.status}`)}</Badge>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {l.status === 'ACTIVE' && (
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={l.notifyOnMissed} disabled={toggle.isPending} onChange={() => toggle.mutate(l)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />{t('circle.alerts')}
              </label>
            )}
            <Button size="sm" variant="secondary" loading={revoke.isPending && revoke.variables?.linkedUserId === l.linkedUserId}
              onClick={() => window.confirm(`${t('circle.revoke')}: ${l.name}?`) && revoke.mutate(l)}>
              <ShieldOff className="h-4 w-4" aria-hidden />{t('circle.revoke')}
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
