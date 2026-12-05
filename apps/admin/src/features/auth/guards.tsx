import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ShieldX } from 'lucide-react';
import type { Permission } from '@avenzo/shared';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth, useCan } from './useAuth';

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-4">
        <span className="grid size-11 animate-pulse place-items-center rounded-xl bg-brand-600 text-base font-bold text-white">
          A
        </span>
        <span className="h-1 w-24 overflow-hidden rounded-full bg-line">
          <span className="block h-full w-1/3 animate-[splash_1.1s_ease-in-out_infinite] rounded-full bg-brand-600" />
        </span>
      </div>
    </div>
  );
}

/** Only signed-in admins get past this point. */
export function RequireAdmin() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <Splash />;
  if (status === 'guest') {
    const next = location.pathname === '/' ? '' : `?next=${encodeURIComponent(location.pathname)}`;
    return <Navigate to={`/login${next}`} replace />;
  }
  return <Outlet />;
}

export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <Splash />;
  if (status === 'authenticated') {
    const next = new URLSearchParams(location.search).get('next');
    const safe = next?.startsWith('/') && !next.startsWith('//') ? next : '/';
    return <Navigate to={safe} replace />;
  }
  return <Outlet />;
}

/** Shows a polite "no access" screen instead of a page the admin's role cannot use. */
export function RequirePermission({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  const allowed = useCan(permission);
  if (!allowed) {
    return (
      <div className="p-6">
        <div className="rounded-xl border border-line bg-panel">
          <EmptyState
            icon={ShieldX}
            title="You don't have access to this page"
            description="Ask the store owner to update your role if you need it."
          />
        </div>
      </div>
    );
  }
  return children;
}
