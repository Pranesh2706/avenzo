import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/cn';

const control = (invalid: boolean) =>
  cn(
    'h-10 w-full rounded-lg border bg-panel px-3 text-sm text-ink placeholder:text-muted/70 shadow-sm shadow-ink/[0.02]',
    'outline-none transition-[border-color,box-shadow] duration-150 focus:ring-4',
    'disabled:bg-canvas disabled:text-muted',
    invalid
      ? 'border-danger focus:border-danger focus:ring-danger/10'
      : 'border-line hover:border-ink/20 focus:border-brand-500 focus:ring-brand-500/15',
  );

function Shell({
  id,
  label,
  error,
  hint,
  trailing,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-ink">
          {label}
        </label>
        {trailing}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, error, hint, trailing, id, className, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint} trailing={trailing}>
      <input
        ref={ref}
        id={fid}
        aria-invalid={!!error || undefined}
        aria-describedby={error ? `${fid}-error` : undefined}
        className={cn(control(!!error), className)}
        {...rest}
      />
    </Shell>
  );
});

export const PasswordField = forwardRef<HTMLInputElement, Omit<TextFieldProps, 'type'>>(
  function PasswordField({ label, error, hint, trailing, id, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    const [show, setShow] = useState(false);
    return (
      <Shell id={fid} label={label} error={error} hint={hint} trailing={trailing}>
        <div className="relative">
          <input
            ref={ref}
            id={fid}
            type={show ? 'text' : 'password'}
            aria-invalid={!!error || undefined}
            className={cn(control(!!error), 'pr-10')}
            {...rest}
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted hover:text-ink"
            aria-label={show ? 'Hide password' : 'Show password'}
            aria-pressed={show}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Shell>
    );
  },
);

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(function SelectField(
  { label, error, hint, id, children, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint}>
      <select
        ref={ref}
        id={fid}
        aria-invalid={!!error || undefined}
        className={cn(
          control(!!error),
          'appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%236b7280%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27m6%209%206%206%206-6%27/%3E%3C/svg%3E")] bg-[length:16px] bg-[right_10px_center] bg-no-repeat pr-9',
        )}
        {...rest}
      >
        {children}
      </select>
    </Shell>
  );
});

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  trailing?: ReactNode;
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  function TextAreaField({ label, error, hint, trailing, id, className, ...rest }, ref) {
    const auto = useId();
    const fid = id ?? auto;
    return (
      <Shell id={fid} label={label} error={error} hint={hint} trailing={trailing}>
        <textarea
          ref={ref}
          id={fid}
          aria-invalid={!!error || undefined}
          className={cn(
            control(!!error),
            'h-auto min-h-24 resize-y py-2.5 leading-relaxed',
            className,
          )}
          {...rest}
        />
      </Shell>
    );
  },
);

/** Rupee amount input. Keeps the value as text; convert to paise when saving. */
export const MoneyField = forwardRef<HTMLInputElement, TextFieldProps>(function MoneyField(
  { label, error, hint, trailing, id, className, ...rest },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <Shell id={fid} label={label} error={error} hint={hint} trailing={trailing}>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-sm text-muted">
          ₹
        </span>
        <input
          ref={ref}
          id={fid}
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={!!error || undefined}
          className={cn(control(!!error), 'pl-7 tabular-nums', className)}
          {...rest}
        />
      </div>
    </Shell>
  );
});
