import { Link } from 'react-router';
import { Compass } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="This page wandered off"
      description="The link may be old, or the page is coming in a later phase."
      action={
        <Link
          to="/"
          className="mt-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-medium text-canvas"
        >
          Back to home
        </Link>
      }
    />
  );
}
