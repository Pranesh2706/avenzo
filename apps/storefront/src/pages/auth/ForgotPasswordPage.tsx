import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, MailCheck } from 'lucide-react';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@avenzo/shared';
import { AuthLayout } from '@/features/auth/AuthLayout';
import { useForgotPasswordMutation } from '@/features/auth/authApi';
import { TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/errors';

export function ForgotPasswordPage() {
  const [send, { isLoading, isSuccess, error, originalArgs }] = useForgotPasswordMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  return (
    <AuthLayout
      eyebrow="Account help"
      title={isSuccess ? 'Check your inbox' : 'Forgot your password?'}
      subtitle={
        isSuccess
          ? undefined
          : "Enter the email you signed up with and we'll send you a link to choose a new one."
      }
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-2 font-medium text-ink underline-offset-4 hover:underline"
        >
          <ArrowLeft className="size-4" /> Back to sign in
        </Link>
      }
    >
      <AnimatePresence mode="wait">
        {isSuccess ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl border border-line bg-surface p-8 text-center"
          >
            <motion.span
              initial={{ scale: 0.6, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', damping: 12, stiffness: 200 }}
              className="mx-auto grid size-16 place-items-center rounded-full bg-brand-50 text-brand-600"
            >
              <MailCheck className="size-7" strokeWidth={1.5} />
            </motion.span>
            <p className="mt-6 text-[15px] leading-relaxed text-muted">
              If an account exists for{' '}
              <span className="font-medium text-ink">{originalArgs?.email}</span>, a reset link is
              on its way. It expires in 30 minutes.
            </p>
            {import.meta.env.DEV && (
              <p className="mt-4 rounded-xl bg-ink/[0.04] px-4 py-3 text-xs text-muted">
                Development: the email is printed in the API terminal. Look for “EMAIL”.
              </p>
            )}
          </motion.div>
        ) : (
          <motion.form
            key="form"
            exit={{ opacity: 0 }}
            onSubmit={handleSubmit((v) => send(v))}
            noValidate
            className="space-y-5"
          >
            <FormAlert message={error ? errorMessage(error) : null} />
            <TextField
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Button type="submit" size="lg" loading={isLoading} className="w-full">
              Send reset link
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}
