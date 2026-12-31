import {loadWithRetry} from './lazyRetry';

// Firebase (auth + Firestore) diunduh terpisah setelah layar pertama tampil.
function load() {
  return loadWithRetry(() => import('./firebase'), {
    retries: 2,
    delayMs: 250,
    reload: () => false,
  });
}

export type Cloud = Awaited<ReturnType<typeof load>>;

let pending: Promise<Cloud> | null = null;

export function loadCloud(): Promise<Cloud> {
  pending ??= load().catch((err) => {
    pending = null; // boleh dicoba lagi, mis. setelah koneksi kembali
    throw err;
  });
  return pending;
}
