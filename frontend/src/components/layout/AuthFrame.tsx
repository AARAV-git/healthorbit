import type { ReactNode } from 'react';
import { HeartPulse, ShieldCheck, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';

/** Two-panel frame used by login, signup and consent. */
export function AuthFrame({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-full">
      <aside className="hidden w-5/12 flex-col justify-between bg-brand-800 p-10 text-white lg:flex">
        <div className="flex items-center gap-3"><img src="/favicon.svg" alt="" className="h-10 w-10" /><span className="text-2xl font-semibold tracking-tight">HealthOrbit</span></div>
        <div>
          <h2 className="text-3xl font-semibold leading-snug">{t('app.tagline')}</h2>
          <ul className="mt-8 space-y-4 text-brand-100">
            <li className="flex gap-3"><HeartPulse className="mt-0.5 h-5 w-5 shrink-0" />Reminders for every dose, and a reason whenever one is missed.</li>
            <li className="flex gap-3"><Users className="mt-0.5 h-5 w-5 shrink-0" />Family, doctor and pharmacist are told, so someone can step in.</li>
            <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />Your data is shared only with people you approve.</li>
          </ul>
        </div>
        <p className="text-xs text-brand-300">Built on AWS - Mumbai region</p>
      </aside>
      <main className="flex flex-1 flex-col">
        <div className="flex justify-end p-4"><LanguageSwitcher /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 pb-12">{children}</div>
      </main>
    </div>
  );
}
