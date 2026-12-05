import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Bell, Menu, Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Sidebar } from './Sidebar';
import { ApiStatusDot } from './ApiStatusDot';
import { UserMenu } from './UserMenu';

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="flex h-dvh overflow-hidden">
      <div className="hidden lg:block">
        <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </div>

      {/* Mobile drawer */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-ink/30 transition-opacity lg:hidden',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={() => setMobileOpen(false)}
      >
        <div
          className={cn(
            'h-full w-64 transition-transform',
            mobileOpen ? 'translate-x-0' : '-translate-x-full',
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <Sidebar collapsed={false} onToggle={() => {}} onNavigate={() => setMobileOpen(false)} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-line bg-panel px-4 md:px-6">
          <button
            className="grid size-9 place-items-center rounded-lg hover:bg-canvas lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="size-5" />
          </button>
          <label className="relative hidden max-w-md flex-1 md:block">
            <span className="sr-only">Search</span>
            <Search
              className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              type="search"
              placeholder="Search orders, products, customers…"
              className="h-9 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 text-sm placeholder:text-muted focus:border-brand-500 focus:bg-panel focus:outline-none"
            />
          </label>
          <div className="ml-auto flex items-center gap-3">
            <ApiStatusDot />
            <button
              className="grid size-9 place-items-center rounded-lg hover:bg-canvas"
              aria-label="Notifications"
            >
              <Bell className="size-[18px]" strokeWidth={1.75} />
            </button>
            <UserMenu />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto">
          <div key={pathname} className="animate-[fade-in_220ms_ease-out]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
