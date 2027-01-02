import React, {useEffect, useId, useRef, useState} from 'react';
import {C} from './theme';

export const ShineBorder = React.memo(function ShineBorder({
  borderWidth = 1,
  duration = 14,
  shineColor = C.berry,
  className = '',
  style,
}: {
  borderWidth?: number;
  duration?: number;
  shineColor?: string | string[];
  className?: string;
  style?: React.CSSProperties;
}) {
  const colors = Array.isArray(shineColor) ? shineColor.join(',') : shineColor;

  return (
    <div
      aria-hidden="true"
      className={`mu-shine-border ${className}`}
      style={{
        '--mu-shine-width': `${borderWidth}px`,
        '--mu-shine-duration': `${duration}s`,
        backgroundImage: `radial-gradient(transparent, transparent, ${colors}, transparent, transparent)`,
        backgroundSize: '300% 300%',
        mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
        WebkitMaskComposite: 'xor',
        maskComposite: 'exclude',
        padding: 'var(--mu-shine-width)',
        ...style,
      } as React.CSSProperties}
    />
  );
});

/**
 * Animated conic border sheen inspired by Magic UI BorderBeam.
 * Theme-aware via CSS custom properties and paused under reduced-motion.
 */
export const BorderBeam = React.memo(function BorderBeam({
  colorFrom = C.berry,
  colorTo = C.violet,
  duration = 10,
}: {
  colorFrom?: string;
  colorTo?: string;
  duration?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="mu-border-beam"
      style={
        {
          '--mu-beam-from': colorFrom,
          '--mu-beam-to': colorTo,
          '--mu-beam-duration': `${duration}s`,
        } as React.CSSProperties
      }
    />
  );
});

/**
 * Tactile primary CTA button with subtle travelling light shimmer (Magic UI ShimmerButton).
 */
