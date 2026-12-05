import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '@/lib/cn';

/** Product image with a graceful placeholder while loading or when missing. */
export function ProductThumb({
  src,
  alt,
  className,
}: {
  src: string | null;
  alt: string;
  className?: string;
}) {
  const [state, setState] = useState<'loading' | 'ok' | 'error'>(src ? 'loading' : 'error');
  return (
    <span
      className={cn(
        'relative block shrink-0 overflow-hidden rounded-lg bg-canvas ring-1 ring-line',
        className,
      )}
    >
      {src && state !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ok')}
          onError={() => setState('error')}
          className={cn(
            'size-full object-cover transition-opacity duration-300',
            state === 'ok' ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}
      {state === 'loading' && <span className="absolute inset-0 animate-pulse bg-ink/[0.06]" />}
      {state === 'error' && (
        <span className="absolute inset-0 grid place-items-center text-muted/60">
          <ImageOff className="size-4" />
        </span>
      )}
    </span>
  );
}
