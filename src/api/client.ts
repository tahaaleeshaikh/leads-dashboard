import type { PageMeta } from '@/types';

/** Address of the deployed backend (no trailing slash). In development it is empty: the Vite proxy forwards /api to the local backend. */
const PRODUCTION_API_URL = 'https://lead-dashboard-backend-yn0c.onrender.com';

export const API_URL: string = import.meta.env.PROD ? PRODUCTION_API_URL : '';
export const API_BASE = `${API_URL}/api`;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// ---- CSRF token (kept in memory only, never in localStorage) ----
let csrfToken: string | null = null;
export function setCsrfToken(token: string | null | undefined): void {
  csrfToken = token ?? null;
}
function currentCsrf(): string | null {
  if (csrfToken) return csrfToken;
  // Same-site deployments can also read the cookie
  const m = /(?:^|;\s*)ls_csrf=([^;]+)/.exec(document.cookie);
  return m?.[1] ?? null;
}

// ---- unauthorized listeners (session expired) ----
type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();
export function onUnauthorized(fn: Listener): () => void {
  unauthorizedListeners.add(fn);
  return () => unauthorizedListeners.delete(fn);
}

interface Envelope<T> {
  data: T;
  meta?: PageMeta & Record<string, unknown>;
}

const NETWORK_MESSAGE = 'Could not reach the server. Check your connection and try again.';

async function raw<T>(method: string, path: string, body?: unknown, signal?: AbortSignal): Promise<Envelope<T>> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = currentCsrf();
  if (token && method !== 'GET') headers['x-csrf-token'] = token;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if ((err as { name?: string }).name === 'AbortError') throw err;
    throw new ApiError(0, 'NETWORK', NETWORK_MESSAGE);
  }

  let json: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const err = (json as { error?: { code?: string; message?: string; details?: { fields?: Record<string, string> } } } | null)?.error;
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register') && path !== '/auth/me') {
      unauthorizedListeners.forEach((fn) => fn());
    }
    throw new ApiError(
      res.status,
      err?.code ?? 'ERROR',
      err?.message ?? (res.status >= 500 ? 'Something went wrong on our side. Please try again.' : 'The request failed.'),
      err?.details?.fields,
      err?.details,
    );
  }
  return (json ?? { data: null }) as Envelope<T>;
}

export const http = {
  get: async <T>(path: string, signal?: AbortSignal) => (await raw<T>('GET', path, undefined, signal)).data,
  page: async <T>(path: string, signal?: AbortSignal) => {
    const r = await raw<T[]>('GET', path, undefined, signal);
    return { data: r.data, meta: r.meta as PageMeta & Record<string, unknown> };
  },
  post: async <T>(path: string, body?: unknown) => (await raw<T>('POST', path, body ?? {})).data,
  put: async <T>(path: string, body?: unknown) => (await raw<T>('PUT', path, body ?? {})).data,
  patch: async <T>(path: string, body?: unknown) => (await raw<T>('PATCH', path, body ?? {})).data,
  delete: async <T>(path: string) => (await raw<T>('DELETE', path)).data,
};

export function qs(params: Record<string, string | number | boolean | undefined | null | string[]>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) continue;
    sp.set(k, Array.isArray(v) ? v.join(',') : String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/** User-friendly message for any thrown value. Never exposes raw error text. */
export function errorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof ApiError) return err.message;
  return fallback;
}
