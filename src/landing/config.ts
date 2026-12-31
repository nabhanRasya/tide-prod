/**
 * Konfigurasi koneksi aplikasi web, toko aplikasi, kontak, dan buletin.
 * Dapat diatur lewat environment variables `VITE_*` saat build/deploy
 * atau dioverride via props saat `<Landing />` dipasang langsung di dalam app utama.
 */

export interface StoreUrls {
  app: string;
  play: string;
}

export interface LandingConfig {
  appUrl: string;
  storeUrl: StoreUrls;
  subscribeUrl: string;
  contactEmail: string;
}

function readEnv(key: string): string {
  const env = (import.meta as ImportMeta & {env?: Record<string, string | undefined>}).env;
  const val = env?.[key];
  return typeof val === 'string' ? val.trim() : '';
}

export const APP_URL = readEnv('VITE_APP_URL') || '/';

export const STORE_URL: StoreUrls = {
  app: readEnv('VITE_APP_STORE_URL'),
  play: readEnv('VITE_PLAY_STORE_URL'),
};

export const SUBSCRIBE_URL = readEnv('VITE_SUBSCRIBE_URL');

export const CONTACT_EMAIL = readEnv('VITE_CONTACT_EMAIL') || 'halo@tideapp.id';

export function resolveLandingConfig(overrides?: {
  appUrl?: string;
  storeUrl?: Partial<StoreUrls>;
  subscribeUrl?: string;
  contactEmail?: string;
}): LandingConfig {
  return {
    appUrl: overrides?.appUrl?.trim() || APP_URL,
    storeUrl: {
      app: overrides?.storeUrl?.app?.trim() ?? STORE_URL.app,
      play: overrides?.storeUrl?.play?.trim() ?? STORE_URL.play,
    },
    subscribeUrl: overrides?.subscribeUrl?.trim() ?? SUBSCRIBE_URL,
    contactEmail: overrides?.contactEmail?.trim() || CONTACT_EMAIL,
  };
}

export function isConfiguredAppUrl(appUrl: string): boolean {
  const clean = appUrl.trim();
  if (!clean || clean === '/' || clean === '#') return false;
  if (typeof window !== 'undefined' && clean === window.location.pathname) {
    return false;
  }
  return true;
}
