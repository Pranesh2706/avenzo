import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  EyeOff,
  FolderPlus,
  FolderTree,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_TEMPLATES,
  TEMPLATE_CONFIG,
  categoryInputSchema,
  slugify,
  type CategoryInput,
  type CategoryNode,
  type CategoryTemplate,
} from '@avenzo/shared';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { Menu } from '@/components/ui/Menu';
import { Skeleton } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { SelectField, TextAreaField, TextField } from '@/components/form/Field';
import { FormAlert } from '@/components/form/FormAlert';
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useReorderCategoriesMutation,
  useUpdateCategoryMutation,
} from '@/features/catalog/catalogApi';
import { applyFieldErrors, errorMessage } from '@/lib/errors';
import { cn } from '@/lib/cn';

/** Each template gets its own tint so the tree is easy to scan. */
const TEMPLATE_TINT: Record<CategoryTemplate, string> = {
  apparel: 'from-rose-400 to-fuchsia-600',
  footwear: 'from-amber-400 to-orange-600',
  electronics: 'from-sky-400 to-indigo-600',
  jewellery: 'from-yellow-300 to-amber-600',
  general: 'from-slate-300 to-slate-500',
};

type DrawerState =
  { mode: 'create'; parent: CategoryNode | null } | { mode: 'edit'; node: CategoryNode } | null;

