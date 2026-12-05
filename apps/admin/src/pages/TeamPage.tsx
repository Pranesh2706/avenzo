import { useMemo, useState } from 'react';
import { Check, Pencil, RotateCw, Search, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { PERMISSIONS, type AdminListItem, type Permission, type RoleSummary } from '@avenzo/shared';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { Avatar } from '@/components/ui/Avatar';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { AdminDrawer } from '@/features/team/AdminDrawer';
import { useAdminsQuery, useRolesQuery } from '@/features/team/teamApi';
import { useAuth } from '@/features/auth/useAuth';
import { timeAgo } from '@/lib/time';
import { cn } from '@/lib/cn';

type Tab = 'members' | 'roles';

const ROLE_TONES: Record<string, string> = {
  Owner: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  Manager: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Support: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Inventory: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  Viewer: 'bg-gray-100 text-gray-600 ring-gray-500/20',
};

function RolePill({ name }: { name: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        ROLE_TONES[name] ?? 'bg-rose-50 text-rose-700 ring-rose-600/20',
      )}
    >
      {name}
    </span>
  );
}

function StatusDot({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className={cn('size-1.5 rounded-full', active ? 'bg-success' : 'bg-muted/60')} />
      <span className={active ? 'text-ink' : 'text-muted'}>
        {active ? 'Active' : 'Deactivated'}
      </span>
    </span>
  );
}

interface QueryState<T> {
  data?: T;
  isLoading: boolean;
  isError: boolean;
  refetch: () => unknown;
}

function ErrorPanel({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <EmptyState
      icon={RotateCw}
      title={`Couldn't load ${what}`}
      description="Check that the API is running, then try again."
      action={
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      }
    />
  );
}

export function TeamPage() {
  const [tab, setTab] = useState<Tab>('members');
  const [drawer, setDrawer] = useState<{ open: boolean; admin?: AdminListItem }>({ open: false });
  const admins = useAdminsQuery();
  const roles = useRolesQuery();
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Team & roles"
        description="Invite teammates and decide what each of them can see and change."
        actions={
          <Button onClick={() => setDrawer({ open: true })} disabled={!roles.data}>
            <UserPlus className="size-4" aria-hidden />
            Add member
          </Button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'members', label: 'Members', count: admins.data?.length },
          { value: 'roles', label: 'Roles', count: roles.data?.length },
        ]}
      />

      <div key={tab} className="animate-[fade-in_200ms_ease-out]">
        {tab === 'members' ? (
          <Members
            query={admins}
            selfId={user?.id}
            onEdit={(admin) => setDrawer({ open: true, admin })}
            onAdd={() => setDrawer({ open: true })}
          />
        ) : (
          <Roles query={roles} />
        )}
      </div>

      {roles.data && (
        <AdminDrawer
          key={drawer.admin?.id ?? 'new'}
          open={drawer.open}
          onClose={() => setDrawer((d) => ({ ...d, open: false }))}
          roles={roles.data}
          admin={drawer.admin}
          isSelf={drawer.admin?.id === user?.id}
        />
      )}
    </div>
  );
}

