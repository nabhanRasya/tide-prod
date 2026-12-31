import React from 'react';

const RELOAD_KEY = 'tide_lazy_reload_at';
const RELOAD_COOLDOWN_MS = 15_000;

export function isChunkLoadError(err: unknown): boolean {
  const msg = String(
    err instanceof Error ? `${err.name}: ${err.message}` : err ?? '',
  ).toLowerCase();
  return (
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('error loading dynamically imported module') ||
    msg.includes('importing a module script failed') ||
    msg.includes('unable to preload css') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    (msg.includes('typeerror') && msg.includes('failed to fetch'))
  );
}

export function trySessionReload(now = Date.now()): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(RELOAD_KEY);
    const last = raw ? Number(raw) : 0;
    if (Number.isFinite(last) && last > 0 && now - last < RELOAD_COOLDOWN_MS) {
      return false;
    }
    window.sessionStorage.setItem(RELOAD_KEY, String(now));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export interface RetryLoadOptions {
  retries?: number;
  delayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  reload?: () => boolean;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function loadWithRetry<T>(
  importer: () => Promise<T>,
  options: RetryLoadOptions = {},
): Promise<T> {
  const retries = options.retries ?? 2;
  const delayMs = options.delayMs ?? 250;
  const sleep = options.sleep ?? defaultSleep;
  const reload = options.reload ?? (() => trySessionReload());

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await importer();
    } catch (err) {
      lastError = err;
      if (!isChunkLoadError(err)) {
        throw err;
      }
      if (attempt < retries) {
        await sleep(delayMs * (attempt + 1));
      }
    }
  }

  if (reload() && !options.reload) {
    // Pause briefly while the browser navigates to the fresh module graph.
    await sleep(4000);
  }
  throw lastError;
}

export function lazyRetry<T extends React.ComponentType<any>>(
  importer: () => Promise<{default: T}>,
): React.LazyExoticComponent<T> {
  return React.lazy(() => loadWithRetry(importer));
}
