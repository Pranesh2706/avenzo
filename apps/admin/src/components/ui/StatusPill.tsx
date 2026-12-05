import { ORDER_STATUS_LABELS, type OrderStatus } from '@avenzo/shared';
import { cn } from '@/lib/cn';

const TONES: Record<OrderStatus, string> = {
  pending_payment: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  confirmed: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  processing: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  shipped: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  out_for_delivery: 'bg-cyan-50 text-cyan-700 ring-cyan-600/20',
  delivered: 'bg-green-50 text-green-700 ring-green-600/20',
  cancelled: 'bg-gray-100 text-gray-600 ring-gray-500/20',
  return_requested: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  refunded: 'bg-rose-50 text-rose-700 ring-rose-600/20',
};

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        TONES[status],
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
