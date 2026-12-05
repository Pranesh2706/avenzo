import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema, type ChangePasswordInput } from '@avenzo/shared';
import { useChangePasswordMutation } from '@/features/auth/authApi';
import { PasswordField } from '@/components/form/Field';
import { WatchedPasswordStrength } from '@/components/form/PasswordStrength';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { Section } from './AccountLayout';

export function SecurityPage() {
  const toast = useToast();
  const [change, { isLoading, error }] = useChangePasswordMutation();
  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    const res = await change(values);
    if ('data' in res) {
      reset();
      toast('Password changed. Other devices have been signed out.');
    } else applyFieldErrors(res.error, setError);
  });

  const fieldErrorsShown = !!errors.currentPassword || !!errors.newPassword;

  return (
    <Section title="Password" description="Changing it signs you out on every other device.">
      <form onSubmit={onSubmit} noValidate className="max-w-md space-y-6">
        <FormAlert message={error && !fieldErrorsShown ? errorMessage(error) : null} />
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <div>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <WatchedPasswordStrength control={control} name="newPassword" />
        </div>
        <Button type="submit" loading={isLoading}>
          Update password
        </Button>
      </form>
    </Section>
  );
}
