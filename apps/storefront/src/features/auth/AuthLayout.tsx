import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';

interface AuthLayoutProps {
  eyebrow: string;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

const ease = [0.22, 1, 0.36, 1] as const;

/** Split screen: an editorial brand panel beside a calm, focused form. */
export function AuthLayout({ eyebrow, title, subtitle, children, footer }: AuthLayoutProps) {
  const reduce = useReducedMotion();
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel reduce={!!reduce} />
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-16">
        <Link to="/" className="font-display text-2xl font-medium tracking-tight lg:hidden">
          Avenzo
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">
          <motion.div
            className="w-full max-w-[420px]"
            initial={{ opacity: 0, y: reduce ? 0 : 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease }}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand-600">
              {eyebrow}
            </p>
            <h1 className="mt-4 font-display text-[40px] font-light leading-[1.05] tracking-tight sm:text-5xl">
              {title}
            </h1>
            {subtitle && <p className="mt-4 text-[15px] leading-relaxed text-muted">{subtitle}</p>}
            <div className="mt-10">{children}</div>
            {footer && (
              <div className="mt-10 border-t border-line pt-6 text-center text-sm text-muted">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}

function BrandPanel({ reduce }: { reduce: boolean }) {
  const float = (delay: number, distance: number) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -distance, 0] },
          transition: { duration: 9, delay, repeat: Infinity, ease: 'easeInOut' as const },
        };

  return (
    <aside className="relative m-3 hidden overflow-hidden rounded-[2rem] bg-brand-900 text-canvas lg:flex lg:flex-col">
      <div
        aria-hidden
        className="absolute inset-0 animate-slow-zoom bg-[radial-gradient(ellipse_at_15%_10%,var(--color-brand-500)_0%,transparent_55%),radial-gradient(ellipse_at_90%_85%,var(--color-accent-500)_0%,transparent_45%),linear-gradient(170deg,var(--color-brand-900),var(--color-brand-950)_60%,var(--color-ink))]"
      />
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.06] [background-image:repeating-linear-gradient(45deg,#fff_0_1px,transparent_1px_14px)]"
      />

      {/* Arched windows, the storefront's signature shape */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-[16%] flex items-start justify-center gap-5"
      >
        {[
          { h: 230, art: 'dresses', d: 0 },
          { h: 290, art: 'electronics', d: 1.2 },
          { h: 230, art: 'jewellery', d: 2.4 },
        ].map((a, i) => (
          <motion.div
            key={a.art}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.2 + i * 0.15, ease }}
          >
            <motion.div
              {...float(a.d, 14)}
              className="w-32 overflow-hidden rounded-t-full shadow-2xl shadow-black/30 ring-1 ring-canvas/20 xl:w-40"
              style={{ height: a.h }}
            >
              <img
                src={`/categories/${a.art}.svg`}
                alt=""
                className="size-full object-cover opacity-90"
              />
            </motion.div>
          </motion.div>
        ))}
      </div>

      <div className="relative flex flex-1 flex-col justify-between p-12 xl:p-14">
        <Link to="/" className="font-display text-3xl font-medium tracking-tight">
          Avenzo
        </Link>
        <motion.blockquote
          initial={{ opacity: 0, y: reduce ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.3, ease }}
          className="max-w-md"
        >
          <p className="font-display text-3xl font-light leading-snug xl:text-4xl">
            “The dress, the shoes, the sound and the <em className="text-accent-400">sparkle</em>.
            One cart.”
          </p>
          <footer className="mt-6 flex items-center gap-4 text-xs uppercase tracking-[0.25em] text-canvas/60">
            <span className="h-px w-10 bg-canvas/40" /> The Avenzo promise
          </footer>
        </motion.blockquote>
      </div>
    </aside>
  );
}
