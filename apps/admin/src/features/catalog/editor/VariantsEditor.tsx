import { useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { ChevronDown, Plus, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { discountPercent, formatINR, type TemplateConfig } from '@avenzo/shared';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { cn } from '@/lib/cn';
import { emptyVariant, parseRupees, skuPrefix, suggestSku, type ProductFormValues } from './form';

const cell =
  'h-9 w-full rounded-md border bg-panel px-2.5 text-sm outline-none transition-[border-color,box-shadow] focus:ring-4 disabled:bg-canvas';
const ok = 'border-line hover:border-ink/20 focus:border-brand-500 focus:ring-brand-500/15';
const bad = 'border-danger focus:ring-danger/10';

const SWATCHES: { name: string; hex: string }[] = [
  { name: 'Black', hex: '#1b1b1f' },
  { name: 'White', hex: '#f5f3ef' },
  { name: 'Navy', hex: '#1f2a4d' },
  { name: 'Emerald', hex: '#14684f' },
  { name: 'Wine', hex: '#6d1f3a' },
  { name: 'Blush', hex: '#e8b4b8' },
  { name: 'Mustard', hex: '#d39b1b' },
  { name: 'Silver', hex: '#c0c4cc' },
  { name: 'Gold', hex: '#c9a14a' },
];

export function VariantsEditor({
  config,
  disabled,
}: {
  config: TemplateConfig;
  disabled?: boolean;
}) {
  const { control, register, getValues, setValue, clearErrors, formState } =
    useFormContext<ProductFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: 'variants' });
  const rows = useWatch({ control, name: 'variants' });
  const [open, setOpen] = useState<number | null>(null);
  const [genOpen, setGenOpen] = useState(false);
  const errs = formState.errors.variants;

  const prefix = () => skuPrefix(getValues('name'), getValues('brand'));

  return (
    <div>
      {!disabled && (
        <Generator
          config={config}
          open={genOpen}
          onToggle={() => setGenOpen((o) => !o)}
          onGenerate={(combos, base) => {
            const existing = getValues('variants');
            const key = (o: string, c: string) =>
              `${o.trim().toLowerCase()}|${c.trim().toLowerCase()}`;
            const have = new Set(existing.map((v) => key(v.option, v.color)));
            // A single blank starter row is replaced rather than kept.
            const blankOnly =
              existing.length === 1 &&
              !existing[0]!.sku &&
              !existing[0]!.option &&
              !existing[0]!.price;
            const fresh = combos
              .filter((c) => blankOnly || !have.has(key(c.option, c.color)))
              .map((c) =>
                emptyVariant({
                  option: c.option,
                  color: c.color,
                  colorHex: c.hex,
                  sku: suggestSku(prefix(), c.option, c.color),
                  price: base.price,
                  mrp: base.mrp,
                  stock: base.stock || '0',
                }),
              );
            if (blankOnly) setValue('variants', fresh, { shouldDirty: true });
            else append(fresh);
            clearErrors('variants');
            setGenOpen(false);
            return fresh.length;
          }}
        />
      )}

      <div className="hidden grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_5.5rem_5.5rem_4rem_2.5rem_2rem] gap-2 px-1 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted lg:grid">
        <span>
          {config.optionLabel}
          {config.usesColour && ' · Colour'}
        </span>
        <span>SKU</span>
        <span>Price</span>
        <span>MRP</span>
        <span>Stock</span>
        <span className="text-center">On</span>
        <span />
      </div>

      <ul className="space-y-2">
        {fields.map((f, i) => {
          const row = rows?.[i];
          const e = errs?.[i];
          const price = parseRupees(row?.price ?? '');
          const mrp = parseRupees(row?.mrp ?? '');
          const cost = parseRupees(row?.cost ?? '');
          const off = !Number.isNaN(price) && !Number.isNaN(mrp) ? discountPercent(price, mrp) : 0;
          const margin =
            !Number.isNaN(price) && !Number.isNaN(cost) && price > 0
              ? Math.round(((price - cost) / price) * 100)
              : null;
          const expanded = open === i;
          return (
            <li
              key={f.id}
              className={cn(
                'rounded-xl border bg-panel p-2 transition-[border-color,box-shadow,opacity] duration-200 animate-[pop-in_200ms_cubic-bezier(0.22,1,0.36,1)]',
                expanded ? 'border-brand-200 shadow-sm shadow-brand-900/5' : 'border-line',
                row && !row.isActive && 'opacity-60',
              )}
            >
              <div className="grid grid-cols-4 gap-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_5.5rem_5.5rem_4rem_2.5rem_2rem] lg:items-start">
                <div className="col-span-4 flex gap-1.5 lg:col-span-1">
                  <input
                    {...register(`variants.${i}.option`)}
                    disabled={disabled}
                    placeholder={config.optionLabel}
                    aria-label={`${config.optionLabel} for variant ${i + 1}`}
                    list="variant-options"
                    className={cn(
                      cell,
                      ok,
                      config.usesColour ? 'w-24! shrink-0 lg:w-16!' : 'min-w-0',
                    )}
                  />
                  {config.usesColour && (
                    <div className="relative min-w-0 flex-1">
                      <label
                        className="absolute left-1.5 top-1.5 size-6 cursor-pointer overflow-hidden rounded-full ring-1 ring-ink/15"
                        style={{
                          background:
                            row?.colorHex ||
                            'conic-gradient(#f87171,#facc15,#4ade80,#60a5fa,#c084fc,#f87171)',
                        }}
                        title="Pick swatch colour"
                      >
                        <input
                          type="color"
                          value={row?.colorHex || '#888888'}
                          disabled={disabled}
                          onChange={(ev) =>
                            setValue(`variants.${i}.colorHex`, ev.target.value, {
                              shouldDirty: true,
                            })
                          }
                          className="absolute inset-0 cursor-pointer opacity-0"
                          aria-label={`Swatch colour for variant ${i + 1}`}
                        />
                      </label>
                      <input
                        {...register(`variants.${i}.color`)}
                        disabled={disabled}
                        placeholder="Colour"
                        aria-label={`Colour name for variant ${i + 1}`}
                        className={cn(cell, ok, 'pl-9')}
                      />
                    </div>
                  )}
                </div>
                <Cell error={e?.sku?.message} className="col-span-4 lg:col-span-1">
                  <input
                    {...register(`variants.${i}.sku`, {
                      setValueAs: (v: string) => v.toUpperCase(),
                    })}
                    disabled={disabled}
                    placeholder="SKU"
                    aria-label={`SKU for variant ${i + 1}`}
                    aria-invalid={!!e?.sku || undefined}
                    className={cn(cell, e?.sku ? bad : ok, 'font-mono text-[13px] uppercase')}
                  />
                </Cell>
                <Cell error={e?.price?.message} className="col-span-2 lg:col-span-1">
                  <Money
                    {...register(`variants.${i}.price`)}
                    disabled={disabled}
                    label={`Price for variant ${i + 1}`}
                    invalid={!!e?.price}
                  />
                </Cell>
                <Cell
                  className="col-span-2 lg:col-span-1"
                  error={e?.mrp?.message}
                  hint={off > 0 ? `${off}% off` : undefined}
                >
                  <Money
                    {...register(`variants.${i}.mrp`)}
                    disabled={disabled}
                    label={`MRP for variant ${i + 1}`}
                    invalid={!!e?.mrp}
                  />
                </Cell>
                <Cell error={e?.stock?.message} className="col-span-2 lg:col-span-1">
                  <input
                    {...register(`variants.${i}.stock`)}
                    disabled={disabled}
                    inputMode="numeric"
                    aria-label={`Stock for variant ${i + 1}`}
                    className={cn(cell, e?.stock ? bad : ok, 'tabular-nums')}
                  />
                </Cell>
                <div className="flex h-9 items-center lg:justify-center">
                  <Switch
                    size="sm"
                    checked={row?.isActive ?? true}
                    disabled={disabled}
                    onChange={(v) => setValue(`variants.${i}.isActive`, v, { shouldDirty: true })}
                    label={`Sell variant ${i + 1}`}
                  />
                </div>
                <div className="flex h-9 items-center justify-end gap-0.5 lg:justify-center">
                  <button
                    type="button"
                    onClick={() => setOpen(expanded ? null : i)}
                    className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-ink lg:hidden"
                    aria-label="More fields"
                  >
                    <ChevronDown
                      className={cn('size-4 transition-transform', expanded && 'rotate-180')}
                    />
                  </button>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => {
                        if (fields.length > 1) remove(i);
                      }}
                      disabled={fields.length === 1}
                      className="grid size-8 place-items-center rounded-md text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-muted"
                      aria-label={`Remove variant ${i + 1}`}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(expanded ? null : i)}
                className="mt-1 hidden items-center gap-1 px-1 text-[12px] text-muted hover:text-ink lg:inline-flex"
              >
                <ChevronDown
                  className={cn('size-3.5 transition-transform', expanded && 'rotate-180')}
                />
                {expanded ? 'Fewer details' : 'Cost & low-stock alert'}
                {!expanded && margin !== null && (
                  <span className="ml-1 text-success">· {margin}% margin</span>
                )}
              </button>

              <div
                className={cn(
                  'grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
                  expanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
                )}
              >
                <div className="overflow-hidden">
                  <div className="grid grid-cols-2 gap-3 px-1 pb-1 pt-3 sm:grid-cols-4">
                    <Labeled label="Cost price" error={e?.cost?.message}>
                      <Money
                        {...register(`variants.${i}.cost`)}
                        disabled={disabled}
                        label="Cost price"
                        invalid={!!e?.cost}
                      />
                    </Labeled>
                    <Labeled label="Alert when stock ≤" error={e?.low?.message}>
                      <input
                        {...register(`variants.${i}.low`)}
                        disabled={disabled}
                        inputMode="numeric"
                        className={cn(cell, ok, 'tabular-nums')}
                      />
                    </Labeled>
                    <div className="col-span-2 flex items-end gap-4 pb-1.5 text-xs text-muted">
                      {margin !== null && (
                        <span>
                          Margin{' '}
                          <b
                            className={cn(
                              'font-semibold',
                              margin >= 0 ? 'text-success' : 'text-danger',
                            )}
                          >
                            {margin}%
                          </b>{' '}
                          ({formatINR(price - cost)} a unit)
                        </span>
                      )}
                      {!!row?.reserved && <span>{row.reserved} held by unpaid orders</span>}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <datalist id="variant-options">
        {config.optionSuggestions.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>

      {typeof errs?.message === 'string' && (
        <p className="mt-2 text-xs text-danger">{errs.message}</p>
      )}
      {typeof errs?.root?.message === 'string' && (
        <p className="mt-2 text-xs text-danger">{errs.root.message}</p>
      )}

      {!disabled && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const last = getValues('variants').at(-1);
              append(
                emptyVariant({
                  price: last?.price ?? '',
                  mrp: last?.mrp ?? '',
                  color: last?.color ?? '',
                  colorHex: last?.colorHex ?? '',
                }),
              );
            }}
          >
            <Plus className="size-4" /> Add variant
          </Button>
          {fields.length > 1 && <ApplyAll />}
        </div>
      )}
    </div>
  );
}

