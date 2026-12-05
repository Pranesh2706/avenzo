import { cn } from '@/lib/cn';

/** Placeholder shape shown while content loads. Match it to the final layout. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-lg bg-ink/[0.06]', className)} />;
}
