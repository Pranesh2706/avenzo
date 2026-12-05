import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { registerSchema, type RegisterInput } from '@avenzo/shared';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { useRegisterMutation } from '@/features/auth/authApi';
import { safeNext } from '@/features/auth/useAuth';
import { PasswordField, TextField } from '@/components/form/Field';
import { WatchedPasswordStrength } from '@/components/form/PasswordStrength';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { applyFieldErrors, errorMessage } from '@/lib/errors';

export function RegisterPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [signUp, { isLoading }] = useRegisterMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { password: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const res = await signUp(values);
    if ('data' in res) navigate(safeNext(params.get('next')), { replace: true });
    else if (!applyFieldErrors(res.error, setError)) setFormError(errorMessage(res.error));
  });

  return (
    <AuthLayout
      eyebrow="Join Avenzo"
      title={
        <>
          Create your <em className="text-brand-600">account</em>
        </>
      }
      subtitle="One account for orders, wishlists and faster checkout."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to={`/login${params.toString() ? `?${params}` : ''}`}
            className="font-medium text-ink underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormAlert message={formError} />
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Asha Rao"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <div>
          <PasswordField
            label="Password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register('password')}
          />
          <WatchedPasswordStrength control={control} name="password" />
        </div>
        <Button type="submit" size="lg" loading={isLoading} className="w-full">
          Create account <ArrowRight className="size-4" />
        </Button>
        <p className="text-center text-xs leading-relaxed text-muted">
          By creating an account you agree to our Terms and Privacy Policy.
        </p>
      </form>
    </AuthLayout>
  );
}
