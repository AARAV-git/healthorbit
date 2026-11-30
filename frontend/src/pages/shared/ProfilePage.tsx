import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { updateMe } from '@/api/users';
import { useAuth } from '@/auth/useAuth';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { LANGUAGES } from '@/config/constants';
import { formatDate } from '@/utils/date';
import { titleCase } from '@/utils/format';

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user, role, refresh } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [language, setLanguage] = useState(user?.language ?? i18n.language);
  const save = useMutation({ mutationFn: () => updateMe({ name: name.trim(), phone: phone.trim() || undefined, language }), onSuccess: async () => { await i18n.changeLanguage(language); await refresh(); } });
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <h1 className="text-2xl font-semibold text-slate-900">{t('profile.title')}</h1>
      <Card>
        <form onSubmit={submit} className="space-y-4">
          <div><label className="label">{t('common.email')}</label><input value={user?.email ?? ''} disabled className="input" /></div>
          <div><span className="label">Role</span><Badge tone="info">{role ? titleCase(role) : ''}</Badge></div>
          <div><label className="label">{t('common.name')}</label><input required value={name} onChange={(e) => setName(e.target.value)} className="input" /></div>
          <div><label className="label">{t('common.phone')}</label><input value={phone} onChange={(e) => setPhone(e.target.value)} className="input" placeholder="+91..." /></div>
          <div><label className="label">{t('common.language')}</label><select value={language} onChange={(e) => setLanguage(e.target.value)} className="input">{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select></div>
          {save.error && <p role="alert" className="text-sm text-danger-600">{save.error.message}</p>}
          {save.isSuccess && <p role="status" className="text-sm text-success-700">{t('profile.saved')}</p>}
          <Button type="submit" loading={save.isPending}>{t('common.save')}</Button>
        </form>
      </Card>
      <Card title={t('profile.consent')}><p className="text-sm text-slate-600">{user?.consentAt ? t('profile.consentOn', { date: formatDate(user.consentAt) }) : '-'}</p></Card>
    </div>
  );
}
