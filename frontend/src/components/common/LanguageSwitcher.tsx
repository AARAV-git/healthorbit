import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '@/config/constants';
import { updateMe } from '@/api/users';
import { useAuth } from '@/auth/useAuth';

export function LanguageSwitcher() {
  const { i18n, t } = useTranslation();
  const { user } = useAuth();

  const change = (code: string) => {
    void i18n.changeLanguage(code);
    if (user) void updateMe({ language: code }).catch(() => undefined); // remember across devices
  };

  return (
    <label className="inline-flex items-center gap-1.5 text-slate-600">
      <Languages className="h-4 w-4" aria-hidden />
      <span className="sr-only">{t('common.language')}</span>
      <select value={i18n.language} onChange={(e) => change(e.target.value)} className="rounded-md border border-slate-300 bg-white py-1 pl-2 pr-6 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500">
        {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}
