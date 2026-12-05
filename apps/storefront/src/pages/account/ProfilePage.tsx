import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BadgeCheck } from 'lucide-react';
import { indianPhone } from '@avenzo/shared';
import { useAuth } from '@/features/auth/useAuth';
import { useUpdateProfileMutation } from '@/features/auth/authApi';
import { TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { Section } from './AccountLayout';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  phone: z.union([indianPhone, z.literal('')]),
});
type Values = z.infer<typeof schema>;

export function ProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [save, { isLoading, error }] = useUpdateProfileMutation();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { name: user?.name ?? '', phone: user?.phone ?? '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    const res = await save(values);
    if (res.data) {
      reset({ name: res.data.name, phone: res.data.phone ?? '' });
      toast('Profile saved');
    } else applyFieldErrors(res.error, setError);
  });

  return (
    <Section title="Personal details" description="Used for your orders and delivery updates.">
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <FormAlert message={error ? errorMessage(error) : null} />
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            label="Full name"
            autoComplete="name"
            error={errors.name?.message}
            {...register('name')}
          />
          <TextField
            label="Mobile number"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="98765 43210"
            error={errors.phone?.message}
            {...register('phone')}
          />
        </div>
        <TextField
          label="Email"
          value={user?.email ?? ''}
          disabled
          readOnly
          hint={
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="size-3.5" /> Your sign-in email. Contact support to change it.
            </span>
          }
        />
        <div className="flex items-center justify-end gap-3 border-t border-line pt-6">
          <Button
            type="button"
            variant="ghost"
            disabled={!isDirty || isLoading}
            onClick={() => reset()}
          >
            Discard
          </Button>
          <Button type="submit" loading={isLoading} disabled={!isDirty}>
            Save changes
          </Button>
        </div>
      </form>
    </Section>
  );
}
