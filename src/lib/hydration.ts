import {fromDay, toDay} from './cycle';

export const WATER_GLASS_ML = 250;
export const WATER_MIN_ML = 0;
export const WATER_MAX_ML = 8000;
export const WATER_INTERVAL_OPTIONS = [1, 2, 3, 4] as const;

export interface WaterSettings {
  waterRemind: boolean;
  waterIntervalHours: number;
  waterStartHour: number;
  waterEndHour: number;
}

export const DEFAULT_WATER_SETTINGS: WaterSettings = {
  waterRemind: false,
  waterIntervalHours: 2,
  waterStartHour: 8,
  waterEndHour: 21,
};

export interface HydrationGoal {
  phase: string;
  phaseLabel: string;
  targetMl: number;
  glasses: number;
  reason: string;
  tip: string;
  accent: string;
  accentSoft: string;
  surface: string;
}

const PHASE_HYDRATION: Record<string, Omit<HydrationGoal, 'phase' | 'glasses'>> = {
  haid: {
    phaseLabel: 'Fase haid',
    targetMl: 2250,
    reason: 'Saat haid, asupan cairan ekstra bantu mengganti cairan tubuh dan meringankan kram.',
    tip: 'Air hangat atau teh chamomile juga dihitung sebagai hidrasi ringan.',
    accent: '#6247C9',
    accentSoft: '#EFEBFB',
    surface: '#F7F5FF',
  },
  folikular: {
    phaseLabel: 'Fase folikular',
    targetMl: 2000,
    reason: 'Energi tubuh mulai naik — cukup air menjaga fokus, pencernaan, dan kesegaran.',
    tip: 'Mulai pagi dengan segelas air sebelum minum kopi atau teh.',
    accent: '#6247C9',
    accentSoft: '#EFEBFB',
    surface: '#F7F5FF',
  },
  subur: {
    phaseLabel: 'Masa subur',
    targetMl: 2250,
    reason: 'Di masa subur, hidrasi yang cukup mendukung keseimbangan cairan dan energi tubuh.',
    tip: 'Bawa botol minum kecil saat beraktivitas di luar ruangan.',
    accent: '#6247C9',
    accentSoft: '#EFEBFB',
    surface: '#F7F5FF',
  },
  luteal: {
    phaseLabel: 'Fase luteal',
    targetMl: 2500,
    reason: 'Fase luteal butuh hidrasi ekstra untuk bantu meredakan kembung, lelah, dan sakit kepala PMS.',
    tip: 'Tambahkan sedikit irisan lemon atau timun agar lebih segar diminum.',
    accent: '#6247C9',
    accentSoft: '#EFEBFB',
    surface: '#F7F5FF',
  },
  telat: {
    phaseLabel: 'Menunggu haid',
    targetMl: 2250,
    reason: 'Tetap jaga hidrasi dengan baik sambil memantau perubahan dan kenyamanan tubuhmu.',
    tip: 'Minum bertahap sedikit demi sedikit sepanjang hari.',
    accent: '#6247C9',
    accentSoft: '#EFEBFB',
    surface: '#F7F5FF',
  },
  empty: {
    phaseLabel: 'Target dasar',
    targetMl: 2000,
    reason: 'Mulai dengan target 8 gelas per hari. Tandai haidmu agar target menyesuaikan fase siklus.',
    tip: 'Setiap gelas di sini bernilai 250 ml.',
    accent: '#6247C9',
    accentSoft: '#EFEBFB',
    surface: '#F7F5FF',
  },
};

export function clampWaterMl(val: unknown): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.min(WATER_MAX_ML, Math.max(WATER_MIN_ML, Math.round(n)));
}

export function normalizeWaterSettings(raw?: Partial<Record<string, unknown>>): WaterSettings {
  const intervalRaw = Number(raw?.waterIntervalHours);
  const waterIntervalHours = (WATER_INTERVAL_OPTIONS as readonly number[]).includes(intervalRaw)
    ? intervalRaw
    : DEFAULT_WATER_SETTINGS.waterIntervalHours;

  const startRaw = Number(raw?.waterStartHour);
  const waterStartHour =
    Number.isInteger(startRaw) && startRaw >= 5 && startRaw <= 12
      ? startRaw
      : DEFAULT_WATER_SETTINGS.waterStartHour;

  const endRaw = Number(raw?.waterEndHour);
  const waterEndHour =
    Number.isInteger(endRaw) && endRaw >= Math.max(waterStartHour + 2, 16) && endRaw <= 23
      ? endRaw
      : DEFAULT_WATER_SETTINGS.waterEndHour;

  return {
    waterRemind: raw?.waterRemind === true,
    waterIntervalHours,
    waterStartHour,
    waterEndHour,
  };
}

