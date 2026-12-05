import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearchParams } from 'react-router';
import { BarChart3, Lock, Package, ShieldCheck, Users } from 'lucide-react';
import { loginSchema, type LoginInput } from '@avenzo/shared';
import { useLoginMutation } from '@/features/auth/authApi';
import { PasswordField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/errors';

const HIGHLIGHTS = [
  {
    icon: BarChart3,
    title: 'Live business view',
    text: 'Revenue, orders and stock in one dashboard.',
  },
  {
    icon: Package,
    title: 'Orders to doorstep',
    text: 'Confirm, pack, ship and refund in a few clicks.',
  },
  {
    icon: Users,
    title: 'Roles for your team',
    text: 'Everyone sees exactly what their job needs.',
  },
];

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [login, { isLoading, error }] = useLoginMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    const res = await login(values);
    const next = params.get('next');
    if ('data' in res)
      navigate(next?.startsWith('/') && !next.startsWith('//') ? next : '/', { replace: true });
  });

  return (
    <div className="grid min-h-dvh bg-panel lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            A
          </span>
          <span className="text-sm font-semibold">Avenzo Admin</span>
        </div>
        <div className="flex flex-1 items-center justify-center py-12">
          <form onSubmit={onSubmit} noValidate className="w-full max-w-sm">
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1.5 text-sm text-muted">
              Sign in with your staff account to manage the store.
            </p>
            <div className="mt-8 space-y-4">
              <FormAlert message={error ? errorMessage(error) : null} />
              <TextField
                label="Work email"
                type="email"
                autoComplete="username"
                placeholder="you@avenzo.in"
                error={errors.email?.message}
                {...register('email')}
              />
              <PasswordField
                label="Password"
                autoComplete="current-password"
                error={errors.password?.message}
                {...register('password')}
              />
              <Button type="submit" loading={isLoading} className="h-10 w-full">
                Sign in
              </Button>
            </div>
            <p className="mt-8 flex items-center gap-2 text-xs text-muted">
              <Lock className="size-3.5" /> Forgot your password? Ask the store owner to reset it.
            </p>
          </form>
        </div>
        <p className="text-xs text-muted">
          Authorised staff only. Sign-ins and changes are recorded in the activity log.
        </p>
      </div>

      <aside className="relative m-3 hidden overflow-hidden rounded-2xl bg-brand-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,var(--color-brand-500)_0%,transparent_55%),radial-gradient(ellipse_at_0%_100%,color-mix(in_oklab,var(--color-accent-500)_35%,transparent)_0%,transparent_50%)]"
        />
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:40px_40px]"
        />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80">
            <ShieldCheck className="size-3.5" /> Secured with role-based access
          </span>
          <p className="mt-6 max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Run the whole store from one calm place.
          </p>
        </div>

        {/* A miniature of the dashboard to set expectations */}
        <div className="relative rounded-xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
          <div className="grid grid-cols-3 gap-3">
            {['Revenue', 'Orders', 'Customers'].map((k, i) => (
              <div key={k} className="rounded-lg bg-white/[0.06] p-3">
                <p className="text-[11px] text-white/50">{k}</p>
                <div
                  className="mt-2 h-2 rounded-full bg-white/20"
                  style={{ width: `${60 + i * 12}%` }}
                />
              </div>
            ))}
          </div>
          <svg viewBox="0 0 300 70" className="mt-4 h-20 w-full" aria-hidden>
            <defs>
              <linearGradient id="g" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#c09ddc" stopOpacity="0.5" />
                <stop offset="1" stopColor="#c09ddc" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 55 C30 50 45 40 70 42 S110 25 140 30 190 12 220 18 270 8 300 4 L300 70 L0 70Z"
              fill="url(#g)"
            />
            <path
              d="M0 55 C30 50 45 40 70 42 S110 25 140 30 190 12 220 18 270 8 300 4"
              fill="none"
              stroke="#dcc6ec"
              strokeWidth="2"
            />
          </svg>
        </div>

        <ul className="relative grid gap-5">
          {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex gap-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10">
                <Icon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-medium">{title}</p>
                <p className="text-sm text-white/60">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
