import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  KeyRound,
  LogIn,
  type LucideIcon,
  Pencil,
  RotateCw,
  ScrollText,
  UserPlus,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { Avatar } from '@/components/ui/Avatar';
import { useActivityQuery } from '@/features/team/teamApi';
import { formatDateTime, timeAgo } from '@/lib/time';
import { cn } from '@/lib/cn';

const LIMIT = 20;

const ACTIONS: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  'admin.login': { label: 'Signed in', icon: LogIn, tone: 'bg-sky-50 text-sky-700' },
  'admin.created': {
    label: 'Added a team member',
    icon: UserPlus,
    tone: 'bg-brand-50 text-brand-700',
  },
  'admin.updated': {
    label: 'Updated a team member',
    icon: Pencil,
    tone: 'bg-amber-50 text-amber-700',
  },
  'admin.password_changed': {
    label: 'Changed their password',
    icon: KeyRound,
    tone: 'bg-violet-50 text-violet-700',
  },
};

const ENTITY_LABELS: Record<string, string> = { admin: 'Team' };

function describe(action: string) {
  return (
    ACTIONS[action] ?? {
      label: action.replace(/[._]/g, ' '),
      icon: ScrollText,
      tone: 'bg-canvas text-muted',
    }
  );
}

export function ActivityPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useActivityQuery({
    page,
    limit: LIMIT,
  });
  const total = data?.meta.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / LIMIT));
  const from = total === 0 ? 0 : (page - 1) * LIMIT + 1;
  const to = Math.min(page * LIMIT, total);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Activity log"
        description="Every sign-in and change made by your team, newest first."
        actions={
          <Button
            variant="secondary"
            onClick={() => void refetch()}
            loading={isFetching && !isLoading}
          >
            {!(isFetching && !isLoading) && <RotateCw className="size-4" aria-hidden />}
            Refresh
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border border-line bg-panel shadow-sm shadow-ink/[0.02]">
        {isLoading ? (
          <ul className="divide-y divide-line" aria-label="Loading activity">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="flex items-center gap-4 px-5 py-4">
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-64 max-w-full" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="hidden h-3 w-20 sm:block" />
              </li>
            ))}
          </ul>
        ) : isError ? (
          <EmptyState
            icon={RotateCw}
            title="Couldn't load the activity log"
            description="Check that the API is running, then try again."
            action={
              <Button variant="secondary" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : !data || data.data.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="Nothing recorded yet"
            description="Sign-ins and changes by your team will show up here."
          />
        ) : (
          <ol
            className={cn('divide-y divide-line transition-opacity', isFetching && 'opacity-60')}
            aria-busy={isFetching}
          >
            {data.data.map((item, i) => {
              const { label, icon: Icon, tone } = describe(item.action);
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-4 px-5 py-3.5 animate-[fade-in_250ms_ease-out_both]"
                  style={{ animationDelay: `${Math.min(i, 10) * 25}ms` }}
                >
                  <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', tone)}>
                    <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">
                      <span className="font-medium">{item.admin?.name ?? 'System'}</span>{' '}
                      <span className="text-ink/70">
                        {label.charAt(0).toLowerCase() + label.slice(1)}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {ENTITY_LABELS[item.entityType] ?? item.entityType}
                      {item.ip && <> · {item.ip}</>}
                    </p>
                  </div>
                  {item.admin && (
                    <span className="hidden md:block">
                      <Avatar name={item.admin.name} size="sm" />
                    </span>
                  )}
                  <time
                    dateTime={item.createdAt}
                    title={formatDateTime(item.createdAt)}
                    className="w-24 shrink-0 text-right text-xs text-muted"
                  >
                    {timeAgo(item.createdAt)}
                  </time>
                </li>
              );
            })}
          </ol>
        )}

        {total > 0 && (
          <footer className="flex items-center justify-between gap-4 border-t border-line px-5 py-3 text-sm">
            <p className="text-muted">
              <span className="tabular-nums text-ink">
                {from}–{to}
              </span>{' '}
              of <span className="tabular-nums text-ink">{total}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1 || isFetching}
                onClick={() => setPage((p) => p - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="text-xs tabular-nums text-muted">
                Page {page} of {pages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= pages || isFetching}
                onClick={() => setPage((p) => p + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
