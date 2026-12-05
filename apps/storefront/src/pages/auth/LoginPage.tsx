import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { loginSchema, type LoginInput } from '@avenzo/shared';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { useLoginMutation } from '@/features/auth/authApi';
import { safeNext } from '@/features/auth/useAuth';
import { PasswordField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/errors';

export function LoginPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [login, { isLoading, error }] = useLoginMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (values) => {
    const res = await login(values);
    if ('data' in res) navigate(safeNext(params.get('next')), { replace: true });
  });

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title={
        <>
          Sign in to <em className="text-brand-600">Avenzo</em>
        </>
      }
      subtitle="Track orders, save addresses and check out faster."
      footer={
        <>
          New to Avenzo?{' '}
          <Link
            to={`/register${params.toString() ? `?${params}` : ''}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormAlert message={error ? errorMessage(error) : null} />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          error={errors.password?.message}
          trailing={
            <Link
              to="/forgot-password"
              className="text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Forgot password?
            </Link>
          }
          {...register('password')}
        />
        <Button type="submit" size="lg" loading={isLoading} className="w-full">
          Sign in <ArrowRight className="size-4" />
        </Button>
      </form>
    </AuthLayout>
  );
}
