import { Hammer } from 'lucide-react';
import { useLocation } from 'react-router';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { ALL_NAV_ITEMS } from '@/components/layout/nav';

/** Stand-in screen for modules that are built in later phases. */
export function ModulePlaceholder() {
  const { pathname } = useLocation();
  const item = ALL_NAV_ITEMS.find((i) => i.to !== '/' && pathname.startsWith(i.to));
  if (!item) return null;
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <PageHeader title={item.label} />
      <div className="rounded-xl border border-line bg-panel">
        <EmptyState
          icon={Hammer}
          title={`${item.label} arrives in Phase ${item.phase}`}
          description="The navigation, layout and permissions are ready. The screens are built in their phase."
        />
      </div>
    </div>
  );
}
