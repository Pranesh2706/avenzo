import { useRef, useState, type DragEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  RotateCw,
  Star,
  Trash2,
  TriangleAlert,
  UploadCloud,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { uploadImage } from '../upload';
import type { ImageItem } from './form';

const MAX_IMAGES = 12;
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

interface Props {
  images: ImageItem[];
  onChange: (update: (prev: ImageItem[]) => ImageItem[]) => void;
  error?: string;
  disabled?: boolean;
  productName: string;
}

/**
 * Photo manager: drop or pick files, watch them upload, drag to reorder.
 * The first photo is the cover shown in listings.
 */
export function MediaManager({ images, onChange, error, disabled, productName }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const patch = (key: string, p: Partial<ImageItem>) =>
    onChange((all) => all.map((i) => (i.key === key ? { ...i, ...p } : i)));

  const start = (key: string, file: File) => {
    patch(key, { progress: 0, error: undefined });
    uploadImage(file, (pct) => patch(key, { progress: pct }))
      .then((res) => {
        patch(key, {
          url: res.url,
          publicId: res.publicId,
          width: res.width,
          height: res.height,
          progress: undefined,
          file: undefined,
        });
      })
      .catch((e: Error) => patch(key, { error: e.message, progress: undefined }));
  };

  const add = (list: FileList | File[]) => {
    setNotice(null);
    const room = MAX_IMAGES - images.length;
    const picked = Array.from(list);
    const ok = picked
      .filter((f) => TYPES.includes(f.type) && f.size <= MAX_BYTES)
      .slice(0, Math.max(room, 0));
    const rejected = picked.length - ok.length;
    if (rejected > 0) {
      setNotice(
        room <= 0 || picked.length > room
          ? `Up to ${MAX_IMAGES} photos per product. Some files were skipped.`
          : 'Some files were skipped. Use JPG, PNG, WebP or AVIF under 5 MB.',
      );
    }
    const items: ImageItem[] = ok.map((f) => ({
      key: crypto.randomUUID(),
      url: '',
      alt: '',
      preview: URL.createObjectURL(f),
      progress: 0,
      file: f,
    }));
    onChange((all) => [...all, ...items]);
    items.forEach((it, i) => start(it.key, ok[i]!));
  };

  const move = (from: number, to: number) =>
    onChange((all) => {
      if (to < 0 || to >= all.length || from === to) return all;
      const next = [...all];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it!);
      return next;
    });

  const remove = (key: string) => {
    if (selected === key) setSelected(null);
    onChange((all) => all.filter((i) => i.key !== key));
  };

  const onDropZone = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (disabled) return;
    if (e.dataTransfer.files.length) add(e.dataTransfer.files);
  };

  const sel = images.find((i) => i.key === selected);

  return (
    <div>
      <div
        onDragOver={(e) => {
          if (dragKey || disabled) return;
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDropZone}
        className={cn(
          images.length === 0 ? 'grid grid-cols-1' : 'grid grid-cols-3 gap-3 sm:grid-cols-4',
        )}
      >
        {images.map((img, idx) => (
          <div
            key={img.key}
            draggable={!disabled && !img.progress}
            onDragStart={(e) => {
              setDragKey(img.key);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragEnd={() => setDragKey(null)}
            onDragOver={(e) => {
              if (!dragKey || dragKey === img.key) return;
              e.preventDefault();
              const from = images.findIndex((i) => i.key === dragKey);
              move(from, idx);
            }}
            onClick={() => setSelected(img.key === selected ? null : img.key)}
            className={cn(
              'group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-xl bg-canvas ring-1 ring-line transition-[box-shadow,transform,opacity] duration-200 animate-[pop-in_220ms_cubic-bezier(0.22,1,0.36,1)]',
              idx === 0 && 'col-span-2 row-span-2',
              dragKey === img.key && 'scale-[0.97] opacity-50',
              selected === img.key && 'ring-2 ring-brand-500',
              img.error && 'ring-danger/40',
            )}
          >
            <img
              src={img.preview ?? img.url}
              alt={img.alt || `${productName || 'Product'} photo ${idx + 1}`}
              draggable={false}
              className={cn(
                'size-full object-cover transition-[filter,transform] duration-500 group-hover:scale-[1.03]',
                img.progress !== undefined && 'blur-[1px] brightness-90',
              )}
            />
            {idx === 0 && (
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
                <Star className="size-3 fill-accent-400 text-accent-400" /> Cover
              </span>
            )}
            {img.progress !== undefined && (
              <div className="absolute inset-x-3 bottom-3">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/50">
                  <div
                    className="h-full rounded-full bg-white transition-[width] duration-200"
                    style={{ width: `${img.progress}%` }}
                  />
                </div>
                <p className="mt-1 text-center text-[11px] font-medium text-white drop-shadow">
                  {img.progress < 100 ? `Uploading ${img.progress}%` : 'Processing…'}
                </p>
              </div>
            )}
            {img.error && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/85 p-3 text-center">
                <TriangleAlert className="size-5 text-danger" />
                <p className="text-xs text-danger">{img.error}</p>
                {img.file && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      start(img.key, img.file!);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                  >
                    <RotateCw className="size-3" /> Retry
                  </button>
                )}
              </div>
            )}
            {!disabled && img.progress === undefined && (
              <div className="absolute inset-x-2 bottom-2 flex justify-end gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
                {idx > 0 && (
                  <TileButton label="Make cover" onClick={() => move(idx, 0)}>
                    <Star className="size-3.5" />
                  </TileButton>
                )}
                {idx > 0 && (
                  <TileButton label="Move earlier" onClick={() => move(idx, idx - 1)}>
                    <ArrowLeft className="size-3.5" />
                  </TileButton>
                )}
                {idx < images.length - 1 && (
                  <TileButton label="Move later" onClick={() => move(idx, idx + 1)}>
                    <ArrowRight className="size-3.5" />
                  </TileButton>
                )}
                <TileButton label="Remove photo" danger onClick={() => remove(img.key)}>
                  <Trash2 className="size-3.5" />
                </TileButton>
              </div>
            )}
          </div>
        ))}

        {images.length < MAX_IMAGES && !disabled && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={cn(
              'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-colors duration-150',
              images.length === 0 ? 'py-12' : 'aspect-[4/5]',
              over
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-line text-muted hover:border-brand-300 hover:bg-brand-50/40 hover:text-brand-700',
            )}
          >
            {images.length === 0 ? (
              <>
                <span
                  className={cn(
                    'grid size-12 place-items-center rounded-full bg-brand-50 text-brand-600 transition-transform duration-300',
                    over && 'scale-110 -translate-y-0.5',
                  )}
                >
                  <UploadCloud className="size-5" />
                </span>
                <span className="text-sm font-medium text-ink">
                  Drop photos here or{' '}
                  <span className="text-brand-700 underline underline-offset-2">browse</span>
                </span>
                <span className="text-xs">
                  JPG, PNG, WebP or AVIF · up to 5 MB each · at least 200 × 200
                </span>
              </>
            ) : (
              <>
                <ImagePlus className="size-5" />
                <span className="text-xs font-medium">Add photos</span>
              </>
            )}
          </button>
        )}
      </div>

      <input
        ref={input}
        type="file"
        accept={TYPES.join(',')}
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) add(e.target.files);
          e.target.value = '';
        }}
      />

      {sel && !disabled && (
        <div className="mt-3 flex items-center gap-3 rounded-lg bg-canvas p-2.5 animate-[fade-in_150ms_ease-out]">
          <img src={sel.preview ?? sel.url} alt="" className="size-10 rounded-md object-cover" />
          <label className="flex-1">
            <span className="sr-only">Describe this photo</span>
            <input
              value={sel.alt}
              onChange={(e) => patch(sel.key, { alt: e.target.value.slice(0, 160) })}
              placeholder="Describe this photo for screen readers, e.g. “Front view, emerald green”"
              className="h-9 w-full rounded-md border border-line bg-panel px-3 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
            />
          </label>
        </div>
      )}

      {(notice || error) && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error ?? notice}
        </p>
      )}
      {images.length > 0 && !error && !notice && (
        <p className="mt-2 text-xs text-muted">
          Drag to reorder. Click a photo to add a description. {images.length}/{MAX_IMAGES}
        </p>
      )}
    </div>
  );
}

function TileButton({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        'grid size-7 place-items-center rounded-md bg-white/90 text-ink shadow-sm backdrop-blur transition-colors',
        danger ? 'hover:bg-danger hover:text-white' : 'hover:bg-white',
      )}
    >
      {children}
    </button>
  );
}
