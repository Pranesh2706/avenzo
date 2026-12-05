import { useEffect, useRef, type ReactNode } from 'react';
import { useRefreshSessionMutation } from './authApi';

/** On first load, quietly restores the session from the refresh cookie. */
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
