import { IndianRupee, PackageOpen, ShoppingCart, TrendingUp, Users, Package } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { useAuth } from '@/features/auth/useAuth';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const KPIS = [
  { label: 'Total revenue', icon: IndianRupee },
  { label: 'Total orders', icon: ShoppingCart },
  { label: 'Customers', icon: Users },
  { label: 'Products', icon: Package },
];

export function DashboardPage() {
  const first = useAuth().user?.name.split(' ')[0];
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <PageHeader
        title={first ? `${greeting()}, ${first}` : 'Dashboard'}
        description="Your store at a glance. Live numbers connect in Phase 9."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map(({ label, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-line bg-panel p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">{label}</p>
              <Icon className="size-4 text-muted" strokeWidth={1.75} aria-hidden />
            </div>
            <p className="mt-3 text-2xl font-semibold tabular-nums">—</p>
            <p className="mt-1 text-xs text-muted">No data yet</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="rounded-xl border border-line bg-panel xl:col-span-2">
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold">Revenue, last 30 days</h2>
          </header>
          <EmptyState
            icon={TrendingUp}
            title="No sales yet"
            description="Once orders come in, daily revenue appears here as an area chart."
          />
        </section>
        <section className="rounded-xl border border-line bg-panel">
          <header className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold">Recent orders</h2>
          </header>
          <EmptyState
            icon={PackageOpen}
            title="No orders yet"
            description="New orders show up here in real time."
          />
        </section>
      </div>
    </div>
  );
}