/** Set one value on every variant at once. */
function ApplyAll() {
  const { getValues, setValue } = useFormContext<ProductFormValues>();
  const [field, setField] = useState<'price' | 'mrp' | 'stock'>('price');
  const [value, setVal] = useState('');
  const apply = () => {
    if (!value.trim()) return;
    getValues('variants').forEach((_, i) =>
      setValue(`variants.${i}.${field}`, value.trim(), { shouldDirty: true }),
    );
    setVal('');
  };
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted">
      <span>Set every</span>
      <select
        value={field}
        onChange={(e) => setField(e.target.value as typeof field)}
        className="h-8 rounded-md border border-line bg-panel px-2 text-xs text-ink"
      >
        <option value="price">price</option>
        <option value="mrp">MRP</option>
        <option value="stock">stock</option>
      </select>
      <span>to</span>
      <input
        value={value}
        onChange={(e) => setVal(e.target.value)}
        inputMode="decimal"
        className="h-8 w-20 rounded-md border border-line bg-panel px-2 text-xs text-ink tabular-nums"
        aria-label="Value for every variant"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            apply();
          }
        }}
      />
      <Button size="sm" variant="secondary" onClick={apply}>
        Apply
      </Button>
    </div>
  );
}

interface Combo {
  option: string;
  color: string;
  hex: string;
}

