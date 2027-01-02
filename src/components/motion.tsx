import React, {useEffect, useState} from 'react';

export function useClock(active = true, fps = 30) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const start = performance.now();
    let raf = 0;
    let last = 0;
    const step = 1000 / fps;
    const tick = (now: number) => {
      if (now - last >= step) {
        last = now;
        setT((now - start) / 1000);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, fps]);
  return t;
}

export function FadeIn({
  children,
  x = 0,
  y = 8,
  scale = 1,
  delay = 0,
  className = '',
  style,
}: {
  children: React.ReactNode;
  x?: number;
  y?: number;
  scale?: number;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={`bk-fade-in ${className}`}
      style={
        {
          '--bk-x': `${x}px`,
          '--bk-y': `${y}px`,
          '--bk-s': `${scale}`,
          animationDelay: `${delay}ms`,
          ...style,
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
}

export function Pop({
  on,
  children,
  style,
}: {
  on?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <span className={on ? 'bk-pop' : undefined} style={{display: 'inline-flex', ...style}}>
      {children}
    </span>
  );
}

export function GrowBar({
  fraction,
  color = '#908B80',
  height = 10,
}: {
  fraction: number;
  color?: string;
  height?: number;
}) {
  const pct = Math.max(0, Math.min(1, fraction || 0)) * 100;
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{
        height,
        borderRadius: 999,
        backgroundColor: '#F2F1F0',
        overflow: 'hidden',
        width: '100%',
      }}
    >
      <div
        style={{
          height: '100%',
          width: '100%',
          borderRadius: 999,
          backgroundColor: color,
          transformOrigin: 'left center',
          transform: `scaleX(${Math.max(0, Math.min(1, fraction || 0))})`,
          transition: 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
}

export function TypingDots({color = '#908B80'}: {color?: string}) {
  return (
    <div style={{display: 'flex', gap: 6, padding: '6px 2px'}} aria-label="Binar sedang mengetik">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="bk-dot"
          style={{
            width: 7,
            height: 7,
            borderRadius: 4,
            backgroundColor: color,
            animationDelay: `${i * 150}ms`,
            display: 'inline-block',
          }}
        />
      ))}
    </div>
  );
}
