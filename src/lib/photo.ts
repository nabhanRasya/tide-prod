// Dipisah dari firebase.ts supaya shell aplikasi tidak ikut memuat SDK Firebase.
export const PROFILE_PHOTO_DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PROFILE_PHOTO_CHARS = 65_000;

export function safeProfilePhotoUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (PROFILE_PHOTO_DATA_RE.test(trimmed) && trimmed.length <= MAX_PROFILE_PHOTO_CHARS) {
    return trimmed;
  }
  if (trimmed.length > 500) return '';
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}
