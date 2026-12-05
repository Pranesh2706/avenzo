import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clock, Mail, ShieldCheck } from 'lucide-react';
import { changePasswordSchema, type ChangePasswordInput } from '@avenzo/shared';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { PasswordField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/features/auth/useAuth';
import { useChangePasswordMutation, useUpdateMeMutation } from '@/features/auth/authApi';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/time';

const nameSchema = z.object({ name: z.string().trim().min(2, 'Enter your name').max(80) });
type NameValues = z.infer<typeof nameSchema>;

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-6 rounded-xl border border-line bg-panel p-5 shadow-sm shadow-ink/[0.02] md:grid-cols-[220px_1fr] md:p-6">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

export function ProfilePage() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Your profile"
        description="How you appear to your team, and how you sign in."
      />

      <div className="relative overflow-hidden rounded-xl border border-line bg-panel p-5 shadow-sm shadow-ink/[0.02] md:p-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[radial-gradient(circle_at_80%_20%,var(--color-brand-100),transparent_60%)] opacity-70"
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <span className="rounded-full ring-4 ring-brand-50">
            <Avatar name={user.name} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold tracking-tight">{user.name}</p>
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Mail className="size-3.5" aria-hidden />
              {user.email}
            </p>
          </div>
          <dl className="flex gap-6 text-sm">
            <div>
              <dt className="text-xs text-muted">Role</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium">
                <ShieldCheck className="size-4 text-brand-600" aria-hidden />
                {user.role.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Last sign-in</dt>
              <dd className="mt-0.5 flex items-center gap-1.5 font-medium">
                <Clock className="size-4 text-muted" aria-hidden />
                {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : 'First time'}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <NameForm name={user.name} email={user.email} />
      <PasswordForm />
    </div>
  );
}

function NameForm({ name, email }: { name: string; email: string }) {
  const toast = useToast();
  const [update, { isLoading, error }] = useUpdateMeMutation();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm<NameValues>({ resolver: zodResolver(nameSchema), defaultValues: { name } });

  const onSubmit = handleSubmit(async (values) => {
    const res = await update(values);
    if (res.data) {
      reset({ name: res.data.name });
      toast('Profile saved');
    } else if (res.error) {
      applyFieldErrors(res.error, setError);
    }
  });

  return (
    <Card title="Details" description="Your name is shown in the activity log and to teammates.">
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormAlert message={error && !errors.name ? errorMessage(error) : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Full name"
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />
          <TextField
            label="Email"
            value={email}
            disabled
            readOnly
            hint="Ask the store owner to change your email."
          />
        </div>
        <div className="flex justify-end gap-2">
          {isDirty && (
            <Button variant="ghost" onClick={() => reset({ name })}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={isLoading} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [change, { isLoading, error }] = useChangePasswordMutation();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    const res = await change(values);
    if (res.data) {
      reset();
      toast('Password changed. Other devices have been signed out.');
    } else if (res.error) {
      applyFieldErrors(res.error, setError);
    }
  });

  const showAlert = error && !errors.currentPassword && !errors.newPassword;

  return (
    <Card
      title="Password"
      description="Changing it signs you out on every other device. Use at least 8 characters with a letter and a number."
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <FormAlert message={showAlert ? errorMessage(error) : null} />
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            label="Current password"
            autoComplete="current-password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <PasswordField
            label="New password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={isLoading}>
            Update password
          </Button>
        </div>
      </form>
    </Card>
  );
}
