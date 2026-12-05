import { Link } from 'react-router';
import { SearchX } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={SearchX}
      title="Page not found"
      description="Check the address, or go back to the dashboard."
      action={
        <Link to="/" className="text-sm font-medium text-brand-600 hover:underline">
          Go to dashboard
        </Link>
      }
    />
  );
}
