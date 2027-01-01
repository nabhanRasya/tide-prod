import React from 'react';

// Tide theme tokens backed by CSS custom properties so dark mode & pastel palettes switch cleanly app-wide.
export const C = {
  paper: 'var(--c-paper)',
  card: 'var(--c-card)',
  muted: 'var(--c-surface-muted)',
  ink: 'var(--c-ink)',
  soft: 'var(--c-soft)',
  stroke: 'var(--c-stroke)',
  dot: 'var(--c-dot)',
  line: 'var(--c-line)',
  berry: 'var(--c-berry)',
  berryHover: 'var(--c-berry-hover)',
  onBerry: 'var(--c-on-berry)',
  blush: 'var(--c-blush)',
  mint: 'var(--c-mint)',
  leaf: 'var(--c-leaf)',
  sun: 'var(--c-sun)',
  amberInk: 'var(--c-amber-ink)',
  lilac: 'var(--c-lilac)',
  shadow: 'var(--c-shadow)',
  violet: 'var(--c-violet)',
  peach: 'var(--c-peach)',
  sky: 'var(--c-sky)',
  danger: 'var(--c-danger)',
};

export const THEME_CACHE_KEY = 'tide_theme_v1';

export const THEME_PALETTE_META = [
  {id: 'lilac', label: 'Netral', swatch: 'linear-gradient(135deg, #24211D 0%, #BDB8AD 100%)', lightPaper: '#F6F5F2', darkPaper: '#131211'},
] as const;

export function applyAppTheme(_palette: string = 'lilac', mode: string = 'light') {
  if (typeof document === 'undefined') return;
  const safeMode = mode === 'dark' ? 'dark' : 'light';
  const meta = THEME_PALETTE_META[0];
  document.documentElement.dataset.theme = safeMode;
  document.documentElement.dataset.palette = 'lilac';
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', safeMode === 'dark' ? meta.darkPaper : meta.lightPaper);
  }
  try {
    window.localStorage.setItem(THEME_CACHE_KEY, JSON.stringify({palette: 'lilac', mode: safeMode}));
  } catch {
    // Abaikan jika localStorage penuh / tidak tersedia.
  }
}

export function readCachedTheme(): {palette: 'lilac'; mode: 'light' | 'dark'} {
  try {
    const raw = window.localStorage.getItem(THEME_CACHE_KEY);
    if (!raw) return {palette: 'lilac', mode: 'light'};
    const parsed = JSON.parse(raw);
    const mode = parsed?.mode === 'dark' ? 'dark' : 'light';
    return {palette: 'lilac', mode};
  } catch {
    return {palette: 'lilac', mode: 'light'};
  }
}

// Gradasi netral untuk data suasana hati (dari senang ke sedih), dipakai di halaman Riwayat.
export const MOOD_RAMP = {senang: '#6D685E', biasa: '#908B80', kesal: '#B1ADA6', sedih: '#CFCCC7'};

export const R = 22;
export const GAP = 16;

// Rounded surface behind cards, buttons and chips.
export const Rough = React.memo(function Rough({
  fill = 'none',
  stroke = C.line,
  radius = R,
  width = 1,
  shadow = 0,
  dashed = false,
}: {
  fill?: string;
  stroke?: string;
  radius?: number;
  width?: number;
  shadow?: number;
  dashed?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className="bk-surface"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        borderRadius: radius,
        background: fill === 'none' ? 'transparent' : fill,
        border: stroke === 'none' ? 'none' : `${width}px ${dashed ? 'dashed' : 'solid'} ${stroke}`,
        boxShadow:
          shadow > 0
            ? `0 ${Math.round(shadow * 2.5)}px ${Math.round(shadow * 7)}px -4px var(--c-drop-shadow)`
            : undefined,
      }}
    />
  );
});

export const RoughLine = React.memo(function RoughLine({
  color = C.line,
  opacity = 1,
  style,
}: {
  color?: string;
  opacity?: number;
  style?: React.CSSProperties;
}) {
  return (
    <div
      aria-hidden="true"
      style={{
        height: 1,
        width: '100%',
        pointerEvents: 'none',
        backgroundColor: color,
        opacity,
        ...style,
      }}
    />
  );
});

// Skala tipografi terkalibrasi agar hirarki antara caption, body, subjudul, dan judul terasa jelas dan nyaman dibaca.
function resolveTypeSize(size: number): number {
  if (size >= 38) return 34;
  if (size >= 32) return 28;
  if (size >= 26) return 24;
  if (size >= 22) return 20;
  if (size >= 19) return 18;
  if (size >= 17) return 15.5;
  if (size >= 15) return 14.5;
  if (size >= 13.5) return 13.5;
  return 12;
}

