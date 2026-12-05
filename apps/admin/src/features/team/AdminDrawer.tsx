import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles } from 'lucide-react';
import {
  createAdminSchema,
  type AdminListItem,
  type CreateAdminInput,
  type RoleSummary,
} from '@avenzo/shared';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import { PasswordField, SelectField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { useToast } from '@/components/ui/Toast';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { cn } from '@/lib/cn';
import { useCreateAdminMutation, useUpdateAdminMutation } from './teamApi';

const editSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name').max(80),
  roleId: z.uuid('Choose a role'),
  isActive: z.boolean(),
});
type EditValues = z.infer<typeof editSchema>;

/** Strong temporary password that meets the policy; the new admin changes it after signing in. */
function generatePassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(14));
  const body = [...bytes].map((b) => chars[b % chars.length]).join('');
  return `${body}7a`;
}

function RoleHint({ roles, roleId }: { roles: RoleSummary[]; roleId?: string }) {
  const role = roles.find((r) => r.id === roleId);
  if (!role) return null;
  return (
    <span>
      {role.description} · {role.permissions.length} permissions
    </span>
  );
}

interface Props {
  open: boolean;
  onClose: () => void;
  roles: RoleSummary[];
  admin?: AdminListItem;
  isSelf?: boolean;
}

export function AdminDrawer(props: Props) {
  return props.admin ? <EditAdmin {...props} admin={props.admin} /> : <CreateAdmin {...props} />;
}

function CreateAdmin({ open, onClose, roles }: Props) {
  const toast = useToast();
  const [create, { isLoading, error, reset: resetMutation }] = useCreateAdminMutation();
  const form = useForm<CreateAdminInput>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: { name: '', email: '', password: '', roleId: '' },
  });
  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    control,
    formState: { errors },
  } = form;
  const roleId = useWatch({ control, name: 'roleId' });

  useEffect(() => {
    if (open) {
      reset({ name: '', email: '', password: '', roleId: '' });
      resetMutation();
    }
  }, [open, reset, resetMutation]);

  const onSubmit = handleSubmit(async (values) => {
    const res = await create(values);
    if ('data' in res) {
      toast(`${values.name} can now sign in. Share the temporary password securely.`);
      onClose();
    } else applyFieldErrors(res.error, setError);
  });

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Add team member"
      description="They sign in at this admin panel with the email and temporary password."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit} loading={isLoading}>
            Add member
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormAlert message={error && !Object.keys(errors).length ? errorMessage(error) : null} />
        <TextField
          label="Full name"
          placeholder="Meera Iyer"
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Work email"
          type="email"
          placeholder="meera@avenzo.in"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Temporary password"
          autoComplete="new-password"
          error={errors.password?.message}
          hint="8+ characters with a letter and a number."
          trailing={
            <button
              type="button"
              onClick={() => setValue('password', generatePassword(), { shouldValidate: true })}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              <Sparkles className="size-3.5" /> Generate
            </button>
          }
          {...register('password')}
        />
        <SelectField
          label="Role"
          error={errors.roleId?.message}
          hint={<RoleHint roles={roles} roleId={roleId} />}
          {...register('roleId')}
        >
          <option value="">Choose a role</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </SelectField>
      </form>
    </Drawer>
  );
}

function EditAdmin({ open, onClose, roles, admin, isSelf }: Props & { admin: AdminListItem }) {
  const toast = useToast();
  const [update, { isLoading, error, reset: resetMutation }] = useUpdateAdminMutation();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
  });
  const roleId = useWatch({ control, name: 'roleId' });
  const isActive = useWatch({ control, name: 'isActive' });

  useEffect(() => {
    if (open) {
      reset({ name: admin.name, roleId: admin.role.id, isActive: admin.isActive });
      resetMutation();
    }
  }, [open, admin, reset, resetMutation]);

  const onSubmit = handleSubmit(async (values) => {
    const res = await update({ id: admin.id, ...values });
    if ('data' in res) {
      toast('Changes saved');
      onClose();
    } else applyFieldErrors(res.error, setError);
  });

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Edit team member"
      description={admin.email}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onSubmit} loading={isLoading} disabled={!isDirty}>
            Save changes
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <FormAlert message={error ? errorMessage(error) : null} />
        <TextField label="Full name" error={errors.name?.message} {...register('name')} />
        <SelectField
          label="Role"
          disabled={isSelf}
          error={errors.roleId?.message}
          hint={
            isSelf ? 'You cannot change your own role.' : <RoleHint roles={roles} roleId={roleId} />
          }
          {...register('roleId')}
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </SelectField>

        <div className="flex items-start justify-between gap-4 rounded-lg border border-line p-4">
          <div>
            <p className="text-sm font-medium">Account active</p>
            <p className="mt-0.5 text-xs text-muted">
              {isSelf
                ? 'You cannot deactivate yourself.'
                : 'Deactivating signs them out everywhere immediately.'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label="Account active"
            disabled={isSelf}
            onClick={() => setValue('isActive', !isActive, { shouldDirty: true })}
            className={cn(
              'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50',
              isActive ? 'bg-brand-600' : 'bg-ink/15',
            )}
          >
            <span
              className={cn(
                'absolute left-0 top-0.5 size-5 rounded-full bg-white shadow transition-transform',
                isActive ? 'translate-x-5.5' : 'translate-x-0.5',
              )}
            />
          </button>
        </div>
      </form>
    </Drawer>
  );
}
