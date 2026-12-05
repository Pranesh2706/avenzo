import { useAppSelector } from '@/app/hooks';

export function useAuth() {
  return useAppSelector((s) => s.auth);
}

/** "Asha Rao" -> "AR" */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');
}

/** Only allow redirects back into this site, never to another domain. */
export function safeNext(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/account';
}
