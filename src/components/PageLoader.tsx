import React, {Suspense, useEffect, useLayoutEffect, useState} from 'react';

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
  tone = 'app',
}: {
  loading: boolean;
  tone?: 'landing' | 'app';
}) {
  const [rendered, setRendered] = useState(loading);
  const [showRetry, setShowRetry] = useState(false);

  // Immediately hand off from the static #page-loader in index.html once React paints.
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as Window & {__hideTideLoader?: (immediate?: boolean) => void};
    win.__hideTideLoader?.(true);
  }, []);

  useEffect(() => {
    if (loading) {
      setRendered(true);
      const timer = window.setTimeout(() => setShowRetry(true), 7500);
      return () => window.clearTimeout(timer);
    }
    setShowRetry(false);
    const hideTimer = window.setTimeout(() => setRendered(false), 320);
    return () => window.clearTimeout(hideTimer);
  }, [loading]);

  if (!rendered) return null;

  const isLanding = tone === 'landing';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={loading}
      aria-label="Memuat halaman Tide"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-4 p-6 text-center transition-[opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${
        loading ? 'pointer-events-auto visible opacity-100' : 'pointer-events-none invisible opacity-0'
      }`}
      style={{
        backgroundColor: isLanding ? '#FFFFFF' : 'var(--c-paper)',
        color: isLanding ? '#1C182B' : 'var(--c-ink)',
      }}
    >
      <div className="flex items-center gap-3">
        <img
          src="/tide-mark.webp"
          alt=""
          width={52}
          height={45}
          decoding="async"
          fetchPriority="high"
          className="h-[45px] w-[52px] object-contain drop-shadow-[0_6px_14px_rgba(40,20,80,0.14)] motion-reduce:animate-none"
          style={{animation: 'loader-float 2.4s ease-in-out infinite'}}
        />
        <span
          className="text-large-title font-extrabold leading-none tracking-[-0.025em]"
          style={{fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter Variable", system-ui, sans-serif'}}
        >
          tide
        </span>
      </div>

      <div
        aria-hidden="true"
        className="h-1 w-28 overflow-hidden rounded-full"
        style={{
          backgroundColor: isLanding ? '#EEEAF8' : 'var(--c-line)',
        }}
      >
        <div
          className="h-full w-1/2 rounded-full motion-reduce:w-full motion-reduce:animate-none"
          style={{
            backgroundColor: isLanding ? '#6247C9' : 'var(--c-berry)',
            animation: 'tide-loader-slide 1.25s ease-in-out infinite',
          }}
        />
      </div>

      {showRetry && loading && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-1 rounded-full border-0 px-5 py-3 text-footnote font-semibold shadow-sm"
          style={{
            backgroundColor: isLanding ? '#5B3FC4' : 'var(--c-berry)',
            color: isLanding ? '#FFFFFF' : 'var(--c-on-berry)',
          }}
        >
          Muat ulang
        </button>
      )}
    </div>
  );
}
