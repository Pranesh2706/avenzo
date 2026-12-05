import {
  formatINR,
  type AdminProductListItem,
  type ProductStatus,
  type StockLevel,
} from '@avenzo/shared';
import { cn } from '@/lib/cn';

const STATUS: Record<ProductStatus, { label: string; tone: string; dot: string }> = {
  active: {
    label: 'Active',
    tone: 'bg-green-50 text-green-700 ring-green-600/20',
    dot: 'bg-green-600',
  },
  draft: {
    label: 'Draft',
    tone: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    dot: 'bg-amber-500',
  },
  archived: {
    label: 'Archived',
    tone: 'bg-gray-100 text-gray-600 ring-gray-500/20',
    dot: 'bg-gray-400',
  },
};

export function ProductStatusPill({ status }: { status: ProductStatus }) {
  const s = STATUS[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        s.tone,
      )}
    >
      <span className={cn('size-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}

const STOCK: Record<StockLevel, string> = {
  in: 'text-ink',
  low: 'text-amber-700',
  out: 'text-danger',
};

export function StockCell({
  p,
}: {
  p: Pick<AdminProductListItem, 'stock' | 'stockLevel' | 'variantCount'>;
}) {
  return (
    <div className="leading-tight">
      <p className={cn('text-sm font-medium tabular-nums', STOCK[p.stockLevel])}>
        {p.stockLevel === 'out' ? 'Out of stock' : `${p.stock.toLocaleString('en-IN')} in stock`}
      </p>
      <p className="text-xs text-muted">
        {p.stockLevel === 'low' ? 'Running low · ' : ''}
        {p.variantCount} {p.variantCount === 1 ? 'variant' : 'variants'}
      </p>
    </div>
  );
}

export function priceRange(min: number, max: number) {
  return min === max ? formatINR(min) : `${formatINR(min)} – ${formatINR(max)}`;
}
