import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LogOut, User as UserIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/auth/useAuth';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { ROLE_HOME } from '@/config/constants';
import { titleCase } from '@/utils/format';

export function Header() {
  const { user, role, logout } = useAuth();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <Link to={role ? ROLE_HOME[role] : '/'} className="flex items-center gap-2.5">
        <img src="/favicon.svg" alt="" className="h-8 w-8" />
        <span className="text-lg font-semibold tracking-tight text-brand-800">HealthOrbit</span>
      </Link>
      <div className="flex items-center gap-3 sm:gap-4">
        <LanguageSwitcher />
        <NotificationBell />
        <div className="relative" ref={ref}>
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50" aria-haspopup="menu" aria-expanded={open}>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">{user?.name?.[0]?.toUpperCase() ?? '?'}</span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight text-slate-800">{user?.name}</span>
              <span className="block text-xs leading-tight text-slate-500">{role ? titleCase(role) : ''}</span>
            </span>
            <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden />
          </button>
          {open && (
            <div role="menu" className="absolute right-0 mt-2 w-48 rounded-md border border-slate-200 bg-white py-1 shadow-lg">
              <Link role="menuitem" to="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><UserIcon className="h-4 w-4" />{t('nav.profile')}</Link>
              <button role="menuitem" onClick={() => void logout()} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><LogOut className="h-4 w-4" />{t('nav.signOut')}</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
