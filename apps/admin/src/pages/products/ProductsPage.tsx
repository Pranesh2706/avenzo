import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  Archive,
  CopyPlus,
  Eye,
  FileClock,
  MoreHorizontal,
  Package,
  PackagePlus,
  Pencil,
  RotateCw,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import {
  PRODUCT_SORTS,
  type BulkProductInput,
  type ProductListQuery,
  type ProductStatus,
} from '@avenzo/shared';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchInput } from '@/components/ui/SearchInput';
import { Checkbox } from '@/components/ui/Checkbox';
import { Menu } from '@/components/ui/Menu';
import { Pagination } from '@/components/ui/Pagination';
import { ProductThumb } from '@/components/ui/ProductThumb';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { useCan } from '@/features/auth/useAuth';
import {
  flattenCategories,
  useBulkProductsMutation,
  useCategoriesQuery,
  useDeleteProductMutation,
  useDuplicateProductMutation,
  useProductCountsQuery,
  useProductsQuery,
} from '@/features/catalog/catalogApi';
import { ProductStatusPill, StockCell, priceRange } from '@/features/catalog/ProductBits';
import { useDebounced } from '@/hooks/useDebounced';
import { errorMessage } from '@/lib/errors';
import { timeAgo } from '@/lib/time';
import { cn } from '@/lib/cn';

const LIMIT = 20;
const SORT_LABELS: Record<(typeof PRODUCT_SORTS)[number], string> = {
  newest: 'Newest first',
  oldest: 'Oldest first',
  name: 'Name A–Z',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  stock: 'Stock: lowest first',
};
type Tab = 'all' | ProductStatus;

const selectClass =
  'h-9 rounded-lg border border-line bg-panel pl-3 pr-8 text-sm text-ink/80 hover:border-ink/20 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/10 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%236b7280%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27m6%209%206%206%206-6%27/%3E%3C/svg%3E")] bg-[length:14px] bg-[right_10px_center] bg-no-repeat';

