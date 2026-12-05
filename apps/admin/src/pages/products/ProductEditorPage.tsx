import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useBlocker, useNavigate, useParams } from 'react-router';
import { FormProvider, useForm, useWatch, type Path } from 'react-hook-form';
import {
  ArrowLeft,
  Copy,
  ExternalLink,
  Info,
  MoreHorizontal,
  PackageX,
  Star,
  Trash2,
} from 'lucide-react';
import {
  TEMPLATE_CONFIG,
  discountPercent,
  formatINR,
  slugify,
  type AdminProductDetail,
  type CategoryTemplate,
  type ProductStatus,
} from '@avenzo/shared';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Menu } from '@/components/ui/Menu';
import { useToast } from '@/components/ui/Toast';
import { SelectField, TextAreaField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import { useCan } from '@/features/auth/useAuth';
import {
  flattenCategories,
  useCategoriesQuery,
  useCreateProductMutation,
  useDeleteProductMutation,
  useDuplicateProductMutation,
  useProductQuery,
  useUpdateProductMutation,
} from '@/features/catalog/catalogApi';
import { ProductStatusPill } from '@/features/catalog/ProductBits';
import { MediaManager } from '@/features/catalog/editor/MediaManager';
import { VariantsEditor } from '@/features/catalog/editor/VariantsEditor';
import {
  buildProductInput,
  editorPath,
  emptyProduct,
  parseRupees,
  toFormValues,
  toImageItems,
  type ImageItem,
  type ProductFormValues,
} from '@/features/catalog/editor/form';
import { errorMessage } from '@/lib/errors';
import { formatDateTime, timeAgo } from '@/lib/time';
import { cn } from '@/lib/cn';

const STATUS_COPY: Record<ProductStatus, { label: string; help: string }> = {
  draft: { label: 'Draft', help: 'Hidden from the store while you work on it.' },
  active: { label: 'Active', help: 'Live on the store and ready to buy.' },
  archived: {
    label: 'Archived',
    help: 'Hidden and kept for records. Past orders are not affected.',
  },
};

const imageSignature = (list: ImageItem[]) =>
  JSON.stringify(list.map((i) => [i.url || i.key, i.alt]));

export function ProductEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const { data, isLoading, error } = useProductQuery(id!, { skip: isNew });

  if (!isNew && isLoading) return <EditorSkeleton />;
  if (!isNew && (error || !data)) {
    const notFound =
      error && typeof error === 'object' && 'status' in error && error.status === 404;
    return (
      <div className="mx-auto mt-6 max-w-xl rounded-2xl border border-line bg-panel">
        <EmptyState
          icon={PackageX}
          title={notFound ? 'Product not found' : 'Could not load this product'}
          description={
            notFound ? 'It may have been deleted. Check the products list.' : errorMessage(error)
          }
          action={
            <Link to="/products">
              <Button variant="secondary">Back to products</Button>
            </Link>
          }
        />
      </div>
    );
  }
  // Remount when switching between products so the form starts fresh.
  return <Editor key={data?.id ?? 'new'} product={data} />;
}

