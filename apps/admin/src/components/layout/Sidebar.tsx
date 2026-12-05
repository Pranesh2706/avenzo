import { NavLink } from 'react-router';
import { ChevronsLeft } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/features/auth/useAuth';
import { BUILT_PHASE, NAV_GROUPS } from './nav';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
}

export function Sidebar({ collapsed, onToggle, onNavigate }: SidebarProps) {
  const permissions = useAuth().user?.permissions ?? [];
  // Only show what this admin's role can open.
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => permissions.includes(i.permission)),
  })).filter((g) => g.items.length > 0);
  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r border-line bg-panel transition-[width] duration-150',
        collapsed ? 'w-[72px]' : 'w-64',
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b border-line px-5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
          A
        </span>
        {!collapsed && (
          <div className="leading-tight">
            <p className="text-sm font-semibold">Avenzo</p>
            <p className="text-xs text-muted">Admin</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Admin">
        {groups.map((group) => (
          <div key={group.title}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
                {group.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon, phase }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={to === '/'}
                    onClick={onNavigate}
                    title={collapsed ? label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex h-9 items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150',
                        isActive
                          ? 'bg-brand-50 font-medium text-brand-700'
                          : 'text-ink/70 hover:bg-canvas hover:text-ink',
                        collapsed && 'justify-center px-0',
                      )
                    }
                  >
                    <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
                    {!collapsed && <span className="flex-1 truncate">{label}</span>}
                    {!collapsed && phase > BUILT_PHASE && to !== '/' && (
                      <span className="rounded px-1 text-[10px] font-medium text-muted/70">
                        Soon
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <button
        onClick={onToggle}
        className="hidden h-12 items-center gap-3 border-t border-line px-6 text-sm text-muted hover:text-ink lg:flex"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <ChevronsLeft className={cn('size-4 transition-transform', collapsed && 'rotate-180')} />
        {!collapsed && 'Collapse'}
      </button>
    </aside>
  );
}
