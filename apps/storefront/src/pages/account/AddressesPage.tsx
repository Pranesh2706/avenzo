import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MapPin, MapPinPlus, Pencil, RotateCw, Star, Trash2 } from 'lucide-react';
import type { Address } from '@avenzo/shared';
import {
  useAddressesQuery,
  useDeleteAddressMutation,
  useUpdateAddressMutation,
} from '@/features/account/addressApi';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { errorMessage } from '@/lib/errors';
import { AddressForm } from './AddressForm';
import { Section } from './AccountLayout';

type Editing = { mode: 'new' } | { mode: 'edit'; address: Address } | null;

export function AddressesPage() {
  const { data, isLoading, isError, error, refetch, isFetching } = useAddressesQuery();
  const [editing, setEditing] = useState<Editing>(null);
  const toast = useToast();
  const close = () => setEditing(null);

  const addButton = (
    <Button variant="secondary" size="sm" onClick={() => setEditing({ mode: 'new' })}>
      <MapPinPlus className="size-4" /> Add address
    </Button>
  );

  return (
    <Section
      title="Saved addresses"
      description="Choose one at checkout. Your default is picked first."
      action={data && data.length > 0 ? addButton : undefined}
    >
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={RotateCw}
          title="Couldn't load your addresses"
          description={errorMessage(error)}
          action={
            <Button variant="secondary" loading={isFetching} onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      ) : data && data.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="No addresses yet"
          description="Add one now and checkout takes seconds later."
          action={
            <Button onClick={() => setEditing({ mode: 'new' })}>
              <MapPinPlus className="size-4" /> Add your first address
            </Button>
          }
        />
      ) : (
        <motion.ul layout className="grid gap-4 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {data?.map((a, i) => (
              <AddressCard
                key={a.id}
                address={a}
                index={i}
                onEdit={() => setEditing({ mode: 'edit', address: a })}
              />
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      <Modal
        open={editing !== null}
        onClose={close}
        title={editing?.mode === 'edit' ? 'Edit address' : 'New address'}
        description="We deliver across India."
      >
        {editing && (
          <AddressForm
            address={editing.mode === 'edit' ? editing.address : undefined}
            onCancel={close}
            onDone={(msg) => {
              close();
              toast(msg);
            }}
          />
        )}
      </Modal>
    </Section>
  );
}

function AddressCard({
  address: a,
  index,
  onEdit,
}: {
  address: Address;
  index: number;
  onEdit: () => void;
}) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [remove, { isLoading: removing }] = useDeleteAddressMutation();
  const [update, { isLoading: settingDefault }] = useUpdateAddressMutation();

  const onDelete = async () => {
    const res = await remove(a.id);
    toast(
      'error' in res ? errorMessage(res.error) : 'Address removed',
      'error' in res ? 'error' : 'success',
    );
  };
  const onMakeDefault = async () => {
    const res = await update({ id: a.id, isDefault: true });
    toast(
      'error' in res ? errorMessage(res.error) : 'Default address updated',
      'error' in res ? 'error' : 'success',
    );
  };

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { delay: index * 0.05 } }}
      exit={{ opacity: 0, scale: 0.96 }}
      className={`group relative flex flex-col rounded-2xl border p-5 transition-colors ${a.isDefault ? 'border-brand-600/40 bg-brand-50/50' : 'border-line hover:border-ink/20'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{a.fullName}</p>
        {a.isDefault && <Badge tone="new">Default</Badge>}
      </div>
      <address className="mt-2 flex-1 text-sm not-italic leading-relaxed text-muted">
        {a.line1}
        {a.line2 && <>, {a.line2}</>}
        <br />
        {a.landmark && (
          <>
            Near {a.landmark}
            <br />
          </>
        )}
        {a.city}, {a.state} {a.pincode}
        <br />
        <span className="text-ink/70">+91 {a.phone.replace(/^(\+91[\s-]?)/, '')}</span>
      </address>

      <AnimatePresence mode="wait" initial={false}>
        {confirming ? (
          <motion.div
            key="confirm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-5 flex items-center justify-between gap-2 rounded-xl bg-danger/[0.06] px-3 py-2"
          >
            <span className="text-sm text-danger">Remove this address?</span>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
                Keep
              </Button>
              <Button size="sm" variant="danger" loading={removing} onClick={onDelete}>
                Remove
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="actions"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-5 flex flex-wrap gap-1 border-t border-line pt-4"
          >
            <Button size="sm" variant="ghost" onClick={onEdit}>
              <Pencil className="size-3.5" /> Edit
            </Button>
            {!a.isDefault && (
              <Button size="sm" variant="ghost" loading={settingDefault} onClick={onMakeDefault}>
                <Star className="size-3.5" /> Make default
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirming(true)}
              className="ml-auto text-ink/60 hover:text-danger"
            >
              <Trash2 className="size-3.5" /> Remove
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
