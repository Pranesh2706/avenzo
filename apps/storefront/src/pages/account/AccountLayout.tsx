import { NavLink, Outlet } from 'react-router';
import { LogOut, MapPin, Package, ShieldCheck, UserRound } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth, initials } from '@/features/auth/useAuth';
import { useLogoutMutation } from '@/features/auth/authApi';
import { cn } from '@/lib/cn';

const NAV = [
  { to: '/account', label: 'Profile', icon: UserRound, end: true },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/security', label: 'Security', icon: ShieldCheck },
];

export function AccountLayout() {
  const { user } = useAuth();
  const [logout, { isLoading }] = useLogoutMutation();
  if (!user) return null;
  const since = new Date(user.createdAt).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const firstName = user.name.split(' ')[0];

  return (
    <div className="mx-auto max-w-6xl px-5 pb-8 pt-10 md:px-8 md:pt-16">
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-center gap-5"
      >
        <span className="grid size-16 place-items-center rounded-full bg-brand-600 font-display text-2xl text-canvas shadow-lg shadow-brand-600/20">
          {initials(user.name)}
        </span>
        <div>
          <h1 className="font-display text-4xl font-light tracking-tight md:text-5xl">
            Hello, <em className="text-brand-600">{firstName}</em>
          </h1>
          <p className="mt-1 text-sm text-muted">Member since {since}</p>
        </div>
      </motion.header>

      <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-[240px_1fr] md:gap-12">
        <nav aria-label="Account" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex gap-2 md:flex-col md:gap-1">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'relative flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition-colors md:rounded-xl',
                      isActive ? 'text-canvas' : 'text-ink/70 hover:bg-ink/[0.04] hover:text-ink',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="account-nav"
                          className="absolute inset-0 rounded-full bg-ink md:rounded-xl"
                          transition={{ type: 'spring', damping: 30, stiffness: 380 }}
                        />
                      )}
                      <Icon className="relative size-[18px]" strokeWidth={1.5} />
                      <span className="relative">{label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
            <li>
              <span
                className="flex cursor-not-allowed items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-ink/35 md:rounded-xl"
                title="Arrives with checkout"
              >
                <Package className="size-[18px]" strokeWidth={1.5} /> Orders
                <span className="rounded-full bg-ink/[0.05] px-2 py-0.5 text-[10px] uppercase tracking-wider">
                  Soon
                </span>
              </span>
            </li>
            <li className="md:mt-4 md:border-t md:border-line md:pt-4">
              <button
                onClick={() => logout()}
                disabled={isLoading}
                className="flex w-full items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm text-ink/70 transition-colors hover:bg-danger/5 hover:text-danger md:rounded-xl"
              >
                <LogOut className="size-[18px]" strokeWidth={1.5} /> Sign out
              </button>
            </li>
          </ul>
        </nav>
        <Outlet />
      </div>
    </div>
  );
}

/** Card that groups one settings section. */
export function Section({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-3xl border border-line bg-surface p-6 sm:p-8"
    >
      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  );
}
