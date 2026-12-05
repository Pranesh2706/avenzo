import { Navigate, Outlet, useLocation } from 'react-router';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from './useAuth';

/** Sends guests to sign in, then brings them back to the page they wanted. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === 'checking') {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-4 h-5 w-40" />
        <div className="mt-12 grid gap-8 md:grid-cols-[240px_1fr]">
          <Skeleton className="h-56" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }
  if (status === 'guest') {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }
  return <Outlet />;
}

/** Signed-in shoppers skip the login and register pages. */
export function GuestOnly() {
  const { status } = useAuth();
  if (status === 'authenticated') return <Navigate to="/account" replace />;
  return <Outlet />;
}
