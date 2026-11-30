import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { AuthFrame } from '@/components/layout/AuthFrame';
import { ROLE_HOME } from '@/config/constants';

export default function LoginPage() {
  const { t } = useTranslation();
  const { login, user, role } = useAuth();
  const navigate = useNavigate();
  const notice = (useLocation().state as { notice?: string } | null)?.notice;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user && role) return <Navigate to={ROLE_HOME[role]} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(null);
    try { await login(email, password); navigate('/', { replace: true }); }
    catch (err) { setError(err instanceof Error ? err.message : t('common.error')); }
    finally { setBusy(false); }
  };

  return (
    <AuthFrame>
      <h1 className="text-2xl font-semibold text-slate-900">{t('login.title')}</h1>
      {notice && <p role="status" className="mt-4 rounded-md bg-success-50 px-3 py-2 text-sm text-success-700">{notice}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div><label htmlFor="email" className="label">{t('common.email')}</label><input id="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" /></div>
        <div><label htmlFor="pw" className="label">{t('common.password')}</label><input id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" /></div>
        {error && <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-700">{error}</p>}
        <Button type="submit" size="lg" loading={busy} className="w-full">{t('login.submit')}</Button>
      </form>
      <p className="mt-6 text-sm text-slate-600">{t('login.noAccount')} <Link to="/signup" className="font-medium text-brand-600 hover:underline">{t('login.create')}</Link></p>
    </AuthFrame>
  );
}
