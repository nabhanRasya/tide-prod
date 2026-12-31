import { toDay, fromDay, todayStr } from './cycle';
import { STICKER_IDS } from './stickerIds';
import {
  normalizeBbtTemp,
  normalizeCervicalMucus,
  normalizeColorMode,
  normalizeCycleGoal,
  normalizeEnergy,
  normalizeExercise,
  normalizeMeds,
  normalizePainLevel,
  normalizeSleepHours,
  normalizeThemePalette,
} from './wellness';

export const DEFAULTS = {
  manual: false,
  cycle: 28,
  period: 5,
  remindDays: 0,
  waterRemind: false,
  waterIntervalHours: 2,
  waterStartHour: 8,
  waterEndHour: 21,
  colorMode: 'light',
  themePalette: 'lilac',
  cycleGoal: 'pantau',
  setupDone: false,
};
export const EMPTY = { example: false, periods: [], logs: {}, settings: DEFAULTS };

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromDay(toDay(s)) === s;
const clamp = (v, lo, hi, d) => (Number.isInteger(v) ? Math.min(hi, Math.max(lo, v)) : d);
const oneOf = (v, list) => (list.includes(v) ? v : null);

export const makeBackup = (data) => JSON.stringify({ app: 'tide', periods: data.periods, logs: data.logs, settings: data.settings });

// Teks dari luar hanya diterima kalau bentuknya benar; kolom lain dibuang.
export function readBackup(text) {
  let raw;
  try { raw = JSON.parse(text.trim()); } catch { return null; }
  if (!raw || (raw.app !== 'tide' && raw.app !== 'bulanku') || !Array.isArray(raw.periods)) return null;
  const today = toDay(todayStr());
  const ok = raw.periods.every((p) => p && isDate(p.start) && toDay(p.start) <= today &&
    (p.end === null || (isDate(p.end) && toDay(p.end) >= toDay(p.start) && toDay(p.end) - toDay(p.start) <= 13)));
  if (!ok) return null;
  const logs = {};
  Object.entries(raw.logs || {}).forEach(([d, l]) => {
    if (!isDate(d) || !l) return;
    const waterMl = Number.isInteger(l.waterMl) ? Math.min(8000, Math.max(0, l.waterMl)) : 0;
    const sleepHours = normalizeSleepHours(l.sleepHours);
    const energy = normalizeEnergy(l.energy);
    const painLevel = normalizePainLevel(l.painLevel);
    const bbtTemp = normalizeBbtTemp(l.bbtTemp);
    const cervicalMucus = normalizeCervicalMucus(l.cervicalMucus);
    const meds = normalizeMeds(l.meds);
    const exercise = normalizeExercise(l.exercise);
    logs[d] = {
      mood: oneOf(l.mood, ['senang', 'biasa', 'sedih', 'kesal']),
      flow: oneOf(l.flow, ['Flek', 'Sedikit', 'Sedang', 'Banyak']),
      symptoms: Array.isArray(l.symptoms) ? l.symptoms.filter((x) => typeof x === 'string').slice(0, 10) : [],
      sticker: oneOf(l.sticker, STICKER_IDS),
      note: typeof l.note === 'string' ? l.note.slice(0, 500) : '',
      ...(waterMl > 0 ? { waterMl } : {}),
      ...(sleepHours !== null ? { sleepHours } : {}),
      ...(energy !== null ? { energy } : {}),
      ...(painLevel !== null ? { painLevel } : {}),
      ...(bbtTemp !== null ? { bbtTemp } : {}),
      ...(cervicalMucus !== null ? { cervicalMucus } : {}),
      ...(meds.length > 0 ? { meds } : {}),
      ...(exercise !== null ? { exercise } : {}),
    };
  });
  const s = raw.settings || {};
  return {
    example: false,
    periods: raw.periods.map((p) => ({ start: p.start, end: p.end })),
    logs,
    settings: {
      manual: s.manual === true,
      cycle: clamp(s.cycle, 21, 45, 28),
      period: clamp(s.period, 2, 10, 5),
      remindDays: oneOf(s.remindDays, [0, 1, 3, 5]) || 0,
      waterRemind: s.waterRemind === true,
      waterIntervalHours: oneOf(s.waterIntervalHours, [1, 2, 3, 4]) || 2,
      waterStartHour: clamp(s.waterStartHour, 5, 12, 8),
      waterEndHour: clamp(s.waterEndHour, 16, 23, 21),
      colorMode: normalizeColorMode(s.colorMode),
      themePalette: normalizeThemePalette(s.themePalette),
      cycleGoal: normalizeCycleGoal(s.cycleGoal),
      setupDone: s.setupDone === true,
      name: typeof s.name === 'string' ? s.name.slice(0, 30) : '',
      ...(s.didPost === true ? {didPost: true} : {}),
      ...(s.didShareApp === true ? {didShareApp: true} : {}),
      ...(s.didShareCard === true ? {didShareCard: true} : {}),
      ...(s.didAi === true ? {didAi: true} : {}),
    },
  };
}
