import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState } from '@/components/shared/states';
import { Skeleton } from '@/components/ui/primitives';
import { useAuth } from '@/hooks/useAuth';

function FullPageSkeleton() {
  return (
    <div className="flex min-h-dvh flex-col gap-4 p-4 sm:p-6" aria-busy="true" aria-label="Loading">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

/** Protected routes: the session is checked with /auth/me on load. */
export function RequireAuth() {
  const { user, loading, unreachable, retry } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSkeleton />;
  if (unreachable && !user) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-md items-center p-4">
        <ErrorState title="Cannot reach the server" message="Check your internet connection and that the API is running, then try again." onRetry={retry} className="w-full" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

/**
 * Login and register are only for signed-out visitors. This is the ONLY place that redirects after
 * signing in (so pages never race with it): back to where the visitor came from, new owners to
 * Settings (to add their API keys), everyone else to the dashboard.
 */
export function PublicOnly() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageSkeleton />;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from;
    const safeFrom = from && from.startsWith('/') && !from.startsWith('//') ? from : null;
    return <Navigate to={safeFrom ?? (location.pathname === '/register' ? '/settings' : '/dashboard')} replace />;
  }
  return <Outlet />;
}
