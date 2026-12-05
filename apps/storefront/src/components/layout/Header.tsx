import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { UserMenu } from './UserMenu';

const NAV = [
  { to: '/c/dresses', label: 'Dresses' },
  { to: '/c/footwear', label: 'Footwear' },
  { to: '/c/electronics', label: 'Electronics' },
  { to: '/c/jewellery', label: 'Jewellery' },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const iconBtn = 'grid size-10 place-items-center rounded-full transition-colors hover:bg-ink/5';

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-500',
        scrolled
          ? 'bg-canvas/85 shadow-[0_1px_0_var(--color-line)] backdrop-blur-md'
          : 'bg-transparent',
      )}
    >
      <div className="mx-auto flex h-18 max-w-7xl items-center gap-6 px-5 md:px-8">
        <button
          className={cn(iconBtn, 'lg:hidden')}
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="size-5" strokeWidth={1.5} />
        </button>
        <Link to="/" className="font-display text-2xl font-medium tracking-tight">
          Avenzo
        </Link>
        <nav className="hidden flex-1 justify-center gap-8 lg:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="group relative py-2 text-sm text-ink/80 transition-colors hover:text-ink"
            >
              {item.label}
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-ink transition-transform duration-300 group-hover:scale-x-100" />
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <button className={iconBtn} aria-label="Search">
            <Search className="size-5" strokeWidth={1.5} />
          </button>
          <Link to="/wishlist" className={cn(iconBtn, 'hidden sm:grid')} aria-label="Wishlist">
            <Heart className="size-5" strokeWidth={1.5} />
          </Link>
          <Link to="/cart" className={cn(iconBtn, 'relative')} aria-label="Cart, 0 items">
            <ShoppingBag className="size-5" strokeWidth={1.5} />
          </Link>
          <UserMenu className={iconBtn} />
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-50 bg-ink/40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
          >
            <motion.nav
              aria-label="Mobile"
              className="flex h-full w-[82%] max-w-sm flex-col gap-1 bg-canvas p-6"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className={cn(iconBtn, 'mb-4 self-end')}
                onClick={() => setOpen(false)}
                aria-label="Close menu"
              >
                <X className="size-5" strokeWidth={1.5} />
              </button>
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="border-b border-line py-4 font-display text-2xl"
                >
                  {item.label}
                </Link>
              ))}
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
