import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { AuthFrame } from '@/components/layout/AuthFrame';
import { ROLE_HOME } from '@/config/constants';

/** Blocks the app until the user accepts the data consent (DPDP Act, 2023). */
export default function ConsentPage() {
  const { t } = useTranslation();
  const { user, role, acceptConsent, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user?.consentAt && role) return <Navigate to={ROLE_HOME[role]} replace />;

  const accept = async () => {
    setBusy(true); setError(null);
    try { await acceptConsent(); navigate('/', { replace: true }); }
    catch (e) { setError(e instanceof Error ? e.message : t('common.error')); }
    finally { setBusy(false); }
  };

  return (
    <AuthFrame>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600"><ShieldCheck className="h-6 w-6" /></div>
      <h1 className="text-2xl font-semibold text-slate-900">{t('consent.title')}</h1>
      <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600"><p>{t('consent.p1')}</p><p>{t('consent.p2')}</p><p>{t('consent.p3')}</p></div>
      {error && <p role="alert" className="mt-4 rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-700">{error}</p>}
      <Button size="lg" className="mt-6 w-full" loading={busy} onClick={() => void accept()}>{t('consent.accept')}</Button>
      <button onClick={() => void logout()} className="mt-3 w-full text-center text-sm text-slate-500 hover:underline">{t('consent.signOut')}</button>
    </AuthFrame>
  );
}
