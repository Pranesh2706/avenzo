import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'neutral' | 'sale' | 'new' | 'low';
const tones: Record<Tone, string> = {
  neutral: 'bg-ink/5 text-ink',
  sale: 'bg-accent-500 text-white',
  new: 'bg-brand-600 text-canvas',
  low: 'bg-warning/10 text-warning',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