export function BText({
  children,
  size = 18,
  color = C.ink,
  title = false,
  tabular = false,
  weight,
  style,
  className = '',
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  title?: boolean;
  tabular?: boolean;
  weight?: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  const scaled = resolveTypeSize(size);
  const hasBaseSizeClass = /(?:^|\s)text-\[/.test(className);
  const resolvedWeight = weight ?? (title ? 700 : 500);
  return (
    <span
      className={`${title ? 'bk-title' : ''} ${tabular ? 'bk-tabular' : ''} ${className}`}
      style={{
        fontFamily: title ? 'var(--font-title)' : 'var(--font-body)',
        ...(hasBaseSizeClass ? null : {fontSize: scaled}),
        fontWeight: resolvedWeight,
        color,
        lineHeight: title ? 1.22 : 1.52,
        letterSpacing: title ? '-0.025em' : undefined,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

export const Sketch = React.memo(function Sketch({
  children,
  fill = C.card,
  stroke = C.line,
  style,
  className = '',
  pad = 20,
  lift = 2,
  radius = R,
}: {
  children: React.ReactNode;
  fill?: string;
  stroke?: string;
  style?: React.CSSProperties;
  className?: string;
  pad?: number;
  lift?: number;
  radius?: number;
}) {
  return (
    <div className={className} style={{position: 'relative', ...style}}>
      <Rough fill={fill} stroke={stroke} radius={radius} shadow={lift} />
      <div style={{position: 'relative', padding: pad}}>{children}</div>
    </div>
  );
});

export function Button({
  label,
  onPress,
  fill = C.card,
  color = C.ink,
  stroke,
  size = 'md',
  disabled = false,
  style,
  className = '',
  type = 'button',
}: {
  label: string;
  onPress?: () => void;
  fill?: string;
  color?: string;
  stroke?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  style?: React.CSSProperties;
  className?: string;
  type?: 'button' | 'submit';
}) {
  const padY = size === 'sm' ? 7 : size === 'lg' ? 12 : 9;
  const padX = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;
  const fontSize = size === 'sm' ? 15 : size === 'lg' ? 18 : 16.5;
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onPress}
      className={`bk-press ${className}`}
      style={{
        position: 'relative',
        background: 'transparent',
        border: 'none',
        padding: 0,
        minHeight: size === 'sm' ? 38 : size === 'lg' ? 48 : 42,
        display: 'inline-flex',
        alignItems: 'stretch',
        justifyContent: 'center',
        ...style,
      }}
    >
      <Rough
        fill={fill}
        stroke={fill === C.berry ? 'none' : (stroke ?? (fill === C.card ? C.line : 'none'))}
        radius={size === 'lg' ? 16 : 14}
        shadow={size === 'lg' ? 2.5 : 1.5}
      />
      <span
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          maxWidth: '100%',
          padding: `${padY}px ${padX}px`,
          whiteSpace: 'normal',
          textAlign: 'center',
          lineHeight: 1.25,
        }}
      >
        <BText
          size={fontSize}
          color={color}
          weight={700}
          className={size === 'sm' ? 'text-[13px] lg:text-[14px]' : size === 'lg' ? 'text-[15px] lg:text-[16px]' : 'text-[13.5px] lg:text-[14.5px]'}
          style={{lineHeight: 1.28}}
        >
          {label}
        </BText>
      </span>
    </button>
  );
}

export function Chip({
  label,
  on,
  fill = C.lilac,
  onPress,
}: {
  label: string;
  on?: boolean;
  fill?: string;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={!!on}
      onClick={onPress}
      className="bk-press"
      style={{
        position: 'relative',
        background: 'transparent',
        border: 'none',
        padding: 0,
        minHeight: 38,
        display: 'inline-flex',
        alignItems: 'center',
      }}
    >
      <Rough
        fill={on ? fill : C.card}
        stroke={on ? C.violet : C.line}
        width={on ? 1.5 : 1}
        radius={12}
        shadow={on ? 1 : 0}
      />
      <span
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 14px',
          whiteSpace: 'nowrap',
        }}
      >
        {on && <Glyph name="check" size={12} color={C.ink} width={3} />}
        <BText size={15.5} color={on ? C.ink : C.soft} weight={on ? 700 : 600}>
          {label}
        </BText>
      </span>
    </button>
  );
}

const GLYPHS: Record<string, string> = {
  trophy:
    'M10 6 H22 V12 C22 17 19 20 16 20 C13 20 10 17 10 12 Z M10 8 H6 C6 13 8 15 11 15 M22 8 H26 C26 13 24 15 21 15 M16 20 V25 M11 27 H21',
  back: 'M19 8 L11 16 L19 24',
  next: 'M13 8 L21 16 L13 24',
  renew:
    'M24 12 C22 8 19 7 16 7 C11 7 7 11 7 16 C7 21 11 25 16 25 C20 25 23 23 24.5 19 M25 6 V12.5 H18.5',
  send: 'M5 15 L27 6 L20 27 L15 18 Z M15 18 L27 6',
  lock: 'M9 15 H23 V26 H9 Z M12 15 V11 C12 5 20 5 20 11 V15 M16 19 V22',
  check: 'M7 17 L13 23 L25 9',
  trash: 'M8 10 H24 M12 10 V7 H20 V10 M10 10 L11 26 H21 L22 10 M14 14 V22 M18 14 V22',
  alert: 'M16 6 L28 26 H4 Z M16 13 V19 M16 23 h.1',
};