export function getHydrationGoal(phase?: string): HydrationGoal {
  const key = phase && PHASE_HYDRATION[phase] ? phase : 'empty';
  const info = PHASE_HYDRATION[key];
  return {
    phase: key,
    ...info,
    glasses: Math.round(info.targetMl / WATER_GLASS_ML),
  };
}

export function computeHydrationProgress(waterMl: unknown, targetMl: number) {
  const safeTarget = Math.max(WATER_GLASS_ML, Math.round(targetMl));
  const currentMl = clampWaterMl(waterMl);
  const remainingMl = Math.max(0, safeTarget - currentMl);
  const pct = Math.min(100, Math.round((currentMl / safeTarget) * 100));
  const glassesTotal = Math.max(1, Math.round(safeTarget / WATER_GLASS_ML));
  const glassesDone = Math.floor(currentMl / WATER_GLASS_ML);
  return {
    currentMl,
    targetMl: safeTarget,
    remainingMl,
    pct,
    glassesDone,
    glassesTotal,
    completed: currentMl >= safeTarget,
  };
}

export function formatWaterMl(ml: number): string {
  const rounded = clampWaterMl(ml);
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatHourMinute(hour: number, minute = 0): string {
  const h = Math.max(0, Math.min(23, Math.floor(hour)));
  const m = Math.max(0, Math.min(59, Math.floor(minute)));
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface HydrationReminderStatus {
  enabled: boolean;
  inWindow: boolean;
  due: boolean;
  nextLabel: string;
}

export function getHydrationReminderStatus(params: {
  settings: WaterSettings;
  completed: boolean;
  nowMs: number;
  nowMinutes: number;
  lastDrinkAt?: number;
  snoozeUntil?: number;
}): HydrationReminderStatus {
  const {settings, completed, nowMs, nowMinutes, lastDrinkAt = 0, snoozeUntil = 0} = params;
  if (!settings.waterRemind) {
    return {enabled: false, inWindow: false, due: false, nextLabel: 'Mati'};
  }

  const startMin = settings.waterStartHour * 60;
  const endMin = settings.waterEndHour * 60;
  const intervalMs = settings.waterIntervalHours * 60 * 60 * 1000;
  const inWindow = nowMinutes >= startMin && nowMinutes < endMin;

  if (completed) {
    return {
      enabled: true,
      inWindow,
      due: false,
      nextLabel: `Besok ${formatHourMinute(settings.waterStartHour)}`,
    };
  }

  if (nowMinutes < startMin) {
    return {
      enabled: true,
      inWindow: false,
      due: false,
      nextLabel: formatHourMinute(settings.waterStartHour),
    };
  }

  if (nowMinutes >= endMin) {
    return {
      enabled: true,
      inWindow: false,
      due: false,
      nextLabel: `Besok ${formatHourMinute(settings.waterStartHour)}`,
    };
  }

  if (snoozeUntil > nowMs) {
    const snoozeDate = new Date(snoozeUntil);
    return {
      enabled: true,
      inWindow: true,
      due: false,
      nextLabel: formatHourMinute(snoozeDate.getHours(), snoozeDate.getMinutes()),
    };
  }

  if (lastDrinkAt <= 0 || nowMs - lastDrinkAt >= intervalMs) {
    return {
      enabled: true,
      inWindow: true,
      due: true,
      nextLabel: 'Sekarang',
    };
  }

  const nextMs = lastDrinkAt + intervalMs;
  const nextDate = new Date(nextMs);
  const nextMin = nextDate.getHours() * 60 + nextDate.getMinutes();
  const isSameDay = nextMs - nowMs < (24 * 60 - nowMinutes) * 60 * 1000;
  const nextLabel =
    isSameDay && nextMin < endMin
      ? formatHourMinute(nextDate.getHours(), nextDate.getMinutes())
      : `Besok ${formatHourMinute(settings.waterStartHour)}`;

  return {
    enabled: true,
    inWindow: true,
    due: false,
    nextLabel,
  };
}

const SHORT_DAY_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export interface HydrationDayPoint {
  date: string;
  label: string;
  ml: number;
  pct: number;
  isToday: boolean;
}

export function buildRecentHydrationDays(
  logs: Record<string, {waterMl?: unknown} | undefined> | undefined,
  today: string,
  targetMl: number,
  days = 7,
): HydrationDayPoint[] {
  const safeTarget = Math.max(WATER_GLASS_ML, Math.round(targetMl));
  const todayNum = toDay(today);
  const out: HydrationDayPoint[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const dNum = todayNum - i;
    const iso = fromDay(dNum);
    const wd = new Date(dNum * 864e5).getUTCDay();
    const ml = clampWaterMl(logs?.[iso]?.waterMl);
    out.push({
      date: iso,
      label: SHORT_DAY_ID[wd],
      ml,
      pct: Math.min(100, Math.round((ml / safeTarget) * 100)),
      isToday: i === 0,
    });
  }
  return out;
}
