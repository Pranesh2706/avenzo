import { cn } from '@/lib/cn';
import { initials } from '@/features/auth/useAuth';

const TINTS = [
  'bg-brand-100 text-brand-700',
  'bg-amber-100 text-amber-800',
  'bg-sky-100 text-sky-800',
  'bg-rose-100 text-rose-800',
  'bg-violet-100 text-violet-800',
];

/** Initials avatar with a stable colour per person. */
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const tint = TINTS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-semibold',
        tint,
        size === 'sm' ? 'size-7 text-[10px]' : 'size-9 text-xs',
      )}
    >
      {initials(name)}
    </span>
  );
}
