import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearchParams } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, KeyRound, ShieldCheck } from 'lucide-react';
import { resetPasswordSchema, type ResetPasswordInput } from '@avenzo/shared';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { useResetPasswordMutation } from '@/features/auth/authApi';
import { PasswordField } from '@/components/form/Field';
import { WatchedPasswordStrength } from '@/components/form/PasswordStrength';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { errorMessage } from '@/lib/errors';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [reset, { isLoading, isSuccess, error }] = useResetPasswordMutation();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: '' },
  });

  if (!token) {
    return (
      <AuthLayout eyebrow="Account help" title="Link not valid">
        <EmptyState
          icon={KeyRound}
          title="This link is incomplete"
          description="Open the link from your email again, or request a new one."
          action={
            <Link
              to="/forgot-password"
              className="font-medium text-brand-600 underline-offset-4 hover:underline"
            >
              Request a new link
            </Link>
          }
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="Account help"
      title={isSuccess ? 'Password updated' : 'Choose a new password'}
      subtitle={
        isSuccess ? undefined : 'For your security, this signs you out on every other device.'
      }
    >
      {isSuccess ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 text-center"
        >
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600">
            <ShieldCheck className="size-7" strokeWidth={1.5} />
          </span>
          <p className="text-muted">You can now sign in with your new password.</p>
          <Link
            to="/login"
            className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-8 font-medium text-canvas transition-colors hover:bg-brand-700"
          >
            Sign in <ArrowRight className="size-4" />
          </Link>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit((v) => reset(v))} noValidate className="space-y-5">
          <FormAlert message={error ? errorMessage(error) : null} />
          <div>
            <PasswordField
              label="New password"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <WatchedPasswordStrength control={control} name="password" />
          </div>
          <Button type="submit" size="lg" loading={isLoading} className="w-full">
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
