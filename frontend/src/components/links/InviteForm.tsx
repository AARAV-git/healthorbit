import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { inviteLink } from '@/api/careLinks';
import { lookupUser } from '@/api/users';
import { Button } from '@/components/common/Button';
import { RELATIONS, type Relation } from '@/config/constants';
import type { Role } from '@/types';

const NEEDS_ROLE: Record<Relation, Role> = { FAMILY: 'CAREGIVER', CAREGIVER: 'CAREGIVER', PHYSICIAN: 'PHYSICIAN', PHARMACIST: 'PHARMACIST' };

/** Patient invites family / caretaker / doctor / pharmacist by email. */
export function InviteForm() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const [relation, setRelation] = useState<Relation>('FAMILY');
  const [notify, setNotify] = useState(true);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const invite = useMutation({
    mutationFn: async () => {
      const found = await lookupUser(email.trim().toLowerCase());
      if (found.role !== NEEDS_ROLE[relation]) throw new Error(`That account is a ${found.role.toLowerCase()}, which does not match "${t(`circle.rel.${relation}`)}".`);
      await inviteLink({ email: email.trim().toLowerCase(), relation, notifyOnMissed: notify });
      return found;
    },
    onSuccess: (found) => { setMessage({ ok: true, text: `${t('circle.sent')} (${found.name})` }); setEmail(''); void qc.invalidateQueries({ queryKey: ['links'] }); },
    onError: (e: Error) => setMessage({ ok: false, text: e.message }),
  });

  const submit = (e: FormEvent) => { e.preventDefault(); setMessage(null); invite.mutate(); };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-[1fr_12rem]">
      <div>
        <label htmlFor="inv-email" className="label">{t('circle.email')}</label>
        <input id="inv-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="name@example.com" />
      </div>
      <div>
        <label htmlFor="inv-rel" className="label">{t('circle.relation')}</label>
        <select id="inv-rel" value={relation} onChange={(e) => setRelation(e.target.value as Relation)} className="input">
          {RELATIONS.map((r) => <option key={r} value={r}>{t(`circle.rel.${r}`)}</option>)}
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-brand-600" />{t('circle.alerts')}
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" loading={invite.isPending}>{t('circle.invite')}</Button>
        {message && <p role="status" className={message.ok ? 'text-sm text-success-700' : 'text-sm text-danger-600'}>{message.text}</p>}
      </div>
    </form>
  );
}
