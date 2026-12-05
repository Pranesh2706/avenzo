import { useWatch, type Control, type FieldValues, type Path } from 'react-hook-form';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';

const RULES = [
  { label: '8+ characters', test: (v: string) => v.length >= 8 },
  { label: 'A letter', test: (v: string) => /[A-Za-z]/.test(v) },
  { label: 'A number', test: (v: string) => /\d/.test(v) },
  {
    label: 'Mixed case or symbol',
    test: (v: string) => (/[A-Z]/.test(v) && /[a-z]/.test(v)) || /[^A-Za-z0-9]/.test(v),
  },
];

const LEVELS = [
  { label: 'Too weak', color: 'bg-danger' },
  { label: 'Weak', color: 'bg-danger' },
  { label: 'Fair', color: 'bg-warning' },
  { label: 'Good', color: 'bg-brand-500' },
  { label: 'Strong', color: 'bg-brand-600' },
];

/** Live strength meter with the checklist the API enforces. */
export function PasswordStrength({ value }: { value: string }) {
  const passed = RULES.map((r) => r.test(value));
  const score = passed.filter(Boolean).length;
  const level = LEVELS[score] ?? LEVELS[0]!;

  return (
    <div className="mt-3" aria-live="polite">
      <div className="flex gap-1.5">
        {RULES.map((_, i) => (
          <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
            <motion.div
              className={cn('h-full rounded-full', level.color)}
              initial={false}
              animate={{ width: i < score ? '100%' : '0%' }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        {value && <span className="font-medium text-ink/70">{level.label}</span>}
        {RULES.map((r, i) => (
          <span
            key={r.label}
            className={cn(
              'flex items-center gap-1 transition-colors',
              passed[i] ? 'text-brand-600' : 'text-muted',
            )}
          >
            <Check
              className={cn('size-3 transition-opacity', passed[i] ? 'opacity-100' : 'opacity-30')}
              aria-hidden
            />
            {r.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Strength meter that follows a react-hook-form password field as the user types. */
export function WatchedPasswordStrength<T extends FieldValues>({
  control,
  name,
}: {
  control: Control<T>;
  name: Path<T>;
}) {
  const value = useWatch({ control, name }) as string | undefined;
  return <PasswordStrength value={value ?? ''} />;
}
