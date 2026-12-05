import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { LogOut, MapPin, ShieldCheck, User, UserRound } from 'lucide-react';
import { initials, useAuth } from '@/features/auth/useAuth';
import { useLogoutMutation } from '@/features/auth/authApi';

/** Account icon for guests; avatar with a small menu once signed in. */
export function UserMenu({ className }: { className: string }) {
  const { user, status } = useAuth();
  const [open, setOpen] = useState(false);
  const [logout] = useLogoutMutation();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (status !== 'authenticated' || !user) {
    return (
      <Link to="/login" className={className} aria-label="Sign in">
        <User className="size-5" strokeWidth={1.5} />
      </Link>
    );
  }

  const item =
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink/80 transition-colors hover:bg-ink/[0.04] hover:text-ink';
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="ml-1 grid size-9 place-items-center rounded-full bg-brand-600 text-xs font-semibold text-canvas ring-offset-2 ring-offset-canvas transition hover:ring-2 hover:ring-brand-600/30"
      >
        {initials(user.name)}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 w-64 origin-top-right rounded-2xl border border-line bg-surface p-2 shadow-xl shadow-ink/10"
          >
            <div className="px-3 pb-3 pt-2">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <div className="border-t border-line pt-2" onClick={() => setOpen(false)}>
              <Link role="menuitem" to="/account" className={item}>
                <UserRound className="size-4" strokeWidth={1.5} /> Profile
              </Link>
              <Link role="menuitem" to="/account/addresses" className={item}>
                <MapPin className="size-4" strokeWidth={1.5} /> Addresses
              </Link>
              <Link role="menuitem" to="/account/security" className={item}>
                <ShieldCheck className="size-4" strokeWidth={1.5} /> Security
              </Link>
              <button
                role="menuitem"
                onClick={() => logout()}
                className={`${item} w-full hover:text-danger`}
              >
                <LogOut className="size-4" strokeWidth={1.5} /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