function Members({
  query,
  selfId,
  onEdit,
  onAdd,
}: {
  query: QueryState<AdminListItem[]>;
  selfId?: string;
  onEdit: (a: AdminListItem) => void;
  onAdd: () => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!query.data) return [];
    if (!q) return query.data;
    return query.data.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.role.name.toLowerCase().includes(q),
    );
  }, [query.data, search]);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-panel shadow-sm shadow-ink/[0.02]">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
        <label className="relative w-full max-w-xs">
          <span className="sr-only">Search members</span>
          <Search
            className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email or role"
            className="h-9 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm placeholder:text-muted focus:border-brand-500 focus:bg-panel focus:outline-none"
          />
        </label>
        {query.data && (
          <p className="ml-auto text-xs text-muted">
            {query.data.filter((a) => a.isActive).length} active of {query.data.length}
          </p>
        )}
      </div>

      {query.isLoading ? (
        <ul className="divide-y divide-line" aria-label="Loading members">
          {Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-3.5">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="hidden h-5 w-16 rounded-full md:block" />
              <Skeleton className="hidden h-4 w-20 md:block" />
            </li>
          ))}
        </ul>
      ) : query.isError ? (
        <ErrorPanel what="your team" onRetry={() => void query.refetch()} />
      ) : filtered.length === 0 ? (
        search ? (
          <EmptyState
            icon={Search}
            title="No one matches that search"
            description={`Nothing found for “${search}”.`}
            action={
              <Button variant="secondary" onClick={() => setSearch('')}>
                Clear search
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={Users}
            title="It's just you so far"
            description="Add teammates to share the work."
            action={<Button onClick={onAdd}>Add member</Button>}
          />
        )
      ) : (
        <table className="w-full text-sm">
          <thead className="hidden bg-canvas/60 text-left text-xs font-medium text-muted md:table-header-group">
            <tr>
              <th className="px-4 py-2.5 font-medium">Member</th>
              <th className="px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Last sign-in</th>
              <th className="w-12 px-4 py-2.5">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {filtered.map((a) => (
              <tr
                key={a.id}
                className={cn(
                  'group relative flex flex-wrap items-center gap-x-3 gap-y-2 py-3 pl-4 pr-14 transition-colors hover:bg-canvas/50 md:table-row md:p-0',
                  !a.isActive && 'opacity-60',
                )}
              >
                <td className="flex w-full min-w-0 items-center gap-3 md:w-auto md:px-4 md:py-3">
                  <Avatar name={a.name} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-medium">
                      <span className="truncate">{a.name}</span>
                      {a.id === selfId && (
                        <span className="shrink-0 rounded-md bg-ink/[0.06] px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-ink/60">
                          You
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted">{a.email}</p>
                  </div>
                </td>
                <td className="pl-12 md:px-4 md:py-3">
                  <RolePill name={a.role.name} />
                </td>
                <td className="md:px-4 md:py-3">
                  <StatusDot active={a.isActive} />
                </td>
                <td className="w-full pl-12 text-xs text-muted md:w-auto md:px-4 md:py-3 md:text-sm">
                  <span className="md:hidden">
                    {a.lastLoginAt ? `Signed in ${timeAgo(a.lastLoginAt)}` : 'Never signed in'}
                  </span>
                  <span className="hidden md:inline">{timeAgo(a.lastLoginAt)}</span>
                </td>
                <td className="absolute right-3 top-3 md:static md:px-4 md:py-3">
                  <button
                    onClick={() => onEdit(a)}
                    className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-canvas hover:text-ink md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
                    aria-label={`Edit ${a.name}`}
                  >
                    <Pencil className="size-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const PERMISSION_GROUPS: { label: string; prefix: string }[] = [
  { label: 'Dashboard', prefix: 'dashboard' },
  { label: 'Products', prefix: 'products' },
  { label: 'Catalog', prefix: 'catalog' },
  { label: 'Inventory', prefix: 'inventory' },
  { label: 'Orders', prefix: 'orders' },
  { label: 'Customers', prefix: 'customers' },
  { label: 'Promotions', prefix: 'promotions' },
  { label: 'Reviews', prefix: 'reviews' },
  { label: 'Reports', prefix: 'reports' },
  { label: 'Admins', prefix: 'admins' },
  { label: 'Settings', prefix: 'settings' },
  { label: 'Logs', prefix: 'logs' },
];

const VERB_ORDER = ['read', 'write'];
function rank(p: Permission) {
  const i = VERB_ORDER.indexOf(p.split('.')[1]!);
  return i === -1 ? VERB_ORDER.length : i;
}

function verb(p: Permission) {
  const v = p.split('.')[1]!;
  return v === 'read' ? 'view' : v === 'write' ? 'edit' : v;
}

function Roles({ query }: { query: QueryState<RoleSummary[]> }) {
  if (query.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="space-y-3 rounded-xl border border-line bg-panel p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-48" />
            <Skeleton className="h-20 w-full" />
          </div>
        ))}
      </div>
    );
  }
  if (query.isError || !query.data) {
    return (
      <div className="rounded-xl border border-line bg-panel">
        <ErrorPanel what="roles" onRetry={() => void query.refetch()} />
      </div>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {query.data.map((role, i) => (
        <RoleCard key={role.id} role={role} index={i} />
      ))}
    </div>
  );
}

function RoleCard({ role, index }: { role: RoleSummary; index: number }) {
  const full = role.permissions.length === PERMISSIONS.length;
  return (
    <article
      className="flex flex-col rounded-xl border border-line bg-panel p-5 shadow-sm shadow-ink/[0.02] transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-ink/[0.05] animate-[pop-in_250ms_ease-out_both]"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold">
            {role.name}
            {role.isSystem && (
              <span className="rounded-md bg-canvas px-1.5 py-px text-[10px] font-medium uppercase tracking-wide text-muted ring-1 ring-line">
                Built-in
              </span>
            )}
          </h3>
          <p className="mt-1 text-sm text-muted">{role.description ?? 'Custom role'}</p>
        </div>
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
          <ShieldCheck className="size-[18px]" strokeWidth={1.75} />
        </span>
      </header>

      <ul className="mt-4 flex-1 space-y-1.5 border-t border-line pt-4 text-[13px]">
        {PERMISSION_GROUPS.map((g) => {
          const perms = role.permissions
            .filter((p) => p.startsWith(`${g.prefix}.`))
            .sort((a, b) => rank(a) - rank(b));
          return (
            <li key={g.prefix} className="flex items-center justify-between gap-2">
              <span className={perms.length ? 'text-ink' : 'text-muted/70'}>{g.label}</span>
              {perms.length ? (
                <span className="flex flex-wrap justify-end gap-1">
                  {perms.map((p) => (
                    <span
                      key={p}
                      className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-1.5 py-px text-[11px] font-medium text-brand-700"
                    >
                      <Check className="size-3" strokeWidth={2.5} />
                      {verb(p)}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="text-[11px] text-muted/70">No access</span>
              )}
            </li>
          );
        })}
      </ul>

      <footer className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
        <span>
          {role.adminCount} {role.adminCount === 1 ? 'member' : 'members'}
        </span>
        <span>
          {full ? 'Full access' : `${role.permissions.length} of ${PERMISSIONS.length} permissions`}
        </span>
      </footer>
    </article>
  );
}