export function Glyph({
  name,
  size = 18,
  color = C.ink,
  width = 2.4,
}: {
  name: string;
  size?: number;
  color?: string;
  width?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{display: 'block', flexShrink: 0}}>
      <path
        d={GLYPHS[name]}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function IconButton({
  name,
  label,
  onPress,
  fill = C.card,
  color = C.ink,
  badge,
  size = 40,
  disabled = false,
}: {
  name: string;
  label: string;
  onPress: () => void;
  fill?: string;
  color?: string;
  badge?: number;
  size?: number;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={label}
      onClick={onPress}
      className="bk-press"
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        background: 'transparent',
        border: 'none',
        padding: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Rough fill={fill} stroke={fill === C.card ? C.line : 'none'} width={1} radius={13} shadow={1} />
      <span style={{position: 'relative', display: 'flex'}}>
        <Glyph name={name} size={Math.round(size * 0.45)} color={color} width={2.2} />
      </span>
      {badge !== undefined && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: -3,
            top: -3,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            padding: '0 4px',
            backgroundColor: C.berry,
            border: `1.5px solid ${C.card}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BText size={12} color={C.onBerry} weight={700} tabular style={{lineHeight: '14px'}}>
            {badge}
          </BText>
        </span>
      )}
    </button>
  );
}

const HEAD_ICONS: Record<string, string> = {
  mood: 'M16 4 a12 12 0 1 0 .1 0 M11 19 q5 5 10 0 M11.5 13 h.1 M20.5 13 h.1',
  drop: 'M16 4 C21 11 25 15 25 20 a9 9 0 0 1 -18 0 C7 15 11 11 16 4 Z',
  bolt: 'M18 3 L7 18 H15 L13 29 L25 13 H17 Z',
  star: 'M16 4 L19.5 12 L28 12.5 L21.5 18 L24 27 L16 22 L8 27 L10.500 18 L4 12.500 L12.500 12 Z',
  pen: 'M6 26 L8 19 L21 6 L26 11 L13 24 Z M18 9 L23 14',
};

export function Heading({
  children,
}: {
  icon?: keyof typeof HEAD_ICONS;
  tint?: string;
  children: React.ReactNode;
}) {
  return (
    <BText title size={20} weight={700} style={{display: 'block'}}>
      {children}
    </BText>
  );
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: Array<{id: T; label: string; filled?: boolean}>;
  value: T;
  onChange: (id: T) => void;
  label: string;
}) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState({left: false, right: false});

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => {
      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      const nextLeft = el.scrollLeft > 3;
      const nextRight = maxScroll - el.scrollLeft > 3;
      setEdges((prev) =>
        prev.left === nextLeft && prev.right === nextRight ? prev : {left: nextLeft, right: nextRight},
      );
    };
    measure();
    el.addEventListener('scroll', measure, {passive: true});
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(el);
    }
    window.addEventListener('resize', measure, {passive: true});
    return () => {
      el.removeEventListener('scroll', measure);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [items.length]);

  return (
    <div style={{position: 'relative', borderRadius: 15, background: C.lilac, overflow: 'hidden'}}>
      <div
        ref={scrollRef}
        role="tablist"
        aria-label={label}
        className="bk-scroll-x-clean"
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: 2,
          padding: 4,
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        {items.map((it) => {
          const on = it.id === value;
          return (
            <button
              key={it.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(it.id)}
              className="bk-press px-1.5 md:px-2 lg:px-3.5"
              style={{
                flex: '1 0 auto',
                minHeight: 36,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                border: 'none',
                borderRadius: 11,
                background: on ? C.card : 'transparent',
                boxShadow: on ? '0 1px 4px rgba(31, 29, 26, 0.08)' : 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <BText
                size={12.5}
                weight={on ? 700 : 600}
                color={on ? C.ink : C.soft}
                className="text-[12px] lg:text-[13.5px]"
                style={{whiteSpace: 'nowrap'}}
              >
                {it.label}
              </BText>
              {it.filled && (
                <span
                  aria-label="sudah diisi"
                  style={{width: 5, height: 5, borderRadius: 3, background: C.berry, flexShrink: 0}}
                />
              )}
            </button>
          );
        })}
      </div>
      <div
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: 26,
          background: `linear-gradient(90deg, ${C.lilac} 15%, transparent 100%)`,
          backdropFilter: 'blur(2px)',
          WebkitMaskImage: 'linear-gradient(90deg, #000 0%, transparent 100%)',
          maskImage: 'linear-gradient(90deg, #000 0%, transparent 100%)',
          opacity: edges.left ? 1 : 0,
          transition: 'opacity 180ms ease',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          bottom: 0,
          right: 0,
          width: 26,
          background: `linear-gradient(270deg, ${C.lilac} 15%, transparent 100%)`,
          backdropFilter: 'blur(2px)',
          WebkitMaskImage: 'linear-gradient(270deg, #000 0%, transparent 100%)',
          maskImage: 'linear-gradient(270deg, #000 0%, transparent 100%)',
          opacity: edges.right ? 1 : 0,
          transition: 'opacity 180ms ease',
        }}
      />
    </div>
  );
}