function Editor({ product }: { product?: AdminProductDetail }) {
  const navigate = useNavigate();
  const toast = useToast();
  const canWrite = useCan('products.write');
  const readOnly = !canWrite;
  const { data: categories = [] } = useCategoriesQuery();
  const flat = useMemo(() => flattenCategories(categories), [categories]);

  const [createProduct, createState] = useCreateProductMutation();
  const [updateProduct, updateState] = useUpdateProductMutation();
  const [deleteProduct, deleteState] = useDeleteProductMutation();
  const [duplicateProduct] = useDuplicateProductMutation();
  const saving = createState.isLoading || updateState.isLoading;

  const form = useForm<ProductFormValues>({
    defaultValues: product ? toFormValues(product) : emptyProduct(),
  });
  const { register, control, setValue, setError, clearErrors, formState, reset, handleSubmit } =
    form;
  const [images, setImages] = useState<ImageItem[]>(product ? toImageItems(product) : []);
  const [imagesBase, setImagesBase] = useState(() => imageSignature(images));
  const [imageError, setImageError] = useState<string>();
  const [formError, setFormError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Set after a save or delete; the page then moves on without the unsaved-changes prompt.
  const [goTo, setGoTo] = useState<string | null>(null);

  const [
    name,
    slug,
    categoryId,
    status,
    isFeatured,
    seoTitle,
    seoDescription,
    shortDescription,
    variants,
  ] = useWatch({
    control,
    name: [
      'name',
      'slug',
      'categoryId',
      'status',
      'isFeatured',
      'seoTitle',
      'seoDescription',
      'shortDescription',
      'variants',
    ],
  });

  const category = flat.find((c) => c.id === categoryId)?.node;
  const template: CategoryTemplate = category?.effectiveTemplate ?? 'general';
  const config = TEMPLATE_CONFIG[template];
  const uploading = images.some((i) => i.progress !== undefined);
  const dirty = formState.isDirty || imageSignature(images) !== imagesBase;

  // Keep the URL slug in step with the name until the admin edits it.
  useEffect(() => {
    if (!slugTouched) setValue('slug', slugify(name ?? ''), { shouldDirty: false });
  }, [name, slugTouched, setValue]);

  // Warn before closing the tab or navigating away with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => {
    if (goTo) return false;
    return dirty && currentLocation.pathname !== nextLocation.pathname;
  });

  const onSubmit = useCallback(
    async (values: ProductFormValues) => {
      setFormError(null);
      setImageError(undefined);
      clearErrors();
      if (uploading) {
        setFormError('Wait for the photos to finish uploading, then save again.');
        return;
      }
      const keep = new Set(TEMPLATE_CONFIG[template].attributes.map((a) => a.key));
      const scoped = {
        ...values,
        attributes: Object.fromEntries(
          Object.entries(values.attributes).filter(([k]) => keep.has(k)),
        ),
      };
      const { input, issues } = buildProductInput(scoped, images);
      if (issues.length) {
        for (const issue of issues) {
          if (issue.path === 'images') setImageError(issue.message);
          else if (issue.path === 'variants') setError('variants', { message: issue.message });
          else
            setError(issue.path as Path<ProductFormValues>, {
              type: 'validate',
              message: issue.message,
            });
        }
        setFormError(
          `Please fix ${issues.length === 1 ? 'the highlighted field' : `the ${issues.length} highlighted fields`} before saving.`,
        );
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
        );
        return;
      }
      const res = product
        ? await updateProduct({ id: product.id, body: input })
        : await createProduct(input);
      if ('error' in res) {
        const details = (
          res.error as { data?: { error?: { details?: { path?: string; message?: string }[] } } }
        ).data?.error?.details;
        let applied = false;
        for (const d of details ?? []) {
          if (!d.path || !d.message) continue;
          const p = editorPath(d.path);
          if (p === 'images') setImageError(d.message);
          else setError(p as Path<ProductFormValues>, { type: 'server', message: d.message });
          applied = true;
        }
        setFormError(applied ? 'Some fields need attention.' : errorMessage(res.error));
        return;
      }
      const saved = res.data;
      const nextImages = toImageItems(saved);
      reset(toFormValues(saved));
      setImages(nextImages);
      setImagesBase(imageSignature(nextImages));
      setSlugTouched(true);
      toast(
        product
          ? 'Changes saved'
          : saved.status === 'active'
            ? 'Product published'
            : 'Product saved as draft',
      );
      if (!product) setGoTo(`/products/${saved.id}`);
    },
    [
      clearErrors,
      createProduct,
      images,
      product,
      reset,
      setError,
      template,
      toast,
      updateProduct,
      uploading,
    ],
  );

  useEffect(() => {
    if (goTo) navigate(goTo, { replace: true });
  }, [goTo, navigate]);

  // Ctrl/Cmd + S saves.
  useEffect(() => {
    if (readOnly) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleSubmit(onSubmit)();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSubmit, onSubmit, readOnly]);

  const discard = () => {
    const base = product ? toFormValues(product) : emptyProduct();
    reset(base);
    const imgs = product ? toImageItems(product) : [];
    setImages(imgs);
    setImageError(undefined);
    setFormError(null);
  };

  // Summary numbers for the sidebar.
  const summary = useMemo(() => {
    const prices = (variants ?? [])
      .map((v) => parseRupees(v.price))
      .filter((n) => !Number.isNaN(n));
    const best = Math.max(
      0,
      ...(variants ?? []).map((v) =>
        discountPercent(parseRupees(v.price) || 0, parseRupees(v.mrp) || 0),
      ),
    );
    const stock = (variants ?? []).reduce((s, v) => s + (Number(v.stock) || 0), 0);
    const out = (variants ?? []).filter((v) => (Number(v.stock) || 0) === 0).length;
    return {
      price: prices.length
        ? Math.min(...prices) === Math.max(...prices)
          ? formatINR(prices[0]!)
          : `${formatINR(Math.min(...prices))} – ${formatINR(Math.max(...prices))}`
        : '—',
      best,
      stock,
      out,
      count: variants?.length ?? 0,
    };
  }, [variants]);

  const title = name?.trim() || (product ? product.name : 'New product');
  const storeUrl = `/p/${slug || 'your-product'}`;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="mx-auto max-w-6xl p-4 pb-28 md:p-6 md:pb-28"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start gap-3">
          <Link
            to="/products"
            className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-panel text-muted shadow-sm transition-colors hover:text-ink"
            aria-label="Back to products"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-muted">
              Products{category ? ` · ${category.name}` : ''}
            </p>
            <div className="flex items-center gap-2.5">
              <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
              {product && <ProductStatusPill status={product.status} />}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {product && (
              <Menu
                trigger={(open) => (
                  <Button
                    variant="secondary"
                    aria-label="More actions"
                    aria-expanded={open}
                    className="w-9 px-0!"
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                )}
                items={[
                  {
                    label: 'Duplicate',
                    icon: <Copy className="size-4" />,
                    disabled: readOnly,
                    onSelect: () => {
                      void duplicateProduct(product.id).then((res) => {
                        if (res.data) {
                          toast('Copy created as a draft');
                          navigate(`/products/${res.data.id}`);
                        } else toast(errorMessage(res.error), 'error');
                      });
                    },
                  },
                  {
                    label: 'Delete',
                    icon: <Trash2 className="size-4" />,
                    danger: true,
                    disabled: readOnly,
                    onSelect: () => setConfirmDelete(true),
                  },
                ]}
              />
            )}
            {!readOnly && (
              <Button type="submit" loading={saving} disabled={!dirty && !!product}>
                {product ? 'Save changes' : status === 'active' ? 'Publish product' : 'Save draft'}
              </Button>
            )}
          </div>
        </div>

        {readOnly && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-800">
            <Info className="size-4" /> You can view this product. Ask an owner for edit access to
            make changes.
          </div>
        )}
        {formError && (
          <div className="mt-4">
            <FormAlert message={formError} />
          </div>
        )}

        <fieldset
          disabled={readOnly}
          className="mt-6 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
        >
          <div className="min-w-0 space-y-6">
            <Card title="Basics">
              <div className="space-y-4">
                <TextField
                  label="Product name"
                  placeholder="e.g. Emerald satin wrap midi dress"
                  error={formState.errors.name?.message}
                  {...register('name')}
                />
                <TextField
                  label="Short description"
                  placeholder="One line shown under the name in listings"
                  trailing={<Counter value={shortDescription} max={200} />}
                  error={formState.errors.shortDescription?.message}
                  {...register('shortDescription')}
                />
                <TextAreaField
                  label="Description"
                  rows={6}
                  placeholder="What makes it special, how it fits or works, what is in the box."
                  hint="Plain text. Leave a blank line between paragraphs."
                  error={formState.errors.description?.message}
                  {...register('description')}
                />
              </div>
            </Card>

            <Card
              title="Photos"
              description="The first photo is the cover. Portrait 4:5 photos look best on the store."
            >
              <MediaManager
                images={images}
                onChange={setImages}
                error={imageError}
                disabled={readOnly}
                productName={name ?? ''}
              />
            </Card>

            <Card
              title="Variants"
              description={`Each ${config.optionLabel.toLowerCase()}${config.usesColour ? ' and colour' : ''} combination has its own SKU, price and stock.`}
            >
              <VariantsEditor config={config} disabled={readOnly} />
            </Card>

            <Card
              title={`${config.label} details`}
              description="Shown in the product page specifications table."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                {config.attributes.map((a) => (
                  <div key={a.key}>
                    <TextField
                      label={a.label}
                      placeholder={a.placeholder ?? a.suggestions?.slice(0, 2).join(', ')}
                      list={a.suggestions ? `attr-${a.key}` : undefined}
                      {...register(`attributes.${a.key}`)}
                    />
                    {a.suggestions && (
                      <datalist id={`attr-${a.key}`}>
                        {a.suggestions.map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <Card
              title="Search engine listing"
              description="How this product can appear in Google results."
            >
              <div className="mb-5 rounded-xl border border-line bg-canvas/60 p-4">
                <p className="truncate text-xs text-[#202124]">
                  avenzo.in <span className="text-muted">› p › {slug || 'your-product'}</span>
                </p>
                <p className="mt-1 truncate text-[17px] leading-snug text-[#1a0dab]">
                  {seoTitle || (name ? `${name} | Avenzo` : 'Product title | Avenzo')}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-[#4d5156]">
                  {seoDescription ||
                    shortDescription ||
                    'Add a short description to see how it will look in search results.'}
                </p>
              </div>
              <div className="space-y-4">
                <TextField
                  label="URL handle"
                  hint={`Store link: ${storeUrl}`}
                  error={formState.errors.slug?.message}
                  {...register('slug', {
                    onChange: () => setSlugTouched(true),
                    setValueAs: (v: string) => v.toLowerCase().replace(/\s+/g, '-'),
                  })}
                />
                <TextField
                  label="Page title"
                  placeholder={name ? `${name} | Avenzo` : undefined}
                  trailing={<Counter value={seoTitle} max={70} />}
                  error={formState.errors.seoTitle?.message}
                  {...register('seoTitle')}
                />
                <TextAreaField
                  label="Meta description"
                  rows={3}
                  className="min-h-20"
                  trailing={<Counter value={seoDescription} max={160} />}
                  error={formState.errors.seoDescription?.message}
                  {...register('seoDescription')}
                />
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-6 lg:self-start">
            <Card title="Status">
              <div
                role="radiogroup"
                aria-label="Product status"
                className="grid grid-cols-3 gap-1 rounded-lg bg-canvas p-1 ring-1 ring-line"
              >
                {(['draft', 'active', 'archived'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={status === s}
                    onClick={() => setValue('status', s, { shouldDirty: true })}
                    className={cn(
                      'h-8 rounded-md text-[13px] font-medium transition-all duration-200',
                      status === s
                        ? 'bg-panel text-ink shadow-sm ring-1 ring-line'
                        : 'text-muted hover:text-ink',
                    )}
                  >
                    {STATUS_COPY[s].label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">{STATUS_COPY[status ?? 'draft'].help}</p>
              {status === 'active' && images.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">Add at least one photo to publish.</p>
              )}
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <Star
                      className={cn(
                        'size-3.5 transition-colors',
                        isFeatured ? 'fill-accent-400 text-accent-500' : 'text-muted',
                      )}
                    />{' '}
                    Featured
                  </p>
                  <p className="text-xs text-muted">Show on the home page.</p>
                </div>
                <Switch
                  checked={!!isFeatured}
                  disabled={readOnly}
                  onChange={(v) => setValue('isFeatured', v, { shouldDirty: true })}
                  label="Featured on home page"
                />
              </div>
            </Card>

            <Card title="Organisation">
              <div className="space-y-4">
                <SelectField
                  label="Category"
                  error={formState.errors.categoryId?.message}
                  name="categoryId"
                  value={categoryId ?? ''}
                  onChange={(e) => setValue('categoryId', e.target.value, { shouldDirty: true })}
                >
                  <option value="">Choose a category</option>
                  {categories.map((top) => (
                    <optgroup key={top.id} label={top.name}>
                      <option value={top.id}>{top.name} (all)</option>
                      {top.children.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </SelectField>
                {category && (
                  <p className="-mt-2 flex items-center gap-1.5 text-xs text-muted">
                    <span className="rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700">
                      {config.label}
                    </span>
                    template: {config.optionLabel.toLowerCase()}s
                    {config.usesColour ? ', colours' : ''}
                  </p>
                )}
                <TextField
                  label="Brand"
                  placeholder="e.g. Saanjh"
                  error={formState.errors.brand?.message}
                  {...register('brand')}
                />
              </div>
            </Card>

            <Card title="At a glance">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <Stat label="Price" value={summary.price} wide />
                <Stat
                  label="Best discount"
                  value={summary.best ? `${summary.best}% off` : '—'}
                  tone={summary.best ? 'text-success' : undefined}
                />
                <Stat label="Variants" value={String(summary.count)} />
                <Stat
                  label="Total stock"
                  value={summary.stock.toLocaleString('en-IN')}
                  tone={summary.stock === 0 ? 'text-danger' : undefined}
                />
                <Stat
                  label="Sold out"
                  value={summary.out ? `${summary.out} of ${summary.count}` : 'None'}
                  tone={summary.out ? 'text-amber-700' : undefined}
                />
              </dl>
              {product && (
                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-4 text-sm">
                  <Stat label="Units sold" value={product.soldCount.toLocaleString('en-IN')} />
                  <Stat
                    label="Rating"
                    value={
                      product.ratingCount
                        ? `${product.ratingAvg.toFixed(1)} ★ (${product.ratingCount})`
                        : 'No reviews'
                    }
                  />
                  <p
                    className="col-span-2 text-xs text-muted"
                    title={formatDateTime(product.updatedAt)}
                  >
                    Updated {timeAgo(product.updatedAt)} · Created{' '}
                    {formatDateTime(product.createdAt)}
                  </p>
                </div>
              )}
              {product?.status === 'active' && (
                <a
                  href={`http://localhost:5173/p/${product.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-700 hover:underline"
                >
                  View on store <ExternalLink className="size-3.5" />
                </a>
              )}
            </Card>
          </aside>
        </fieldset>
      </form>

      {/* Floating save bar */}
      {!readOnly && (
        <div
          aria-hidden={!dirty}
          className={cn(
            'pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-4 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:pl-64',
            dirty ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0',
          )}
        >
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-ink py-2 pl-4 pr-2 text-sm text-white shadow-2xl shadow-ink/30">
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-accent-400/70" />
              <span className="relative size-2 rounded-full bg-accent-400" />
            </span>
            <span className="hidden sm:inline">
              {uploading ? 'Uploading photos…' : 'Unsaved changes'}
            </span>
            <button
              type="button"
              tabIndex={dirty ? 0 : -1}
              onClick={discard}
              className="h-8 rounded-lg px-3 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              Discard
            </button>
            <button
              type="button"
              tabIndex={dirty ? 0 : -1}
              disabled={uploading || saving}
              onClick={() => void handleSubmit(onSubmit)()}
              className="inline-flex h-8 items-center gap-2 rounded-lg bg-white px-3.5 font-medium text-ink transition-colors hover:bg-white/90 disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save'}
              <kbd className="hidden rounded bg-ink/[0.07] px-1 font-sans text-[11px] text-ink/60 sm:inline">
                Ctrl S
              </kbd>
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Leave without saving?"
        confirmLabel="Leave page"
        danger
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      >
        Your changes to this product will be lost.
      </ConfirmDialog>

      {product && (
        <ConfirmDialog
          open={confirmDelete}
          title={`Delete “${product.name}”?`}
          confirmLabel="Delete product"
          danger
          loading={deleteState.isLoading}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={async () => {
            const res = await deleteProduct(product.id);
            if ('error' in res) {
              toast(errorMessage(res.error), 'error');
              return;
            }
            toast('Product deleted');
            setGoTo('/products');
          }}
        >
          It disappears from the store straight away. Past orders keep their details.
        </ConfirmDialog>
      )}
    </FormProvider>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-panel p-5 shadow-sm shadow-ink/[0.02] sm:p-6">
      <header className="mb-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </header>
      {children}
    </section>
  );
}

function Counter({ value, max }: { value?: string; max: number }) {
  const n = value?.length ?? 0;
  return (
    <span
      className={cn(
        'text-xs tabular-nums',
        n > max ? 'text-danger' : n > max * 0.9 ? 'text-amber-700' : 'text-muted',
      )}
    >
      {n}/{max}
    </span>
  );
}

function Stat({
  label,
  value,
  tone,
  wide,
}: {
  label: string;
  value: string;
  tone?: string;
  wide?: boolean;
}) {
  return (
    <div className={cn(wide && 'col-span-2')}>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={cn('mt-0.5 font-semibold tabular-nums', tone)}>{value}</dd>
    </div>
  );
}

function EditorSkeleton() {
  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-6 w-64" />
        </div>
      </div>
      <div className="mt-6 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-80 rounded-2xl" />
        </div>
        <div className="space-y-6">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