function Generator({
  config,
  open,
  onToggle,
  onGenerate,
}: {
  config: TemplateConfig;
  open: boolean;
  onToggle: () => void;
  onGenerate: (combos: Combo[], base: { price: string; mrp: string; stock: string }) => number;
}) {
  const [options, setOptions] = useState<string[]>([]);
  const [custom, setCustom] = useState('');
  const [colours, setColours] = useState<{ name: string; hex: string }[]>([]);
  const [price, setPrice] = useState('');
  const [mrp, setMrp] = useState('');
  const [stock, setStock] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const toggle = (o: string) =>
    setOptions((all) => (all.includes(o) ? all.filter((x) => x !== o) : [...all, o]));
  const opts = options.length ? options : [''];
  const cols = config.usesColour && colours.length ? colours : [{ name: '', hex: '' }];
  const combos: Combo[] = opts.flatMap((o) =>
    cols.map((c) => ({ option: o, color: c.name, hex: c.hex })),
  );
  const count = options.length || colours.length ? combos.length : 0;

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          'group flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
          open
            ? 'border-brand-200 bg-brand-50/60'
            : 'border-dashed border-brand-200 hover:bg-brand-50/40',
        )}
      >
        <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm shadow-brand-900/20">
          <Wand2 className="size-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-medium">Quick variant builder</span>
          <span className="block text-xs text-muted">
            Pick {config.optionLabel.toLowerCase()}s{config.usesColour ? ' and colours' : ''}, and
            we create every combination with SKUs.
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-4 text-muted transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </button>
      {done && !open && (
        <p className="mt-2 text-xs text-success animate-[fade-in_150ms_ease-out]">{done}</p>
      )}

      <div
        className={cn(
          'grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div className="overflow-hidden">
          <div className="space-y-4 px-1 pt-4">
            <div>
              <p className="mb-2 text-[13px] font-medium">{config.optionLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                {[...new Set([...config.optionSuggestions, ...options])].map((o) => {
                  const on = options.includes(o);
                  return (
                    <button
                      key={o}
                      type="button"
                      onClick={() => toggle(o)}
                      aria-pressed={on}
                      className={cn(
                        'h-8 rounded-full border px-3 text-[13px] transition-all duration-150 active:scale-95',
                        on
                          ? 'border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-900/20'
                          : 'border-line bg-panel hover:border-brand-300',
                      )}
                    >
                      {o}
                    </button>
                  );
                })}
                <span className="inline-flex items-center">
                  <input
                    value={custom}
                    onChange={(e) => setCustom(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const v = custom.trim();
                        if (v && !options.includes(v)) setOptions((a) => [...a, v]);
                        setCustom('');
                      }
                    }}
                    placeholder="Other + Enter"
                    className="h-8 w-28 rounded-full border border-dashed border-line bg-panel px-3 text-[13px] outline-none focus:border-brand-500"
                  />
                </span>
              </div>
            </div>

            {config.usesColour && (
              <div>
                <p className="mb-2 text-[13px] font-medium">Colours</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {colours.map((c) => (
                    <span
                      key={c.name}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-panel pl-1.5 pr-1 text-[13px] animate-[pop-in_150ms_ease-out]"
                    >
                      <span
                        className="size-5 rounded-full ring-1 ring-ink/10"
                        style={{ background: c.hex }}
                      />
                      {c.name}
                      <button
                        type="button"
                        onClick={() => setColours((a) => a.filter((x) => x.name !== c.name))}
                        className="grid size-5 place-items-center rounded-full text-muted hover:bg-canvas hover:text-ink"
                        aria-label={`Remove ${c.name}`}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                  {SWATCHES.filter((s) => !colours.some((c) => c.name === s.name)).map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      title={s.name}
                      aria-label={`Add ${s.name}`}
                      onClick={() => setColours((a) => [...a, s])}
                      className="size-7 rounded-full ring-1 ring-ink/10 transition-transform duration-150 hover:scale-110 active:scale-95"
                      style={{ background: s.hex }}
                    />
                  ))}
                  <CustomColour
                    onAdd={(c) =>
                      !colours.some((x) => x.name.toLowerCase() === c.name.toLowerCase()) &&
                      setColours((a) => [...a, c])
                    }
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 sm:max-w-md">
              <Labeled label="Price">
                <Money
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  label="Base price"
                />
              </Labeled>
              <Labeled label="MRP">
                <Money value={mrp} onChange={(e) => setMrp(e.target.value)} label="Base MRP" />
              </Labeled>
              <Labeled label="Stock each">
                <input
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  inputMode="numeric"
                  className={cn(cell, ok)}
                />
              </Labeled>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
              <p className="text-xs text-muted">
                {count > 0 ? (
                  <>
                    <Sparkles className="mr-1 inline size-3.5 text-accent-500" />
                    {count} {count === 1 ? 'combination' : 'combinations'}. Existing ones are kept.
                  </>
                ) : (
                  `Choose at least one ${config.optionLabel.toLowerCase()}${config.usesColour ? ' or colour' : ''}.`
                )}
              </p>
              <Button
                size="sm"
                disabled={count === 0}
                onClick={() => {
                  const n = onGenerate(combos, { price, mrp, stock });
                  setDone(
                    n === 0
                      ? 'All of those variants already exist.'
                      : `Added ${n} ${n === 1 ? 'variant' : 'variants'}. Check the SKUs and prices below.`,
                  );
                  setOptions([]);
                  setColours([]);
                }}
              >
                Create variants
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomColour({ onAdd }: { onAdd: (c: { name: string; hex: string }) => void }) {
  const [name, setName] = useState('');
  const [hex, setHex] = useState('#6a3a93');
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-line bg-panel pl-1 pr-1">
      <label
        className="relative size-6 cursor-pointer overflow-hidden rounded-full ring-1 ring-ink/10"
        style={{ background: hex }}
      >
        <input
          type="color"
          value={hex}
          onChange={(e) => setHex(e.target.value)}
          className="absolute inset-0 opacity-0"
          aria-label="Custom colour"
        />
      </label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (name.trim()) onAdd({ name: name.trim(), hex });
            setName('');
          }
        }}
        placeholder="Name + Enter"
        className="h-6 w-24 bg-transparent text-[13px] outline-none"
      />
    </span>
  );
}

function Money({
  label,
  invalid,
  ...rest
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  invalid?: boolean;
  ref?: React.Ref<HTMLInputElement>;
}) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-2.5 grid place-items-center text-xs text-muted">
        ₹
      </span>
      <input
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cn(cell, invalid ? bad : ok, 'pl-6 tabular-nums')}
        {...rest}
      />
    </div>
  );
}

function Cell({
  error,
  hint,
  className,
  children,
}: {
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      {children}
      {error ? (
        <p className="mt-1 text-[11px] leading-tight text-danger">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] font-medium leading-tight text-success">{hint}</p>
      ) : null}
    </div>
  );
}

function Labeled({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      {children}
      {error && <span className="mt-1 block text-[11px] text-danger">{error}</span>}
    </label>
  );
}
