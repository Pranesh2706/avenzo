import { useHealthQuery } from '@/lib/api';
import { cn } from '@/lib/cn';

/** Development helper: shows whether the API and database are reachable. */
export function ApiStatus() {
  const { data, isLoading, isError } = useHealthQuery();
  if (!import.meta.env.DEV) return null;

  const ok = data?.status === 'ok';
  const label = isLoading
    ? 'Checking API…'
    : isError
      ? 'API not reachable: start it with npm run dev'
      : ok
        ? 'API and database connected'
        : 'API up, database down: run npm run db:up';

  return (
    <p className="mt-12 flex items-center justify-center gap-2 text-xs text-muted" role="status">
      <span
        className={cn(
          'size-2 rounded-full',
          isLoading ? 'bg-muted' : ok ? 'bg-success' : 'bg-danger',
        )}
      />
      {label}
    </p>
  );
}