export const ShimmerButton = React.memo(function ShimmerButton({
  children,
  onClick,
  type = 'button',
  disabled,
  fill = C.berry,
  color = 'var(--c-on-berry)',
  stroke = C.berryHover,
  minHeight = 48,
  ariaLabel,
  className = '',
  style,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  fill?: string;
  color?: string;
  stroke?: string;
  minHeight?: number;
  ariaLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const isDefaultPrimary = fill === C.berry;
  return (
    <button
      type={type}
      disabled={disabled}
      aria-label={ariaLabel}
      onClick={onClick}
      className={`bk-press ${isDefaultPrimary ? 'bk-btn-primary' : ''} ${disabled ? '' : 'mu-shimmer-btn'} ${className}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight,
        padding: '12px 20px',
        borderRadius: 16,
        border: isDefaultPrimary ? 'none' : `1px solid ${stroke}`,
        ...(isDefaultPrimary ? {} : {backgroundColor: fill}),
        color,
        fontSize: 15.5,
        fontWeight: 700,
        letterSpacing: '0.01em',
        boxShadow: isDefaultPrimary ? 'var(--c-btn-primary-shadow)' : '0 4px 14px -6px var(--c-drop-shadow)',
        cursor: disabled ? 'default' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        ...style,
      }}
    >
      {children}
    </button>
  );
});

/**
 * Soft metallic sheen text sweep inspired by Magic UI AnimatedShinyText.
 */
export const AnimatedShinyText = React.memo(function AnimatedShinyText({
  children,
  baseColor = C.berry,
  glintColor,
  style,
  className = '',
}: {
  children: React.ReactNode;
  baseColor?: string;
  glintColor?: string;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <span
      className={`mu-shiny-text ${className}`}
      style={
        {
          '--mu-shiny-base': baseColor,
          ...(glintColor ? {'--mu-shiny-glint': glintColor} : {}),
          ...style,
        } as React.CSSProperties
      }
    >
      {children}
    </span>
  );
});

/**
 * Smooth eased counter inspired by Magic UI NumberTicker.
 * Always displays tabular numerals and respects prefers-reduced-motion.
 */
export const NumberTicker = React.memo(function NumberTicker({
  value,
  duration = 380,
  formatter,
}: {
  value: number;
  duration?: number;
  formatter?: (n: number) => string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = value;
    if (from === value) {
      setDisplay(value);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced || duration <= 0) {
      setDisplay(value);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (value - from) * eased));
      if (t < 1) raf = window.requestAnimationFrame(tick);
      else setDisplay(value);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [value, duration]);

  return (
    <span style={{fontVariantNumeric: 'tabular-nums'}}>
      {formatter ? formatter(display) : display}
    </span>
  );
});

/**
 * Staggered soft entrance inspired by Magic UI BlurFade.
 */
export const BlurFade = React.memo(function BlurFade({
  children,
  delay = 0,
  duration = 420,
  y = 12,
  x = 0,
  className = '',
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  y?: number;
  x?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`mu-blur-fade ${className}`}
      style={
        {
          '--mu-delay': `${delay}ms`,
          '--mu-dur': `${duration}ms`,
          '--mu-y': `${y}px`,
          '--mu-x': `${x}px`,
          ...style,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
});

/**
 * Subtle radially masked dot grid inspired by Magic UI DotPattern.
 */
export const DotPattern = React.memo(function DotPattern({
  size = 20,
  radius = 1.15,
  opacity = 0.55,
}: {
  size?: number;
  radius?: number;
  opacity?: number;
}) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{
        opacity,
        WebkitMaskImage: 'radial-gradient(ellipse 78% 72% at 50% 42%, #000 35%, transparent 100%)',
        maskImage: 'radial-gradient(ellipse 78% 72% at 50% 42%, #000 35%, transparent 100%)',
      }}
    >
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse">
          <circle cx={size / 2} cy={size / 2} r={radius} fill={C.dot} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
});

/**
 * Soft drifting pastel aurora orbs for Onboarding / SignIn / QuickSetup backdrops.
 */
export const AuroraBackdrop = React.memo(function AuroraBackdrop({
  tintA = C.line,
  tintB = C.blush,
  tintC = C.sky,
}: {
  tintA?: string;
  tintB?: string;
  tintC?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{zIndex: 0}}
    >
      <div
        className="mu-aurora-a absolute -top-24 -left-20 h-[360px] w-[360px] rounded-full blur-3xl sm:h-[460px] sm:w-[460px]"
        style={{
          background: `radial-gradient(circle, ${tintA} 0%, transparent 72%)`,
          opacity: 0.72,
        }}
      />
      <div
        className="mu-aurora-b absolute -right-24 bottom-8 h-[340px] w-[340px] rounded-full blur-3xl sm:h-[440px] sm:w-[440px]"
        style={{
          background: `radial-gradient(circle, ${tintB} 0%, transparent 72%)`,
          opacity: 0.68,
        }}
      />
      <div
        className="mu-aurora-a absolute top-[38%] left-[42%] h-[260px] w-[260px] rounded-full blur-3xl"
        style={{
          background: `radial-gradient(circle, ${tintC} 0%, transparent 74%)`,
          opacity: 0.42,
        }}
      />
    </div>
  );
});

/**
 * Smooth horizontal liquid progress bar with gentle travelling sheen.
 */
export const LiquidProgressBar = React.memo(function LiquidProgressBar({
  pct,
  accent,
  track,
  height = 8,
  active = true,
}: {
  pct: number;
  accent: string;
  track: string;
  height?: number;
  active?: boolean;
}) {
  const safePct = Math.min(100, Math.max(0, pct));
  return (
    <div
      aria-hidden="true"
      style={{
        width: '100%',
        height,
        borderRadius: 999,
        backgroundColor: track,
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      <div
        className={active && safePct > 0 && safePct < 100 ? 'mu-liquid-sheen' : ''}
        style={{
          position: 'relative',
          height: '100%',
          width: `${safePct}%`,
          borderRadius: 999,
          background:
            safePct > 0
              ? `linear-gradient(90deg, ${accent} 0%, color-mix(in srgb, ${accent} 78%, #ffffff) 100%)`
              : 'transparent',
          overflow: 'hidden',
          transition: 'width 420ms cubic-bezier(0.22, 1, 0.36, 1), background 240ms ease',
        }}
      />
    </div>
  );
});

/**
 * Horizontal scroller with hidden native scrollbar and conditional left/right blurred fades
 * to signal off-screen options cleanly.
 */
export function HorizontalScrollFade({
  children,
  fadeColor = C.paper,
  fadeWidth = 28,
  radius = 0,
  className = '',
  contentClassName = '',
  style,
  contentStyle,
  role,
  ariaLabel,
}: {
  children: React.ReactNode;
  fadeColor?: string;
  fadeWidth?: number;
  radius?: number;
  className?: string;
  contentClassName?: string;
  style?: React.CSSProperties;
  contentStyle?: React.CSSProperties;
  role?: string;
  ariaLabel?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({left: false, right: false});

  useEffect(() => {
    const el = scrollerRef.current;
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
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }
    window.addEventListener('resize', measure, {passive: true});
    return () => {
      el.removeEventListener('scroll', measure);
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [children]);

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: radius || undefined,
        ...style,
      }}
    >
      <div
        ref={scrollerRef}
        role={role}
        aria-label={ariaLabel}
        className={`bk-scroll-x-clean ${contentClassName}`}
        style={{
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          ...contentStyle,
        }}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: fadeWidth,
          borderTopLeftRadius: radius || undefined,
          borderBottomLeftRadius: radius || undefined,
          background: `linear-gradient(90deg, ${fadeColor} 12%, color-mix(in srgb, ${fadeColor} 70%, transparent) 56%, transparent 100%)`,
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
          width: fadeWidth,
          borderTopRightRadius: radius || undefined,
          borderBottomRightRadius: radius || undefined,
          background: `linear-gradient(270deg, ${fadeColor} 12%, color-mix(in srgb, ${fadeColor} 70%, transparent) 56%, transparent 100%)`,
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

