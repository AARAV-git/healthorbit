import { fetchAuthSession, signOut } from 'aws-amplify/auth';
import { API_URL } from '@/config/aws';

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function getIdToken(): Promise<string | undefined> {
  const session = await fetchAuthSession();
  return session.tokens?.idToken?.toString(); // ID token (not the access token): the API authorizer expects it
}

type Query = Record<string, string | number | boolean | undefined | null>;
interface Options { body?: unknown; query?: Query }

function buildUrl(path: string, query?: Query): string {
  const qs = new URLSearchParams();
  Object.entries(query ?? {}).forEach(([k, v]) => v != null && v !== '' && qs.set(k, String(v)));
  const s = qs.toString();
  return `${API_URL}${path}${s ? `?${s}` : ''}`;
}

/** Accepts both { error: "CODE", message } and { error: { code, message } }. */
function normalizeError(status: number, data: any): ApiError {
  const e = data?.error;
  const code = typeof e === 'string' ? e : e?.code ?? 'UNKNOWN';
  const message = data?.message ?? e?.message ?? (status >= 500 ? 'Something went wrong. Please try again.' : 'Request failed');
  return new ApiError(status, code, message);
}

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, opts: Options = {}): Promise<T> {
  const token = await getIdToken();
  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: token } : {}) },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'Cannot reach the server. Check your connection.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    await signOut().catch(() => undefined);
    window.location.assign('/login');
    throw new ApiError(401, 'UNAUTHENTICATED', 'Session expired. Please sign in again.');
  }
  if (!res.ok) throw normalizeError(res.status, data);
  return data as T;
}

export const enc = encodeURIComponent;
