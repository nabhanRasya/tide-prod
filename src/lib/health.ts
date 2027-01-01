// Data kesehatan hanya disimpan di perangkat ini (tidak ikut sinkronisasi cloud).
export const HEALTH_KEY = 'tide_health_v1';

export const HEALTH_CONDITIONS = ['PCOS', 'Endometriosis', 'Anemia', 'Miom', 'Gangguan tiroid', 'Diabetes'];

export interface HealthProfile {
  heightCm: string;
  weightKg: string;
  conditions: string[];
  allergies: string;
  medications: string;
  shareWithBinar: boolean;
}

export const EMPTY_HEALTH: HealthProfile = {
  heightCm: '',
  weightKg: '',
  conditions: [],
  allergies: '',
  medications: '',
  shareWithBinar: false,
};

export function normalizeHealth(raw: any): HealthProfile {
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
  const num = (v: unknown) => text(v, 3).replace(/\D/g, '');
  return {
    heightCm: num(raw?.heightCm),
    weightKg: num(raw?.weightKg),
    conditions: Array.isArray(raw?.conditions)
      ? HEALTH_CONDITIONS.filter((c) => raw.conditions.includes(c))
      : [],
    allergies: text(raw?.allergies, 120),
    medications: text(raw?.medications, 120),
    shareWithBinar: raw?.shareWithBinar === true,
  };
}

export function readHealth(): HealthProfile {
  try {
    return normalizeHealth(JSON.parse(window.localStorage.getItem(HEALTH_KEY) || 'null'));
  } catch {
    return EMPTY_HEALTH;
  }
}

export function writeHealth(h: HealthProfile): boolean {
  try {
    window.localStorage.setItem(HEALTH_KEY, JSON.stringify(normalizeHealth(h)));
    return true;
  } catch {
    return false;
  }
}

export function clearHealth() {
  try {
    window.localStorage.removeItem(HEALTH_KEY);
  } catch {
    // penyimpanan tidak tersedia
  }
}

/** Ringkasan untuk konteks Binar. Kosong bila pengguna tidak mengizinkan. */
export function healthContext(h: HealthProfile): string {
  if (!h.shareWithBinar) return '';
  const parts = [
    h.heightCm && `tinggi ${h.heightCm} cm`,
    h.weightKg && `berat ${h.weightKg} kg`,
    h.conditions.length && `kondisi: ${h.conditions.join(', ')}`,
    h.allergies.trim() && `alergi: ${h.allergies.trim()}`,
    h.medications.trim() && `obat atau kontrasepsi: ${h.medications.trim()}`,
  ].filter(Boolean);
  return parts.length ? `Data kesehatan dari pengguna (${parts.join('; ')}).` : '';
}