export function ProductsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const canWrite = useCan('products.write');
  const [params, setParams] = useSearchParams();

  // Filters live in the URL, so back/forward and shared links keep them.
  const tab = (params.get('status') as Tab | null) ?? 'all';
  const stock = params.get('stock') as ProductListQuery['stock'] | null;
  const categoryId = params.get('category') ?? '';
  const sort = (params.get('sort') as ProductListQuery['sort']) ?? 'newest';
  const page = Number(params.get('page') ?? 1);
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounced(search.trim(), 300);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };
  // Push the debounced search into the URL (and back to page 1).
  useEffect(() => {
    setParams(
      (prev) => {
        if ((prev.get('q') ?? '') === q) return prev;
        const next = new URLSearchParams(prev);
        if (q) next.set('q', q);
        else next.delete('q');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }, [q, setParams]);

  const query: ProductListQuery = {
    page,
    limit: LIMIT,
    q: q || undefined,
    status: tab === 'all' ? undefined : tab,
    stock: stock ?? undefined,
    categoryId: categoryId || undefined,
    sort,
  };
  const { data, isLoading, isFetching, isError, refetch } = useProductsQuery(query);
  const counts = useProductCountsQuery();
  const categories = useCategoriesQuery();
  const flat = useMemo(() => flattenCategories(categories.data ?? []), [categories.data]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState<{ ids: string[]; name?: string } | null>(null);
  const [bulk, bulkState] = useBulkProductsMutation();
  const [duplicate] = useDuplicateProductMutation();
  const [remove, removeState] = useDeleteProductMutation();

  const rows = data?.data ?? [];
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const someOnPage = rows.some((r) => selected.has(r.id));
  const filtered = Boolean(q || stock || categoryId || tab !== 'all');

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const runBulk = async (action: BulkProductInput['action']) => {
    const ids = [...selected];
    const res = await bulk({ ids, action });
    if ('data' in res && res.data) {
      const verb = {
        activate: 'published',
        draft: 'moved to drafts',
        archive: 'archived',
        delete: 'deleted',
      }[action];
      toast(`${res.data.updated} ${res.data.updated === 1 ? 'product' : 'products'} ${verb}`);
      if (res.data.skipped)
        toast(`${res.data.skipped} skipped: add a photo before publishing`, 'error');
      setSelected(new Set());
    } else toast(errorMessage(res.error), 'error');
  };

  const onDuplicate = async (id: string) => {
    const res = await duplicate(id);
    if ('data' in res && res.data) {
      toast('Copy created as a draft');
      navigate(`/products/${res.data.id}`);
    } else toast(errorMessage(res.error), 'error');
  };

  const onConfirmDelete = async () => {
    if (!confirm) return;
    if (confirm.ids.length === 1 && confirm.name) {
      const res = await remove(confirm.ids[0]!);
      if ('error' in res) return toast(errorMessage(res.error), 'error');
      toast(`“${confirm.name}” deleted`);
    } else await runBulk('delete');
    setSelected((s) => new Set([...s].filter((id) => !confirm.ids.includes(id))));
    setConfirm(null);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 p-4 md:p-6">
      <PageHeader
        title="Products"
        description="Everything you sell, with photos, variants, prices and stock."
        actions={
          canWrite && (
            <Link to="/products/new">
              <Button>
                <PackagePlus className="size-4" aria-hidden />
                Add product
              </Button>
            </Link>
          )
        }
      />

      <Tabs
        value={tab}
        onChange={(v) => set({ status: v === 'all' ? null : v })}
        tabs={[
          { value: 'all', label: 'All', count: counts.data?.all },
          { value: 'active', label: 'Active', count: counts.data?.active },
          { value: 'draft', label: 'Drafts', count: counts.data?.draft },
          { value: 'archived', label: 'Archived', count: counts.data?.archived },
        ]}
      />

      <div className="overflow-hidden rounded-xl border border-line bg-panel shadow-sm shadow-ink/[0.02]">
        {/* Toolbar, or bulk actions when rows are selected */}
        <div className="relative min-h-[60px] border-b border-line">
          <div
            className={cn(
              'flex flex-wrap items-center gap-2 p-3 transition-opacity',
              selected.size > 0 && 'pointer-events-none opacity-0',
            )}
          >
            <SearchInput
              value={search}
              onChange={setSearch}
              label="Search products"
              placeholder="Search name, brand or SKU"
              className="w-full sm:w-72"
            />
            <select
              aria-label="Category"
              value={categoryId}
              onChange={(e) => set({ category: e.target.value || null })}
              className={selectClass}
            >
              <option value="">All categories</option>
              {flat.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.depth ? `\u00a0\u00a0\u00a0${c.node.name}` : c.label}
                </option>
              ))}
            </select>
            <div
              className="flex gap-1 rounded-lg bg-canvas p-0.5 ring-1 ring-line"
              role="group"
              aria-label="Stock"
            >
              {(
                [
                  ['', 'Any stock'],
                  ['low', `Low${counts.data ? ` · ${counts.data.lowStock}` : ''}`],
                  ['out', `Out${counts.data ? ` · ${counts.data.outOfStock}` : ''}`],
                ] as const
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => set({ stock: v || null })}
                  aria-pressed={(stock ?? '') === v}
                  className={cn(
                    'h-8 rounded-md px-2.5 text-xs font-medium transition-all',
                    (stock ?? '') === v
                      ? 'bg-panel text-ink shadow-sm'
                      : 'text-muted hover:text-ink',
                  )}
                >
                  {l}
                </button>
              ))}
            </div>
            <select
              aria-label="Sort"
              value={sort}
              onChange={(e) => set({ sort: e.target.value === 'newest' ? null : e.target.value })}
              className={cn(selectClass, 'ml-auto')}
            >
              {PRODUCT_SORTS.map((s) => (
                <option key={s} value={s}>
                  {SORT_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          {selected.size > 0 && (
            <div className="absolute inset-0 flex items-center gap-2 bg-brand-950 px-3 text-white animate-[fade-in_150ms_ease-out]">
              <Checkbox
                checked={allOnPage}
                indeterminate={!allOnPage && someOnPage}
                onChange={() => setSelected(new Set())}
                label="Clear selection"
              />
              <p className="mr-auto text-sm font-medium">{selected.size} selected</p>
              <button
                disabled={bulkState.isLoading}
                onClick={() => void runBulk('activate')}
                className="h-8 rounded-md px-3 text-sm hover:bg-white/10"
              >
                Publish
              </button>
              <button
                disabled={bulkState.isLoading}
                onClick={() => void runBulk('draft')}
                className="h-8 rounded-md px-3 text-sm hover:bg-white/10"
              >
                Move to drafts
              </button>
              <button
                disabled={bulkState.isLoading}
                onClick={() => void runBulk('archive')}
                className="h-8 rounded-md px-3 text-sm hover:bg-white/10"
              >
                Archive
              </button>
              <button
                onClick={() => setConfirm({ ids: [...selected] })}
                className="h-8 rounded-md bg-white/10 px-3 text-sm text-red-200 hover:bg-red-500/20"
              >
                Delete
              </button>
              <button
                onClick={() => setSelected(new Set())}
                className="grid size-8 place-items-center rounded-md hover:bg-white/10"
                aria-label="Clear selection"
              >
                <X className="size-4" />
              </button>
            </div>
          )}
        </div>

        {isLoading ? (
          <ul aria-label="Loading products" className="divide-y divide-line">
            {Array.from({ length: 8 }, (_, i) => (
              <li key={i} className="flex items-center gap-4 px-4 py-3">
                <Skeleton className="size-4" />
                <Skeleton className="size-12 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-56" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="hidden h-5 w-16 rounded-full md:block" />
                <Skeleton className="hidden h-4 w-24 md:block" />
                <Skeleton className="hidden h-4 w-20 md:block" />
              </li>
            ))}
          </ul>
        ) : isError ? (
          <EmptyState
            icon={RotateCw}
            title="Couldn't load products"
            description="Check that the API is running, then try again."
            action={
              <Button variant="secondary" onClick={() => void refetch()}>
                Try again
              </Button>
            }
          />
        ) : rows.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={SearchX}
              title="No products match"
              description="Try a different search, or clear the filters."
              action={
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setParams(new URLSearchParams(), { replace: true });
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Package}
              title="No products yet"
              description="Add your first product with photos, sizes and prices."
              action={
                canWrite && (
                  <Link to="/products/new">
                    <Button>Add product</Button>
                  </Link>
                )
              }
            />
          )
        ) : (
          <div
            className={cn(
              'overflow-x-auto transition-opacity duration-200',
              isFetching && 'opacity-60',
            )}
            aria-busy={isFetching}
          >
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-canvas/60 text-left text-xs text-muted">
                <tr>
                  <th className="w-10 py-2.5 pl-4">
                    {canWrite && (
                      <Checkbox
                        checked={allOnPage}
                        indeterminate={!allOnPage && someOnPage}
                        onChange={(on) =>
                          setSelected((s) => {
                            const n = new Set(s);
                            rows.forEach((r) => (on ? n.add(r.id) : n.delete(r.id)));
                            return n;
                          })
                        }
                        label="Select all on this page"
                      />
                    )}
                  </th>
                  <th className="py-2.5 font-medium">Product</th>
                  <th className="py-2.5 font-medium">Status</th>
                  <th className="py-2.5 font-medium">Inventory</th>
                  <th className="py-2.5 text-right font-medium">Price</th>
                  <th className="hidden py-2.5 pl-6 font-medium lg:table-cell">Updated</th>
                  <th className="w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p, i) => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/products/${p.id}`)}
                    className={cn(
                      'group cursor-pointer transition-colors hover:bg-canvas/60 animate-[fade-in_250ms_ease-out_both]',
                      selected.has(p.id) && 'bg-brand-50/50 hover:bg-brand-50/70',
                    )}
                    style={{ animationDelay: `${Math.min(i, 12) * 18}ms` }}
                  >
                    <td className="py-3 pl-4">
                      {canWrite && (
                        <Checkbox
                          checked={selected.has(p.id)}
                          onChange={() => toggle(p.id)}
                          label={`Select ${p.name}`}
                        />
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <ProductThumb src={p.image} alt="" className="size-12" />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 truncate font-medium group-hover:text-brand-700">
                            {p.name}
                            {p.isFeatured && (
                              <span className="rounded bg-accent-100 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-accent-700">
                                Featured
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-muted">
                            {[p.brand, p.category.name].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3">
                      <ProductStatusPill status={p.status} />
                    </td>
                    <td className="py-3">
                      <StockCell p={p} />
                    </td>
                    <td className="py-3 text-right font-medium tabular-nums">
                      {priceRange(p.minPricePaise, p.maxPricePaise)}
                    </td>
                    <td className="hidden py-3 pl-6 text-xs text-muted lg:table-cell">
                      {timeAgo(p.updatedAt)}
                    </td>
                    <td className="py-3 pr-3 text-right">
                      <Menu
                        trigger={(open) => (
                          <button
                            className={cn(
                              'grid size-8 place-items-center rounded-lg text-muted transition hover:bg-panel hover:text-ink',
                              open
                                ? 'bg-panel text-ink'
                                : 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                            )}
                            aria-label={`Actions for ${p.name}`}
                          >
                            <MoreHorizontal className="size-4" />
                          </button>
                        )}
                        items={[
                          {
                            label: canWrite ? 'Edit' : 'View',
                            icon: canWrite ? (
                              <Pencil className="size-4" />
                            ) : (
                              <Eye className="size-4" />
                            ),
                            onSelect: () => navigate(`/products/${p.id}`),
                          },
                          ...(canWrite
                            ? [
                                {
                                  label: 'Duplicate',
                                  icon: <CopyPlus className="size-4" />,
                                  onSelect: () => void onDuplicate(p.id),
                                },
                                p.status === 'archived'
                                  ? {
                                      label: 'Move to drafts',
                                      icon: <FileClock className="size-4" />,
                                      onSelect: () => void bulk({ ids: [p.id], action: 'draft' }),
                                    }
                                  : {
                                      label: 'Archive',
                                      icon: <Archive className="size-4" />,
                                      onSelect: () =>
                                        void bulk({ ids: [p.id], action: 'archive' }).then(() =>
                                          toast(`“${p.name}” archived`),
                                        ),
                                    },
                                {
                                  label: 'Delete',
                                  icon: <Trash2 className="size-4" />,
                                  danger: true,
                                  onSelect: () => setConfirm({ ids: [p.id], name: p.name }),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.meta.total > 0 && (
          <Pagination
            page={page}
            limit={LIMIT}
            total={data.meta.total}
            busy={isFetching}
            onPage={(p) => set({ page: p > 1 ? String(p) : null })}
          />
        )}
      </div>

      <ConfirmDialog
        open={!!confirm}
        danger
        title={
          confirm?.name ? `Delete “${confirm.name}”?` : `Delete ${confirm?.ids.length} products?`
        }
        confirmLabel="Delete"
        loading={removeState.isLoading || bulkState.isLoading}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void onConfirmDelete()}
      >
        It disappears from the store and the admin. Past orders keep their details. To hide it
        temporarily, archive it instead.
      </ConfirmDialog>
    </div>
  );
}