export function CategoriesPage() {
  const { data, isLoading, isError, error, refetch } = useCategoriesQuery();
  const [reorder] = useReorderCategoriesMutation();
  const [remove, removeState] = useDeleteCategoryMutation();
  const toast = useToast();
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [toDelete, setToDelete] = useState<CategoryNode | null>(null);
  // Local copy so reordering feels instant; fresh server data replaces it.
  const [local, setLocal] = useState<CategoryNode[] | null>(null);
  const [seen, setSeen] = useState(data);
  if (seen !== data) {
    setSeen(data);
    setLocal(null);
  }
  const tree = local ?? data ?? [];
  const setTree = (update: (all: CategoryNode[]) => CategoryNode[]) => setLocal(update(tree));
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [drag, setDrag] = useState<{ id: string; parentId: string | null } | null>(null);

  const totals = (() => {
    const subs = tree.reduce((n, t) => n + t.children.length, 0);
    const products = tree.reduce(
      (n, t) => n + t.productCount + t.children.reduce((m, c) => m + c.productCount, 0),
      0,
    );
    return { top: tree.length, subs, products };
  })();

  const siblingsOf = (parentId: string | null) =>
    parentId ? (tree.find((t) => t.id === parentId)?.children ?? []) : tree;

  const setSiblings = (parentId: string | null, list: CategoryNode[]) =>
    setTree((all) =>
      parentId ? all.map((t) => (t.id === parentId ? { ...t, children: list } : t)) : list,
    );

  const persist = async (list: CategoryNode[]) => {
    const res = await reorder(list.map((c) => c.id));
    if ('error' in res) {
      toast(errorMessage(res.error), 'error');
      setLocal(null);
    }
  };

  const moveTo = (node: CategoryNode, to: number, save = true) => {
    const list = [...siblingsOf(node.parentId)];
    const from = list.findIndex((c) => c.id === node.id);
    if (from === -1 || to < 0 || to >= list.length || from === to) return;
    list.splice(from, 1);
    list.splice(to, 0, node);
    setSiblings(node.parentId, list);
    if (save) void persist(list);
  };

  const rowHandlers = (node: CategoryNode) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      e.stopPropagation();
      e.dataTransfer.effectAllowed = 'move';
      setDrag({ id: node.id, parentId: node.parentId });
    },
    onDragOver: (e: React.DragEvent) => {
      if (!drag || drag.parentId !== node.parentId || drag.id === node.id) return;
      e.preventDefault();
      e.stopPropagation();
      const dragged = siblingsOf(node.parentId).find((c) => c.id === drag.id);
      const to = siblingsOf(node.parentId).findIndex((c) => c.id === node.id);
      if (dragged) moveTo(dragged, to, false);
    },
    onDragEnd: () => {
      if (drag) void persist(siblingsOf(drag.parentId));
      setDrag(null);
    },
  });

  const actions = (node: CategoryNode, index: number, count: number) => (
    <Menu
      trigger={(open) => (
        <button
          type="button"
          aria-label={`Actions for ${node.name}`}
          aria-expanded={open}
          className="grid size-8 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink"
        >
          <MoreHorizontal className="size-4" />
        </button>
      )}
      items={[
        {
          label: 'Edit',
          icon: <Pencil className="size-4" />,
          onSelect: () => setDrawer({ mode: 'edit', node }),
        },
        ...(node.parentId === null
          ? [
              {
                label: 'Add subcategory',
                icon: <FolderPlus className="size-4" />,
                onSelect: () => setDrawer({ mode: 'create', parent: node }),
              },
            ]
          : []),
        {
          label: 'Move up',
          icon: <ArrowUp className="size-4" />,
          disabled: index === 0,
          onSelect: () => moveTo(node, index - 1),
        },
        {
          label: 'Move down',
          icon: <ArrowDown className="size-4" />,
          disabled: index === count - 1,
          onSelect: () => moveTo(node, index + 1),
        },
        {
          label: 'Delete',
          icon: <Trash2 className="size-4" />,
          danger: true,
          onSelect: () => setToDelete(node),
        },
      ]}
    />
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <PageHeader
        title="Categories"
        description="Organise the store into departments. Drag to change the order shoppers see."
        actions={
          <Button onClick={() => setDrawer({ mode: 'create', parent: null })}>
            <Plus className="size-4" /> New category
          </Button>
        }
      />

      {!isLoading && !isError && tree.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:max-w-lg">
          <Total label="Departments" value={totals.top} />
          <Total label="Subcategories" value={totals.subs} />
          <Total label="Products" value={totals.products} />
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-line bg-panel">
          <EmptyState
            icon={FolderTree}
            title="Could not load categories"
            description={errorMessage(error)}
            action={
              <Button variant="secondary" onClick={() => refetch()}>
                <RotateCw className="size-4" /> Try again
              </Button>
            }
          />
        </div>
      ) : tree.length === 0 ? (
        <div className="rounded-2xl border border-line bg-panel">
          <EmptyState
            icon={FolderTree}
            title="No categories yet"
            description="Start with departments like Dresses or Electronics, then add subcategories."
            action={
              <Button onClick={() => setDrawer({ mode: 'create', parent: null })}>
                New category
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {tree.map((top, ti) => {
            const open = !collapsed.has(top.id);
            const total = top.productCount + top.children.reduce((n, c) => n + c.productCount, 0);
            return (
              <li
                key={top.id}
                {...rowHandlers(top)}
                className={cn(
                  'overflow-hidden rounded-2xl border border-line bg-panel shadow-sm shadow-ink/[0.02] transition-[opacity,transform,box-shadow] duration-200',
                  drag?.id === top.id && 'scale-[0.99] opacity-50 shadow-lg',
                )}
              >
                <div className="flex items-center gap-3 p-3 pr-2 sm:p-4 sm:pr-3">
                  <GripVertical
                    className="size-4 shrink-0 cursor-grab text-muted/50 active:cursor-grabbing"
                    aria-hidden
                  />
                  <span
                    className={cn(
                      'grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-semibold text-white shadow-sm',
                      TEMPLATE_TINT[top.effectiveTemplate],
                    )}
                  >
                    {top.name.slice(0, 1)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((s) => {
                        const n = new Set(s);
                        if (n.has(top.id)) n.delete(top.id);
                        else n.add(top.id);
                        return n;
                      })
                    }
                    className="min-w-0 flex-1 text-left"
                    aria-expanded={open}
                  >
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold">{top.name}</span>
                      {!top.isActive && <HiddenTag />}
                      {top.children.length > 0 && (
                        <ChevronRight
                          className={cn(
                            'size-4 shrink-0 text-muted transition-transform duration-200',
                            open && 'rotate-90',
                          )}
                        />
                      )}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
                      <span className="font-mono">/{top.slug}</span>
                      <span>·</span>
                      <span>{TEMPLATE_CONFIG[top.effectiveTemplate].label} template</span>
                      <span>·</span>
                      <span>
                        {top.children.length}{' '}
                        {top.children.length === 1 ? 'subcategory' : 'subcategories'}
                      </span>
                    </span>
                  </button>
                  <Link
                    to={`/products?category=${top.id}`}
                    className="hidden rounded-full bg-canvas px-2.5 py-1 text-xs font-medium tabular-nums text-ink/70 ring-1 ring-line transition-colors hover:text-brand-700 sm:inline-block"
                  >
                    {total} products
                  </Link>
                  {actions(top, ti, tree.length)}
                </div>

                <div
                  className={cn(
                    'grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                  )}
                >
                  <div className="overflow-hidden">
                    <ul className="border-t border-line bg-canvas/40 py-1.5">
                      {top.children.map((c, ci) => (
                        <li
                          key={c.id}
                          {...rowHandlers(c)}
                          className={cn(
                            'group flex items-center gap-3 py-1.5 pl-10 pr-2 transition-[background-color,opacity] sm:pl-12 sm:pr-3',
                            drag?.id === c.id ? 'opacity-40' : 'hover:bg-panel',
                          )}
                        >
                          <GripVertical
                            className="size-4 shrink-0 cursor-grab text-muted/40 opacity-0 transition-opacity group-hover:opacity-100"
                            aria-hidden
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2 text-sm">
                              <span className="truncate font-medium">{c.name}</span>
                              {!c.isActive && <HiddenTag />}
                            </span>
                            <span className="block truncate font-mono text-[11px] text-muted">
                              /{c.slug}
                            </span>
                          </span>
                          <Link
                            to={`/products?category=${c.id}`}
                            className="text-xs tabular-nums text-muted transition-colors hover:text-brand-700"
                          >
                            {c.productCount} {c.productCount === 1 ? 'product' : 'products'}
                          </Link>
                          {actions(c, ci, top.children.length)}
                        </li>
                      ))}
                      <li className="pl-10 pr-3 sm:pl-12">
                        <button
                          type="button"
                          onClick={() => setDrawer({ mode: 'create', parent: top })}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] text-muted transition-colors hover:bg-panel hover:text-brand-700"
                        >
                          <Plus className="size-3.5" /> Add to {top.name}
                        </button>
                      </li>
                    </ul>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {drawer && (
        <CategoryDrawer
          key={drawer.mode === 'edit' ? drawer.node.id : `new-${drawer.parent?.id ?? 'top'}`}
          state={drawer}
          tree={tree}
          onClose={() => setDrawer(null)}
        />
      )}

      <ConfirmDialog
        open={!!toDelete}
        title={`Delete “${toDelete?.name ?? ''}”?`}
        confirmLabel="Delete category"
        danger
        loading={removeState.isLoading}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          const res = await remove(toDelete.id);
          setToDelete(null);
          if ('error' in res) toast(errorMessage(res.error), 'error');
          else toast('Category deleted');
        }}
      >
        {toDelete && (toDelete.productCount > 0 || toDelete.children.length > 0)
          ? 'This category still has products or subcategories. Move them first, or hide the category instead.'
          : 'Shoppers will no longer see it. This cannot be undone.'}
      </ConfirmDialog>
    </div>
  );
}

function Total({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-line bg-panel px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">{value.toLocaleString('en-IN')}</p>
    </div>
  );
}

function HiddenTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-1.5 py-0.5 text-[10px] font-medium text-muted">
      <EyeOff className="size-3" /> Hidden
    </span>
  );
}

interface FormValues {
  name: string;
  slug: string;
  parentId: string;
  template: string;
  description: string;
  isActive: boolean;
}

function CategoryDrawer({
  state,
  tree,
  onClose,
}: {
  state: NonNullable<DrawerState>;
  tree: CategoryNode[];
  onClose: () => void;
}) {
  const toast = useToast();
  const [create, createState] = useCreateCategoryMutation();
  const [update, updateState] = useUpdateCategoryMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const editing = state.mode === 'edit' ? state.node : null;
  const [slugTouched, setSlugTouched] = useState(!!editing);

  const form = useForm<FormValues>({
    defaultValues: editing
      ? {
          name: editing.name,
          slug: editing.slug,
          parentId: editing.parentId ?? '',
          template: editing.template ?? '',
          description: editing.description ?? '',
          isActive: editing.isActive,
        }
      : {
          name: '',
          slug: '',
          parentId: state.mode === 'create' ? (state.parent?.id ?? '') : '',
          template: '',
          description: '',
          isActive: true,
        },
  });
  const { register, handleSubmit, setValue, setError, control, formState } = form;

  const [name, parentId, isActive, template, slug] = useWatch({
    control,
    name: ['name', 'parentId', 'isActive', 'template', 'slug'],
  });
  useEffect(() => {
    if (!slugTouched) setValue('slug', slugify(name ?? ''));
  }, [name, slugTouched, setValue]);

  const parent = tree.find((t) => t.id === parentId);
  const hasChildren = (editing?.children.length ?? 0) > 0;
  const saving = createState.isLoading || updateState.isLoading;

  const submit = handleSubmit(async (v) => {
    setFormError(null);
    const body: CategoryInput = {
      name: v.name,
      slug: v.slug || undefined,
      parentId: v.parentId || null,
      template: v.parentId ? null : ((v.template || null) as CategoryTemplate | null),
      description: v.description,
      isActive: v.isActive,
    };
    const parsed = categoryInputSchema.safeParse(body);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        setError(String(issue.path[0] ?? 'name') as keyof FormValues, { message: issue.message });
      }
      return;
    }
    const res = editing ? await update({ id: editing.id, ...body }) : await create(body);
    if ('error' in res) {
      if (!applyFieldErrors(res.error, setError)) setFormError(errorMessage(res.error));
      return;
    }
    toast(editing ? 'Category updated' : `${v.name} added`);
    onClose();
  });

  return (
    <Drawer
      open
      onClose={onClose}
      title={
        editing
          ? `Edit ${editing.name}`
          : parent
            ? `New subcategory in ${parent.name}`
            : 'New category'
      }
      description={editing ? undefined : 'Shoppers browse the store by these.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={saving} onClick={() => void submit()}>
            {editing ? 'Save changes' : 'Create category'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <FormAlert message={formError} />
        <TextField
          label="Name"
          placeholder="e.g. Party dresses"
          error={formState.errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="URL handle"
          hint={`Store link: /c/${slug || 'handle'}`}
          error={formState.errors.slug?.message}
          {...register('slug', { onChange: () => setSlugTouched(true) })}
        />
        <SelectField
          label="Parent"
          disabled={hasChildren}
          hint={hasChildren ? 'Has its own subcategories, so it stays a department.' : undefined}
          error={formState.errors.parentId?.message}
          {...register('parentId')}
        >
          <option value="">None (top-level department)</option>
          {tree
            .filter((t) => t.id !== editing?.id)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </SelectField>

        {parentId ? (
          <div className="rounded-lg bg-canvas px-3 py-2.5 text-[13px] text-muted">
            Uses the{' '}
            <b className="font-medium text-ink">
              {parent ? TEMPLATE_CONFIG[parent.effectiveTemplate].label : ''}
            </b>{' '}
            template from {parent?.name}.
          </div>
        ) : (
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">Product template</legend>
            <p className="mb-2.5 text-xs text-muted">
              Decides the size options and details asked for when adding products.
            </p>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORY_TEMPLATES.map((t) => {
                const on = (template || 'general') === t;
                return (
                  <label
                    key={t}
                    className={cn(
                      'relative cursor-pointer rounded-xl border p-3 transition-all duration-150',
                      on
                        ? 'border-brand-500 bg-brand-50/60 ring-4 ring-brand-500/10'
                        : 'border-line hover:border-ink/20',
                    )}
                  >
                    <input
                      type="radio"
                      value={t}
                      {...register('template')}
                      checked={on}
                      onChange={() => setValue('template', t, { shouldDirty: true })}
                      className="sr-only"
                    />
                    <span
                      className={cn(
                        'mb-2 block h-1.5 w-8 rounded-full bg-gradient-to-r',
                        TEMPLATE_TINT[t],
                      )}
                    />
                    <span className="block text-sm font-medium">{TEMPLATE_CONFIG[t].label}</span>
                    <span className="block text-xs text-muted">
                      {TEMPLATE_CONFIG[t].optionLabel}
                      {TEMPLATE_CONFIG[t].usesColour ? ' + colour' : ''}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        <TextAreaField
          label="Description"
          rows={3}
          placeholder="Optional. Shown at the top of the category page."
          {...register('description')}
        />

        <div className="flex items-center justify-between gap-4 rounded-xl border border-line p-3.5">
          <div>
            <p className="text-sm font-medium">Visible on the store</p>
            <p className="text-xs text-muted">Hide it while you set it up.</p>
          </div>
          <Switch
            checked={!!isActive}
            onChange={(v) => setValue('isActive', v, { shouldDirty: true })}
            label="Visible on the store"
          />
        </div>
      </form>
    </Drawer>
  );
}
