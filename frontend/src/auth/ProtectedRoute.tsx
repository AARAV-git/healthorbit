import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Loader } from '@/components/common/Loader';
import { Button } from '@/components/common/Button';
import { ROLE_HOME } from '@/config/constants';
import type { Role } from '@/types';
import { useAuth } from './useAuth';

interface Props { roles?: Role[]; skipConsent?: boolean }

/** Blocks signed-out users, wrong roles, and users who have not accepted the data consent. */
export function ProtectedRoute({ roles, skipConsent }: Props) {
  const { user, role, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) return <Loader full />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!role) {
    return (
      <div className="mx-auto mt-24 max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center shadow-card">
        <h1 className="text-lg font-semibold text-slate-900">Account not ready</h1>
        <p className="mt-2 text-sm text-slate-600">Your role has not been assigned yet. Sign out and sign in again. If this continues, contact support.</p>
        <Button className="mt-4" onClick={() => void logout()}>Sign out</Button>
      </div>
    );
  }
  if (!skipConsent && !user.consentAt) return <Navigate to="/consent" replace />;
  if (roles && !roles.includes(role)) return <Navigate to={ROLE_HOME[role]} replace />;
  return <Outlet />;
}
