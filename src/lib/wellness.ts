import {summary, toDay} from './cycle';
import {clampWaterMl, getHydrationGoal} from './hydration';

export type ColorMode = 'light' | 'dark';
export type ThemePalette = 'lilac' | 'rose' | 'sage' | 'sun';
export type CycleGoalId = 'pantau' | 'hamil' | 'sehat' | 'hormon' | 'seimbang' | 'kesehatan' | 'promil';

export const COLOR_MODES: readonly ColorMode[] = ['light', 'dark'];
export const THEME_PALETTES: readonly ThemePalette[] = ['lilac', 'rose', 'sage', 'sun'];

export const SLEEP_MIN = 0;
export const SLEEP_MAX = 16;
export const BBT_MIN = 35.0;
export const BBT_MAX = 40.5;

export const CERVICAL_MUCUS_OPTIONS = [
  'Kering',
  'Lengket',
  'Krim',
  'Putih telur',
  'Berair',
] as const;

export const MED_PRESETS = [
  'Pereda nyeri',
  'Asam folat',
  'Zat besi',
  'Vitamin D',
  'Magnesium',
] as const;

export const EXERCISE_OPTIONS = [
  'Jalan kaki',
  'Yoga',
  'Kardio',
  'Peregangan',
  'Istirahat',
] as const;

export const CYCLE_GOAL_CHOICES = [
  {id: 'pantau', label: 'Pantau rutin', desc: 'Tahu jadwal haid & fase bulanan'},
  {id: 'hamil', label: 'Program hamil (TTC)', desc: 'Fokus masa subur, ovulasi & suhu BBT'},
  {id: 'sehat', label: 'Jaga kesehatan', desc: 'Pahami pola mood, tidur & keluhan harian'},
  {id: 'hormon', label: 'Keseimbangan hormon', desc: 'Amati keteraturan siklus & gejala PMS'},
] as const;

export const ENERGY_OPTIONS = [
  {value: 1, label: 'Lelah'},
  {value: 2, label: 'Rendah'},
  {value: 3, label: 'Cukup'},
  {value: 4, label: 'Segar'},
  {value: 5, label: 'Penuh'},
] as const;

export const PAIN_OPTIONS = [
  {value: 0, label: 'Tidak ada'},
  {value: 1, label: 'Ringan'},
  {value: 2, label: 'Sedang'},
  {value: 3, label: 'Cukup kuat'},
  {value: 4, label: 'Kuat'},
  {value: 5, label: 'Berat'},
] as const;

export const SLEEP_PRESETS = [5, 6, 7, 8, 9] as const;

export function isTtcGoal(goal: unknown): boolean {
  return goal === 'hamil' || goal === 'promil';
}

export function normalizeCycleGoal(val: unknown): CycleGoalId {
  if (
    val === 'pantau' ||
    val === 'hamil' ||
    val === 'sehat' ||
    val === 'hormon' ||
    val === 'seimbang' ||
    val === 'kesehatan' ||
    val === 'promil'
  ) {
    return val;
  }
  return 'pantau';
}

export function normalizeSleepHours(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n) || n <= 0) return null;
  const clamped = Math.min(SLEEP_MAX, Math.max(SLEEP_MIN, Math.round(n * 2) / 2));
  return clamped > 0 ? clamped : null;
}

export function normalizeEnergy(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isInteger(n) || n < 1 || n > 5) return null;
  return n;
}

export function normalizePainLevel(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isInteger(n) || n < 0 || n > 5) return null;
  return n;
}

export function normalizeBbtTemp(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = typeof val === 'number' ? val : Number(String(val).replace(',', '.'));
  if (!Number.isFinite(n) || n < BBT_MIN || n > BBT_MAX) return null;
  return Math.round(n * 10) / 10;
}

export function normalizeCervicalMucus(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const clean = val.trim();
  const match = CERVICAL_MUCUS_OPTIONS.find((opt) => opt.toLowerCase() === clean.toLowerCase());
  return match || null;
}

export function normalizeMeds(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of val) {
    if (typeof item !== 'string') continue;
    const clean = item.replace(/\s+/g, ' ').trim().slice(0, 32);
    if (!clean || seen.has(clean.toLowerCase())) continue;
    seen.add(clean.toLowerCase());
    out.push(clean);
    if (out.length >= 8) break;
  }
  return out;
}

