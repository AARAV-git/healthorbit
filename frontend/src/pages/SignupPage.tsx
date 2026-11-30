import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { AuthFrame } from '@/components/layout/AuthFrame';
import { SELF_SIGNUP_ROLES } from '@/config/constants';
import type { Role } from '@/types';
import { cn } from '@/utils/format';

export default function SignupPage() {
  const { t } = useTranslation();
  const { signup, confirmSignup, resendCode } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'PATIENT' as Role });
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError(null); setInfo(null);
    try { await fn(); } catch (err) { setError(err instanceof Error ? err.message : t('common.error')); } finally { setBusy(false); }
  };

  const submitDetails = (e: FormEvent) => { e.preventDefault(); void run(async () => { await signup(form); setStep('verify'); }); };
  const submitCode = (e: FormEvent) => { e.preventDefault(); void run(async () => { await confirmSignup(form.email, code); navigate('/login', { replace: true, state: { notice: t('signup.done') } }); }); };

  return (
    <AuthFrame>
      <h1 className="text-2xl font-semibold text-slate-900">{t('signup.title')}</h1>
      {step === 'details' ? (
        <form onSubmit={submitDetails} className="mt-6 space-y-4">
          <div><label className="label">{t('signup.role')}</label>
            <div className="grid grid-cols-2 gap-3" role="radiogroup">
              {SELF_SIGNUP_ROLES.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={form.role === r} onClick={() => setForm({ ...form, role: r })}
                  className={cn('rounded-lg border px-3 py-3 text-sm font-medium', form.role === r ? 'border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600' : 'border-slate-300 text-slate-700 hover:bg-slate-50')}>
                  {t(r === 'PATIENT' ? 'signup.patient' : 'signup.caregiver')}
                </button>
              ))}
            </div>
          </div>
          <div><label className="label">{t('common.name')}</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" autoComplete="name" /></div>
          <div><label className="label">{t('common.email')}</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" autoComplete="email" /></div>
          <div><label className="label">{t('common.password')}</label><input type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" autoComplete="new-password" /><p className="mt-1 text-xs text-slate-500">At least 8 characters, with a number.</p></div>
          {error && <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-700">{error}</p>}
          <Button type="submit" size="lg" loading={busy} className="w-full">{t('signup.submit')}</Button>
        </form>
      ) : (
        <form onSubmit={submitCode} className="mt-6 space-y-4">
          <p className="text-sm text-slate-600">{t('signup.codeHelp', { email: form.email })}</p>
          <div><label className="label">{t('signup.code')}</label><input required inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className="input text-center text-lg tracking-widest" /></div>
          {error && <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger-700">{error}</p>}
          {info && <p role="status" className="text-sm text-success-700">{info}</p>}
          <Button type="submit" size="lg" loading={busy} className="w-full">{t('signup.verify')}</Button>
          <button type="button" className="text-sm font-medium text-brand-600 hover:underline" onClick={() => void run(async () => { await resendCode(form.email); setInfo('Code sent.'); })}>{t('signup.resend')}</button>
        </form>
      )}
      <p className="mt-6 text-sm text-slate-600">{t('signup.have')} <Link to="/login" className="font-medium text-brand-600 hover:underline">{t('login.submit')}</Link></p>
    </AuthFrame>
  );
}
