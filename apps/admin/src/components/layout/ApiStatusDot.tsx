import { useHealthQuery } from '@/lib/api';
import { cn } from '@/lib/cn';

/** Small status light in the top bar: green when the API and database are reachable. */
export function ApiStatusDot() {
  const { data, isLoading, isError } = useHealthQuery(undefined, { pollingInterval: 60_000 });
  const ok = data?.status === 'ok';
  const label = isLoading
    ? 'Checking API'
    : isError
      ? 'API offline'
      : ok
        ? 'All systems normal'
        : 'Database offline';
  return (
    <span
      className="hidden items-center gap-2 rounded-full border border-line px-2.5 py-1 text-xs text-muted md:flex"
      role="status"
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          isLoading ? 'bg-muted' : ok ? 'bg-success' : 'bg-danger',
        )}
      />
      {label}
    </span>
  );
}
