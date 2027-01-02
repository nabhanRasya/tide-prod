import React, {Suspense, useEffect, useId, useLayoutEffect, useState} from 'react';

function FallbackSignal({
  gateKey,
  onSuspendChange,
}: {
  gateKey: string;
  onSuspendChange: (gateKey: string, suspended: boolean) => void;
}) {
  useLayoutEffect(() => {
    onSuspendChange(gateKey, true);
  }, [gateKey, onSuspendChange]);

  return null;
}

function CommitSignal({
  gateKey,
  onCommit,
}: {
  gateKey: string;
  onCommit: (gateKey: string) => void;
}) {
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        onCommit(gateKey);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [gateKey, onCommit]);

  return null;
}

/**
 * Wraps a lazy-loaded route/component inside Suspense and notifies the parent
 * PageLoaderOverlay only after the lazy child has resolved and committed.
 */
export function SuspenseReadyGate({
  gateKey,
  onSuspendChange,
  onCommit,
  fallback = null,
  children,
}: {
  gateKey: string;
  onSuspendChange: (gateKey: string, suspended: boolean) => void;
  onCommit: (gateKey: string) => void;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <>
          <FallbackSignal gateKey={gateKey} onSuspendChange={onSuspendChange} />
          {fallback}
        </>
      }
    >
      <CommitSignal gateKey={gateKey} onCommit={onCommit} />
      {children}
    </Suspense>
  );
}

/**
 * Full-page loading overlay rendered above the active route/component tree.
 * Stays mounted above the page until data and lazy components have finished loading.
 */
export function PageLoaderOverlay({
  loading,
}: {
  loading: boolean;
}) {
  const [rendered, setRendered] = useState(loading);
  const shapeId = useId().replace(/:/g, '');

  // Immediately hand off from the static #page-loader in index.html once React paints.
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as Window & {__hideTideLoader?: (immediate?: boolean) => void};
    win.__hideTideLoader?.(true);
  }, []);

  useEffect(() => {
    if (loading) {
      setRendered(true);
      return;
    }
    const hideTimer = window.setTimeout(() => setRendered(false), 320);
    return () => window.clearTimeout(hideTimer);
  }, [loading]);

  if (!rendered) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={loading}
      aria-label="Memuat halaman Tide"
      className={`fixed inset-0 z-[9999] grid place-content-center justify-items-center transition-[opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
        loading ? 'pointer-events-auto visible opacity-100' : 'pointer-events-none invisible opacity-0'
      }`}
      style={{backgroundColor: 'var(--c-paper, #FAF9FE)'}}
    >
      <svg className="tide-loading-mascot" viewBox="0 0 240 240" aria-hidden="true">
        <g className="tide-loading-body">
          <defs>
            <path id={`${shapeId}-shape`} d="M120 57C166 57 198 100 198 143C198 184 170 200 120 200C70 200 42 184 42 143C42 100 74 57 120 57Z" />
            <clipPath id={`${shapeId}-clip`}><use href={`#${shapeId}-shape`} /></clipPath>
            <radialGradient id={`${shapeId}-color`} cx=".35" cy=".28" r=".8">
              <stop offset="0" stopColor="#ff85c0" />
              <stop offset=".55" stopColor="#ff66ae" />
              <stop offset="1" stopColor="#fb5ca6" />
            </radialGradient>
          </defs>
          <use href={`#${shapeId}-shape`} fill="#ee529a" />
          <g clipPath={`url(#${shapeId}-clip)`}>
            <use href={`#${shapeId}-shape`} fill={`url(#${shapeId}-color)`} transform="translate(-12 -11)" />
          </g>
          <path d="M68 103Q76 83 95 74" fill="none" stroke="#ffc2df" strokeWidth="10" strokeLinecap="round" />
          <circle cx="62" cy="121" r="4.5" fill="#ffc2df" />
          <g className="tide-loading-face">
            <g className="tide-loading-eyes" fill="#fff">
              <rect x="95" y="108" width="13" height="32" rx="6.5" transform="rotate(-12 101.5 124)" />
              <rect x="129" y="108" width="13" height="32" rx="6.5" transform="rotate(-12 135.5 124)" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
