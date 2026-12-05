import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { addressSchema, INDIAN_STATES, type Address, type AddressInput } from '@avenzo/shared';
import { SelectField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { Button } from '@/components/ui/Button';
import { useCreateAddressMutation, useUpdateAddressMutation } from '@/features/account/addressApi';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { useAuth } from '@/features/auth/useAuth';

interface Props {
  address?: Address;
  onDone: (message: string) => void;
  onCancel: () => void;
}

export function AddressForm({ address, onDone, onCancel }: Props) {
  const [create, createState] = useCreateAddressMutation();
  const [update, updateState] = useUpdateAddressMutation();
  const { isLoading, error } = address ? updateState : createState;
  const { user } = useAuth();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<AddressInput>({
    resolver: zodResolver(addressSchema),
    defaultValues: address
      ? { ...address, line2: address.line2 ?? '', landmark: address.landmark ?? '' }
      : // Start a new address with the customer's own name and number; most people ship to themselves.
        { fullName: user?.name ?? '', phone: user?.phone ?? '', state: '', isDefault: false },
  });

  const onSubmit = handleSubmit(async (values) => {
    const res = address ? await update({ id: address.id, ...values }) : await create(values);
    if ('data' in res) onDone(address ? 'Address updated' : 'Address added');
    else applyFieldErrors(res.error, setError);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <FormAlert message={error ? errorMessage(error) : null} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Full name"
          autoComplete="name"
          error={errors.fullName?.message}
          {...register('fullName')}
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
        label="House, building, street"
        autoComplete="address-line1"
        error={errors.line1?.message}
        {...register('line1')}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Area or locality (optional)"
          autoComplete="address-line2"
          error={errors.line2?.message}
          {...register('line2')}
        />
        <TextField
          label="Landmark (optional)"
          error={errors.landmark?.message}
          {...register('landmark')}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        <TextField
          label="PIN code"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          error={errors.pincode?.message}
          {...register('pincode')}
        />
        <TextField
          label="City"
          autoComplete="address-level2"
          error={errors.city?.message}
          {...register('city')}
        />
        <SelectField
          label="State"
          options={INDIAN_STATES}
          placeholder="Select"
          autoComplete="address-level1"
          error={errors.state?.message}
          {...register('state')}
        />
      </div>
      {!address?.isDefault && (
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3.5 text-sm transition-colors hover:border-ink/25">
          <input type="checkbox" className="size-4 accent-brand-600" {...register('isDefault')} />
          Use as my default delivery address
        </label>
      )}
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={isLoading}>
          {address ? 'Save address' : 'Add address'}
        </Button>
      </div>
    </form>
  );
}
