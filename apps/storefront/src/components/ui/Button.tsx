import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'link' | 'inverse' | 'ghostInverse' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-brand-600 text-canvas hover:bg-brand-700 shadow-sm hover:-translate-y-0.5 hover:shadow-md',
  secondary: 'border border-ink/15 bg-surface text-ink hover:border-ink/40',
  ghost: 'text-ink hover:bg-ink/5',
  link: 'text-brand-600 underline-offset-4 hover:underline px-0',
  /** For dark backgrounds such as the hero */
  inverse: 'bg-canvas text-ink hover:bg-white shadow-sm hover:-translate-y-0.5 hover:shadow-md',
  ghostInverse: 'text-canvas hover:bg-canvas/10',
  danger: 'bg-danger text-white hover:bg-danger/90',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-6 text-sm',
  lg: 'h-13 px-8 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, disabled, className, children, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide',
        'transition-all duration-300 ease-[var(--ease-out-soft)] disabled:pointer-events-none disabled:opacity-50',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
});
