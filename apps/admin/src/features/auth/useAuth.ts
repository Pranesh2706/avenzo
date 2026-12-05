import type { Permission } from '@avenzo/shared';
import { useAppSelector } from '@/app/hooks';

export function useAuth() {
  return useAppSelector((s) => s.auth);
}

/** True if the signed-in admin has every listed permission. */
export function useCan(...needed: Permission[]): boolean {
  const permissions = useAppSelector((s) => s.auth.user?.permissions);
  return !!permissions && needed.every((p) => permissions.includes(p));
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}
