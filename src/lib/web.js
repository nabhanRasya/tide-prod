export const canNotify = false;

export async function scheduleReminder() {
  return true;
}

export async function shareText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return 'Tersalin.';
  } catch {
    return 'Tidak bisa menyalin otomatis. Pilih teksnya lalu salin.';
  }
}

export async function shareAppLink() {
  const url = typeof window !== 'undefined' ? window.location.origin : '';
  const text =
    'Yuk pantau siklus menstruasi, suasana hati, dan ngobrol bareng komunitas di Tide!';
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'Tide — Catatan Siklus & Suasana Hati',
        text,
        url,
      });
      return {ok: true, canceled: false, message: 'Terima kasih sudah membagikan Tide!'};
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return {ok: false, canceled: true, message: ''};
      }
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`.trim());
    return {
      ok: true,
      canceled: false,
      message: 'Tautan Tide disalin! Tinggal tempel dan bagikan ke temanmu.',
    };
  } catch {
    return {
      ok: false,
      canceled: false,
      message: 'Salin alamat halaman ini dari browser untuk membagikan Tide.',
    };
  }
}

export async function shareProfileLink(uid, displayName) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const hasRealUid = Boolean(uid && uid !== 'local');
  const url = hasRealUid
    ? `${origin}/?profil=${encodeURIComponent(uid)}`
    : origin;
  const label = (displayName || 'Sahabat Tide').trim();
  const text = hasRealUid
    ? `Lihat profil ${label} di Tide — jurnal siklus & komunitas!`
    : `Yuk gabung di Tide bareng ${label}!`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `Profil ${label} • Tide`,
        text,
        url,
      });
      return {
        ok: true,
        canceled: false,
        message: hasRealUid
          ? 'Tautan profil berhasil dibagikan!'
          : 'Tautan Tide dibagikan! Masuk dengan akun Google/Apple agar tautan mengarah langsung ke profilmu.',
      };
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return {ok: false, canceled: true, message: ''};
      }
    }
  }
  try {
    await navigator.clipboard.writeText(`${text} ${url}`.trim());
    return {
      ok: true,
      canceled: false,
      message: hasRealUid
        ? 'Tautan profil disalin! Siap ditempel & dibagikan ke teman.'
        : 'Tautan aplikasi disalin! Masuk di tab Akun untuk mendapatkan tautan profil pribadi.',
    };
  } catch {
    return {
      ok: false,
      canceled: false,
      message: 'Tidak bisa menyalin tautan profil secara otomatis.',
    };
  }
}

const DATA_KEY = 'bulanku:v1';
const PIN_KEY = 'bulanku:pin';

export function readStorage() {
  try {
    return window.localStorage.getItem(DATA_KEY);
  } catch {
    return null;
  }
}

export function writeStorage(value) {
  try {
    window.localStorage.setItem(DATA_KEY, value);
    return true;
  } catch {
    return false;
  }
}

export function getPin() {
  try {
    return Promise.resolve(window.localStorage.getItem(PIN_KEY));
  } catch {
    return Promise.resolve(null);
  }
}

export function setPin(pin) {
  try {
    if (pin) window.localStorage.setItem(PIN_KEY, pin);
    else window.localStorage.removeItem(PIN_KEY);
    return Promise.resolve();
  } catch (err) {
    return Promise.reject(err);
  }
}
