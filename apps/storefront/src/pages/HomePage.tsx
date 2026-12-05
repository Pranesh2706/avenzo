import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight, BadgeCheck, RotateCcw, ShieldCheck, Truck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Marquee } from '@/components/motion/Marquee';
import { Reveal } from '@/components/motion/Reveal';
import { ApiStatus } from '@/components/layout/ApiStatus';
import { cn } from '@/lib/cn';

/** The four launch departments. Art lives in /public/categories. */
const CATEGORIES = [
  {
    slug: 'dresses',
    name: 'Dresses',
    blurb: 'Everyday, ethnic and party',
    from: '₹1,299',
    className: 'md:col-span-2 md:row-span-2',
  },
  {
    slug: 'footwear',
    name: 'Footwear',
    blurb: 'Sneakers, heels, flats and formal',
    from: '₹899',
    className: '',
  },
  {
    slug: 'electronics',
    name: 'Electronics',
    blurb: 'Phones, audio, laptops, wearables',
    from: '₹1,499',
    className: '',
  },
  {
    slug: 'jewellery',
    name: 'Jewellery',
    blurb: 'Earrings, necklaces, rings and bangles',
    from: '₹499',
    className: 'md:col-span-2',
  },
] as const;

const PROMISES = [
  { icon: Truck, title: 'Free delivery', text: 'On orders above ₹1,999' },
  { icon: RotateCcw, title: '7-day returns', text: 'No questions asked' },
  { icon: ShieldCheck, title: 'Secure payments', text: 'UPI, cards and COD' },
  { icon: BadgeCheck, title: 'Genuine brands', text: 'Checked before listing' },
];

const ease = [0.22, 1, 0.36, 1] as const;