export function normalizeExercise(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const clean = val.trim();
  const match = EXERCISE_OPTIONS.find((opt) => opt.toLowerCase() === clean.toLowerCase());
  return match || null;
}

export function normalizeColorMode(val: unknown): ColorMode {
  return val === 'dark' ? 'dark' : 'light';
}

export function normalizeThemePalette(val: unknown): ThemePalette {
  if (val === 'rose' || val === 'sage' || val === 'sun' || val === 'lilac') return val;
  return 'lilac';
}

export function waterTargetForDate(data: any, dateStr: string): number {
  const periods = Array.isArray(data?.periods) ? data.periods : [];
  if (!periods.length) return getHydrationGoal('empty').targetMl;
  const info = summary(periods, dateStr, data?.settings || {});
  return getHydrationGoal(info.phase).targetMl;
}

export function computeHydrationStats(data: any): {
  waterGoalDays: number;
  waterStreak: number;
} {
  if (!data || data.example) return {waterGoalDays: 0, waterStreak: 0};
  const logs = data.logs || {};
  const goalDays: number[] = [];

  for (const d of Object.keys(logs)) {
    const ml = clampWaterMl(logs[d]?.waterMl);
    if (ml <= 0) continue;
    const target = waterTargetForDate(data, d);
    if (ml >= target) {
      goalDays.push(toDay(d));
    }
  }

  goalDays.sort((a, b) => a - b);
  let waterStreak = 0;
  let run = 0;
  for (let i = 0; i < goalDays.length; i++) {
    run = i > 0 && goalDays[i] - goalDays[i - 1] === 1 ? run + 1 : 1;
    if (run > waterStreak) waterStreak = run;
  }

  return {waterGoalDays: goalDays.length, waterStreak};
}

export function hasWellnessLog(log: any): boolean {
  if (!log || typeof log !== 'object') return false;
  return (
    normalizeSleepHours(log.sleepHours) !== null ||
    normalizeEnergy(log.energy) !== null ||
    normalizePainLevel(log.painLevel) !== null ||
    normalizeBbtTemp(log.bbtTemp) !== null ||
    normalizeCervicalMucus(log.cervicalMucus) !== null ||
    normalizeMeds(log.meds).length > 0 ||
    normalizeExercise(log.exercise) !== null
  );
}

export function computeWellnessAverages(
  logs: Record<string, any> | undefined,
  today: string,
  days = 30,
) {
  const end = toDay(today);
  const start = end - (days - 1);
  let sleepSum = 0;
  let sleepCount = 0;
  let energySum = 0;
  let energyCount = 0;
  let painSum = 0;
  let painCount = 0;
  let waterSum = 0;
  let waterCount = 0;
  let bbtSum = 0;
  let bbtCount = 0;

  if (logs && typeof logs === 'object') {
    for (const [d, entry] of Object.entries(logs)) {
      const dn = toDay(d);
      if (Number.isNaN(dn) || dn < start || dn > end || !entry) continue;
      const sh = normalizeSleepHours(entry.sleepHours);
      if (sh !== null) {
        sleepSum += sh;
        sleepCount += 1;
      }
      const en = normalizeEnergy(entry.energy);
      if (en !== null) {
        energySum += en;
        energyCount += 1;
      }
      const pn = normalizePainLevel(entry.painLevel);
      if (pn !== null) {
        painSum += pn;
        painCount += 1;
      }
      const ml = clampWaterMl(entry.waterMl);
      if (ml > 0) {
        waterSum += ml;
        waterCount += 1;
      }
      const bbt = normalizeBbtTemp(entry.bbtTemp);
      if (bbt !== null) {
        bbtSum += bbt;
        bbtCount += 1;
      }
    }
  }

  return {
    avgSleep: sleepCount > 0 ? Math.round((sleepSum / sleepCount) * 10) / 10 : null,
    sleepCount,
    avgEnergy: energyCount > 0 ? Math.round((energySum / energyCount) * 10) / 10 : null,
    energyCount,
    avgPain: painCount > 0 ? Math.round((painSum / painCount) * 10) / 10 : null,
    painCount,
    avgWaterMl: waterCount > 0 ? Math.round(waterSum / waterCount) : null,
    waterCount,
    avgBbt: bbtCount > 0 ? Math.round((bbtSum / bbtCount) * 10) / 10 : null,
    bbtCount,
  };
}
