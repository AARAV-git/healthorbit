import { Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { Header } from './Header';
import { BottomNav, Sidebar } from './Sidebar';

/** Header + sidebar (desktop) + bottom nav (mobile) around every signed-in page. */
export function AppShell() {
  const { role } = useAuth();
  if (!role) return null;
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <div className="flex flex-1">
        <Sidebar role={role} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:pb-8">
          <Outlet />
        </main>
      </div>
      <BottomNav role={role} />
    </div>
  );
}
