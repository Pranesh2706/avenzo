import { Fragment } from 'react';

/** Endless sideways strip of short messages. Pauses on hover; still for reduced motion. */
export function Marquee({ items }: { items: string[] }) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <Fragment key={item}>
          <span className="px-6 font-display text-sm italic">{item}</span>
          <span className="text-accent-400" aria-hidden>
            ✦
          </span>
        </Fragment>
      ))}
    </div>
  );
  return (
    <div className="group overflow-hidden border-y border-brand-700 bg-brand-600 py-3 text-canvas">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
