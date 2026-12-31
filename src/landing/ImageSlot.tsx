/**
 * Slot gambar. Taruh file di `src/landing/images/` dengan nama yang sama dengan
 * `name` (mis. hero.webp) dan gambar otomatis terpasang.
 */
const files = import.meta.glob('./images/*.{jpg,jpeg,png,webp,avif}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const byName = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url]),
);

export const hasImage = (name: string) => name in byName;

export function ImageSlot({
  name,
  src,
  tone = '',
  className = '',
  priority = false,
}: {
  name: string;
  src?: string;
  size: string;
  tone?: string;
  label?: string;
  className?: string;
  priority?: boolean;
}) {
  const url = src ?? byName[name];
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${tone ? `bg-linear-to-b ${tone}` : ''} ${className}`}>
      {url && (
        <img
          src={url}
          alt=""
          loading="eager"
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          referrerPolicy="no-referrer"
          className="size-full object-cover"
        />
      )}
    </div>
  );
}