export function HomePage() {
  const reduce = useReducedMotion();
  const lift = (delay: number) => ({
    initial: { opacity: 0, y: reduce ? 0 : 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease },
  });
  const float = (delay: number, distance = 10) =>
    reduce
      ? {}
      : {
          animate: { y: [0, -distance, 0] },
          transition: { duration: 6, delay, repeat: Infinity, ease: 'easeInOut' as const },
        };

  return (
    <>
      {/* Hero: slow zoom background, staggered headline, floating category collage */}
      <section className="relative mx-3 flex min-h-[86dvh] max-h-[860px] items-end overflow-hidden rounded-[2rem] md:mx-6">
        <div
          aria-hidden
          className="absolute inset-0 animate-slow-zoom bg-[radial-gradient(ellipse_at_20%_20%,var(--color-brand-500)_0%,transparent_55%),radial-gradient(ellipse_at_85%_75%,var(--color-accent-500)_0%,transparent_45%),linear-gradient(160deg,var(--color-brand-950),var(--color-brand-900))]"
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.06] [background-image:repeating-linear-gradient(45deg,#fff_0_1px,transparent_1px_14px)]"
        />

        {/* Collage: three cards drifting gently, desktop only */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] lg:block"
        >
          {[
            { src: 'dresses', cls: 'right-[34%] top-[14%] w-56 -rotate-6', d: 0 },
            { src: 'electronics', cls: 'right-[8%] top-[24%] w-48 rotate-6', d: 1.2 },
            { src: 'jewellery', cls: 'right-[26%] top-[50%] w-44 rotate-3', d: 2.4 },
          ].map((c, i) => (
            <motion.div
              key={c.src}
              initial={{ opacity: 0, y: reduce ? 0 : 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.1, delay: 0.5 + i * 0.15, ease }}
              className={cn('absolute', c.cls)}
            >
              <motion.img
                {...float(c.d)}
                src={`/categories/${c.src}.svg`}
                alt=""
                className="aspect-[4/5] w-full rounded-3xl object-cover shadow-2xl shadow-black/40 ring-1 ring-white/20"
              />
            </motion.div>
          ))}
        </div>

        <div className="relative mx-auto w-full max-w-7xl px-5 pb-16 pt-32 text-canvas md:px-8 md:pb-28">
          <motion.p
            {...lift(0.1)}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-canvas/80 ring-1 ring-white/15 backdrop-blur"
          >
            <span className="size-1.5 rounded-full bg-accent-400" /> New season · 2026
          </motion.p>
          <motion.h1
            {...lift(0.25)}
            className="mt-6 max-w-3xl font-display text-5xl font-light leading-[1.02] md:text-7xl lg:max-w-2xl lg:text-[5.5rem]"
          >
            Everything you love, <em className="text-accent-400">beautifully</em> delivered.
          </motion.h1>
          <motion.p {...lift(0.4)} className="mt-6 max-w-md text-canvas/75 md:text-lg">
            Dresses, footwear, electronics and jewellery, picked with care and delivered across
            India.
          </motion.p>
          <motion.div {...lift(0.55)} className="mt-10 flex flex-wrap gap-3">
            <Link to="/c/dresses">
              <Button size="lg" variant="inverse">
                Start shopping <ArrowRight className="size-4" />
              </Button>
            </Link>
            <a href="#categories">
              <Button size="lg" variant="ghostInverse">
                Browse categories
              </Button>
            </a>
          </motion.div>
        </div>
      </section>

      <Marquee
        items={[
          'Free delivery above ₹1,999',
          '7-day easy returns',
          'Cash on delivery available',
          'New drops every week',
          'Secure payments by Razorpay',
        ]}
      />

      {/* Bento category grid */}
      <section id="categories" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-24 md:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-muted">
              Shop by category
            </p>
            <h2 className="mt-3 font-display text-4xl md:text-5xl">
              Four worlds, <em className="text-brand-600">one</em> cart
            </h2>
          </div>
          <p className="max-w-sm text-muted">
            From a party dress to the headphones you will wear on the way there. Mix and match,
            check out once.
          </p>
        </Reveal>

        <div className="mt-12 grid auto-rows-[15rem] grid-cols-2 gap-4 md:auto-rows-[17rem] md:grid-cols-4 md:gap-5">
          {CATEGORIES.map((c, i) => (
            <Reveal
              key={c.slug}
              delay={i * 0.08}
              className={cn(
                'col-span-1',
                c.className,
                i === 0 && 'col-span-2 row-span-2',
                i === 3 && 'col-span-2',
              )}
            >
              <Link
                to={`/c/${c.slug}`}
                className="group relative block size-full overflow-hidden rounded-[1.75rem] bg-brand-100 ring-1 ring-line"
              >
                <img
                  src={`/categories/${c.slug}.svg`}
                  alt=""
                  className={cn(
                    'absolute inset-0 size-full object-cover transition-transform duration-[1.2s] ease-[var(--ease-out-soft)] group-hover:scale-[1.06]',
                    c.slug === 'jewellery' && 'object-[50%_40%]',
                  )}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent transition-opacity duration-500 group-hover:from-black/70" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white md:p-6">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/70">
                      From {c.from}
                    </p>
                    <h3
                      className={cn(
                        'mt-1 font-display leading-none',
                        i === 0 ? 'text-4xl md:text-5xl' : 'text-2xl md:text-3xl',
                      )}
                    >
                      {c.name}
                    </h3>
                    <p className="mt-2 hidden text-sm text-white/80 sm:block">{c.blurb}</p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/95 text-ink shadow-lg transition-all duration-500 ease-[var(--ease-out-soft)] group-hover:rotate-45 group-hover:bg-accent-400">
                    <ArrowUpRight className="size-5" />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Promises */}
      <section className="mx-auto max-w-7xl px-5 md:px-8">
        <Reveal className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-line ring-1 ring-line md:grid-cols-4">
          {PROMISES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-4 bg-surface p-5 md:p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
                <Icon className="size-5" strokeWidth={1.6} />
              </span>
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-muted">{text}</p>
              </div>
            </div>
          ))}
        </Reveal>
      </section>

      {/* Product rail placeholder: real products arrive in Phase 3 */}
      <section className="mx-auto max-w-7xl px-5 pt-24 md:px-8">
        <Reveal>
          <h2 className="font-display text-3xl md:text-4xl">New arrivals</h2>
          <p className="mt-2 text-muted">Product cards connect to the catalog in Phase 3.</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i}>
              <Skeleton className="aspect-[4/5] rounded-2xl" />
              <Skeleton className="mt-4 h-4 w-3/4" />
              <Skeleton className="mt-2 h-4 w-1/3" />
            </div>
          ))}
        </div>
        <ApiStatus />
      </section>
    </>
  );
}
