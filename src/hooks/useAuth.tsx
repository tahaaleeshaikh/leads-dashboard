import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { authApi } from '@/api/auth';
import { ApiError, onUnauthorized } from '@/api/client';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  /** True only during the very first check of the session */
  loading: boolean;
  /** The server could not be reached (not the same as signed out) */
  unreachable: boolean;
  retry: () => void;
  login: (input: { email: string; password: string }) => Promise<User>;
  register: (input: { name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ME_KEY = ['auth', 'me'] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();

  // Protected routes: check /auth/me on load. 401 means "signed out".
  const me = useQuery({
    queryKey: ME_KEY,
    queryFn: async () => {
      try {
        return await authApi.me();
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) return null;
        throw err;
      }
    },
    retry: (count, err) => !(err instanceof ApiError && err.status === 401) && count < 1,
    staleTime: 5 * 60_000,
  });

  /**
   * Drops every cached query of the previous session EXCEPT the auth query itself. (qc.clear() would
   * also remove it, leaving the observer attached to a dead query so the UI never learns about the change.)
   */
  const resetSession = useCallback(
    (user: User | null) => {
      void qc.cancelQueries();
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' });
      qc.setQueryData(ME_KEY, user);
    },
    [qc],
  );
  const clearSession = useCallback(() => resetSession(null), [resetSession]);

  // A 401 from any later request means the session expired
  useEffect(() => onUnauthorized(clearSession), [clearSession]);

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => resetSession(user),
  });
  const registerMutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: (user) => resetSession(user),
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user: me.data ?? null,
      loading: me.isPending,
      unreachable: me.isError,
      retry: () => void me.refetch(),
      login: (input) => loginMutation.mutateAsync(input),
      register: (input) => registerMutation.mutateAsync(input),
      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          clearSession();
        }
      },
    }),
    [me, loginMutation, registerMutation, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
