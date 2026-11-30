import { NavLink } from 'react-router-dom';
import { Activity, Building2, Bell, ClipboardList, History, HeartPulse, Home, Pill, PillBottle, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '@/types';
import { cn } from '@/utils/format';

export interface NavItem { to: string; label: string; icon: LucideIcon; end?: boolean }

export function navFor(role: Role): NavItem[] {
  switch (role) {
    case 'PATIENT':
      return [
        { to: '/patient', label: 'nav.home', icon: Home, end: true },
        { to: '/patient/medicines', label: 'nav.medicines', icon: Pill },
        { to: '/patient/history', label: 'nav.history', icon: History },
        { to: '/patient/circle', label: 'nav.circle', icon: Users },
      ];
    case 'CAREGIVER':
      return [{ to: '/caregiver', label: 'nav.patients', icon: HeartPulse, end: false }];
    case 'PHYSICIAN':
      return [{ to: '/physician', label: 'nav.patients', icon: Activity, end: false }];
    case 'PHARMACIST':
      return [
        { to: '/pharmacist', label: 'nav.home', icon: Home, end: true },
        { to: '/pharmacist/dispense', label: 'nav.dispense', icon: PillBottle },
        { to: '/pharmacist/history', label: 'nav.dispenseHistory', icon: ClipboardList },
      ];
    case 'HOSPITAL_ADMIN':
      return [{ to: '/hospital', label: 'nav.overview', icon: Building2, end: true }];
  }
}

export function Sidebar({ role }: { role: Role }) {
  const { t } = useTranslation();
  const items = [...navFor(role), { to: '/notifications', label: 'nav.notifications', icon: Bell } as NavItem];
  return (
    <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white lg:block">
      <nav className="sticky top-16 space-y-1 p-3" aria-label="Main">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => cn('flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium', isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900')}>
            <Icon className="h-4 w-4" aria-hidden />{t(label)}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export function BottomNav({ role }: { role: Role }) {
  const { t } = useTranslation();
  const items = [...navFor(role), { to: '/notifications', label: 'nav.notifications', icon: Bell } as NavItem];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink key={to} to={to} end={end}
          className={({ isActive }) => cn('flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium', isActive ? 'text-brand-700' : 'text-slate-500')}>
          <Icon className="h-5 w-5" aria-hidden /><span className="truncate">{t(label)}</span>
        </NavLink>
      ))}
    </nav>
  );
}
