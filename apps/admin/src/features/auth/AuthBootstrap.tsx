import { useEffect, useRef, type ReactNode } from 'react';
import { useRefreshSessionMutation } from './authApi';

/** Restores the admin session from the refresh cookie when the panel opens. */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  const [refresh] = useRefreshSessionMutation();
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void refresh();
  }, [refresh]);
  return children;
}
