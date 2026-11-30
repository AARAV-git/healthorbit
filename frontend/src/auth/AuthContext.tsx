import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { confirmSignUp, fetchAuthSession, resendSignUpCode, signIn, signOut, signUp } from 'aws-amplify/auth';
import { useQueryClient } from '@tanstack/react-query';
import i18n from '@/i18n';
import { getMe, updateMe } from '@/api/users';
import { ROLES } from '@/config/constants';
import type { Role, User } from '@/types';

export interface AuthContextValue {
  user: User | null;
  role: Role | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (p: { name: string; email: string; password: string; role: Role }) => Promise<void>;
  confirmSignup: (email: string, code: string) => Promise<void>;
  resendCode: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  acceptConsent: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

function roleFromToken(groups: unknown, fallback?: Role): Role | null {
  const list = Array.isArray(groups) ? (groups as string[]) : [];
  return ROLES.find((r) => list.includes(r)) ?? fallback ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const session = await fetchAuthSession();
      const idToken = session.tokens?.idToken;
      if (!idToken) { setUser(null); setRole(null); return; }
      const me = await getMe();
      setUser(me);
      setRole(roleFromToken(idToken.payload['cognito:groups'], me.role));
      if (me.language && me.language !== i18n.language) void i18n.changeLanguage(me.language);
    } catch {
      setUser(null); setRole(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const login = useCallback(async (email: string, password: string) => {
    await signOut().catch(() => undefined); // clear any half-finished session
    const res = await signIn({ username: email.trim().toLowerCase(), password });
    if (!res.isSignedIn) {
      if (res.nextStep.signInStep === 'CONFIRM_SIGN_UP') throw new Error('Please confirm your email first. Sign up again to receive a new code.');
      throw new Error('Additional sign-in steps are not supported.');
    }
    setLoading(true);
    await load();
  }, [load]);

  const signup = useCallback(async ({ name, email, password, role: r }: { name: string; email: string; password: string; role: Role }) => {
    await signUp({
      username: email.trim().toLowerCase(),
      password,
      options: { userAttributes: { email: email.trim().toLowerCase(), name, 'custom:role': r } },
    });
  }, []);

  const confirmSignup = useCallback(async (email: string, code: string) => {
    await confirmSignUp({ username: email.trim().toLowerCase(), confirmationCode: code.trim() });
  }, []);

  const resendCode = useCallback(async (email: string) => {
    await resendSignUpCode({ username: email.trim().toLowerCase() });
  }, []);

  const logout = useCallback(async () => {
    await signOut().catch(() => undefined);
    qc.clear();
    setUser(null); setRole(null);
  }, [qc]);

  const acceptConsent = useCallback(async () => {
    const me = await updateMe({ consent: true });
    setUser(me);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, role, loading, login, signup, confirmSignup, resendCode, logout, acceptConsent, refresh: load }),
    [user, role, loading, login, signup, confirmSignup, resendCode, logout, acceptConsent, load],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
