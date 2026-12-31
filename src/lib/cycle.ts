// Tanggal disimpan sebagai 'YYYY-MM-DD'; hitungan memakai nomor hari UTC agar bebas masalah zona waktu.
export interface Period {
  start: string;
  end?: string | null;
}

export interface CycleSettings {
  manual?: boolean;
  cycle?: number;
  period?: number;
}

export interface DayLog {
  mood?: string | null;
  flow?: string | null;
  note?: string | null;
  sticker?: string | null;
  symptoms?: string[] | null;
}

export interface DayRange {
  s: number;
  e: number | null;
  start?: string;
}

export interface CycleStats {
  list: Period[];
  ranges: DayRange[];
  cycle: number;
  period: number;
  samples: number;
}

export type DayKind = 'period' | 'predicted' | 'ovulation' | 'fertile' | null;
export type CyclePhase = 'empty' | 'folikular' | 'haid' | 'telat' | 'subur' | 'luteal';

/** Cek `empty` dulu: kolom prediksi hanya ada kalau sudah ada catatan haid. */
export type CycleSummary = CycleStats &
  (
    | {
        empty: true;
        phase: 'empty';
        cycleDay?: undefined;
        next?: undefined;
        daysLeft?: undefined;
        ovulation?: undefined;
        ongoing?: undefined;
        last?: undefined;
      }
    | {
        empty?: undefined;
        phase: Exclude<CyclePhase, 'empty'>;
        cycleDay: number;
        next: string;
        daysLeft: number;
        ovulation: string;
        ongoing: boolean;
        last: Period;
      }
  );

const dayCache = new Map<string, number>();
const isoCache = new Map<number, string>();
const MAX_DATE_CACHE = 800;

export const toDay = (s: string): number => {
  const hit = dayCache.get(s);
  if (hit !== undefined) return hit;
  const [y, m, d] = s.split('-').map(Number);
  const val = Date.UTC(y, m - 1, d) / 864e5;
  if (dayCache.size >= MAX_DATE_CACHE) dayCache.clear();
  dayCache.set(s, val);
  return val;
};

export const fromDay = (n: number): string => {
  const hit = isoCache.get(n);
  if (hit !== undefined) return hit;
  const val = new Date(n * 864e5).toISOString().slice(0, 10);
  if (isoCache.size >= MAX_DATE_CACHE) isoCache.clear();
  isoCache.set(n, val);
  return val;
};

export const todayStr = (): string => {
  const d = new Date();
  return fromDay(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
};

export const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
export const fmt = (s: string): string => {
  const [, m, d] = s.split('-').map(Number);
  return `${d} ${BULAN[m - 1].slice(0, 3)}`;
};

const mean = (a: number[], fallback: number) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : fallback);
const sorted = (p: Period[]) => [...p].sort((a, b) => toDay(a.start) - toDay(b.start));

export const hasLog = (l?: DayLog | null): boolean => !!(l && (l.mood || l.flow || l.note || l.sticker || l.symptoms?.length));

const statsCache = new WeakMap<Period[], {key: string; value: CycleStats}>();

export function stats(periods?: Period[] | null, settings?: CycleSettings | null): CycleStats {
  const { manual = false, cycle = 28, period = 5 } = settings || ({} as CycleSettings);
  const settingsKey = `${manual ? 1 : 0}|${cycle}|${period}`;
  if (Array.isArray(periods)) {
    const byPeriod = statsCache.get(periods);
    if (byPeriod && byPeriod.key === settingsKey) return byPeriod.value;
  }

  const p = sorted(periods || []);
  // Jarak di luar 15-60 hari dianggap ada catatan yang terlewat, jadi tidak ikut dirata-rata.
  const gaps = p.slice(1).map((x, i) => toDay(x.start) - toDay(p[i].start)).filter((g) => g >= 15 && g <= 60).slice(-6);
  const lens = p.filter((x) => x.end).map((x) => toDay(x.end!) - toDay(x.start) + 1).slice(-6);
  const ranges = p.map((x) => ({
    s: toDay(x.start),
    e: x.end ? toDay(x.end) : null,
    start: x.start,
  }));
  const value = {
    list: p,
    ranges,
    cycle: manual ? cycle : mean(gaps, cycle),
    period: manual ? period : mean(lens, period),
    samples: gaps.length,
  };
  if (Array.isArray(periods)) {
    statsCache.set(periods, { key: settingsKey, value });
  }
  return value;
}

// Versi cepat yang menerima statistik terhitung agar kalender & lingkaran siklus tidak mengurutkan ulang berulang kali.
export function dayKindWithStats(
  date: string,
  s: Pick<CycleStats, 'list' | 'cycle' | 'period'> & {ranges?: DayRange[]},
  today: string,
): DayKind {
  const { list, ranges, cycle, period } = s;
  const n = toDay(date);
  const t = toDay(today);
  const rs: DayRange[] = ranges || list.map((x) => ({ s: toDay(x.start), e: x.end ? toDay(x.end) : null }));
  for (let i = 0; i < rs.length; i++) {
    const r = rs[i];
    const e = r.e !== null ? r.e : Math.max(r.s + period - 1, Math.min(t, r.s + 9));
    if (n >= r.s && n <= e) return r.e === null && n > t ? 'predicted' : 'period';
  }
  if (!rs.length) return null;
  const last = rs[rs.length - 1].s;
  if (n < last) return null;
  const k = Math.floor((n - last) / cycle);
  const start = last + k * cycle;
  if (k >= 1 && n - start < period && n >= t) return 'predicted';
  const ov = start + cycle - 14;
  if (n === ov) return 'ovulation';
  if (n >= ov - 5 && n <= ov + 1) return 'fertile';
  return null;
}

// Jenis hari: 'period' | 'predicted' | 'ovulation' | 'fertile' | null
export function dayKind(date: string, periods: Period[], today: string, settings?: CycleSettings | null): DayKind {
  return dayKindWithStats(date, stats(periods, settings), today);
}

export function summary(periods: Period[] | null | undefined, today: string, settings?: CycleSettings | null): CycleSummary {
  const s = stats(periods, settings);
  if (!s.list.length) return { ...s, empty: true, phase: 'empty' };
  const last = s.list[s.list.length - 1];
  const t = toDay(today), start = toDay(last.start);
  const cycleDay = t - start + 1;
  const next = start + s.cycle;
  const kind = dayKindWithStats(today, s, today);
  let phase: Exclude<CyclePhase, 'empty'> = 'folikular';
  if (kind === 'period') phase = 'haid';
  else if (t >= next) phase = 'telat';
  else if (kind === 'ovulation' || kind === 'fertile') phase = 'subur';
  else if (t > next - 14) phase = 'luteal';
  return { ...s, phase, cycleDay, next: fromDay(next), daysLeft: next - t,
    ovulation: fromDay(next - 14 >= t ? next - 14 : next + s.cycle - 14), ongoing: !last.end && t - start < 10, last };
}

export type PeriodsResult = {periods: Period[]; error?: undefined} | {error: string; periods?: undefined};

export function addStart(periods: Period[], date: string, today: string, settings?: CycleSettings | null): PeriodsResult {
  const n = toDay(date);
  if (n > toDay(today)) return { error: 'Tanggalnya belum tiba.' };
  if (periods.some((x) => Math.abs(toDay(x.start) - n) < 10))
    return { error: 'Sudah ada haid yang mulai dalam 10 hari dari tanggal ini.' };
  const { period } = stats(periods, settings);
  const newer = periods.some((x) => toDay(x.start) > n);
  // Catatan lama yang disisipkan diberi tanggal selesai perkiraan supaya tidak "menggantung".
  const end = newer ? fromDay(Math.min(n + period - 1, toDay(today))) : null;
  const closed = periods.map((x) => (x.end || toDay(x.start) > n ? x : { ...x, end: fromDay(toDay(x.start) + period - 1) }));
  return { periods: [...closed, { start: date, end }] };
}

export function setEnd(periods: Period[], date: string, today: string): PeriodsResult {
  const n = toDay(date);
  if (n > toDay(today)) return { error: 'Tanggalnya belum tiba.' };
  const target = sorted(periods).reverse().find((x) => toDay(x.start) <= n);
  if (!target || n - toDay(target.start) > 13) return { error: 'Tidak ada haid yang mulai dalam 14 hari sebelum tanggal ini.' };
  return { periods: periods.map((x) => (x.start === target.start ? { ...x, end: date } : x)) };
}

export function fertileWindowForMonth(
  periods: Period[],
  settings: CycleSettings | null | undefined,
  y: number,
  m: number,
  today: string,
) {
  const s = stats(periods, settings);
  if (!s.list.length) {
    return { fertileDays: [], ovulationDays: [], summaryLabel: 'Catat haid untuk melihat prediksi masa subur.' };
  }
  const first = Date.UTC(y, m - 1, 1) / 864e5;
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const fertileDays: string[] = [];
  const ovulationDays: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = fromDay(first + i);
    const kind = dayKindWithStats(d, s, today);
    if (kind === 'fertile' || kind === 'ovulation') fertileDays.push(d);
    if (kind === 'ovulation') ovulationDays.push(d);
  }
  if (!fertileDays.length) {
    return { fertileDays, ovulationDays, summaryLabel: 'Tidak ada jendela subur di bulan ini.' };
  }
  const rangeText = fertileDays.length === 1
    ? fmt(fertileDays[0])
    : `${fmt(fertileDays[0])} – ${fmt(fertileDays[fertileDays.length - 1])}`;
  const ovText = ovulationDays.length ? ` · Ovulasi ${ovulationDays.map(fmt).join(', ')}` : '';
  return {
    fertileDays,
    ovulationDays,
    summaryLabel: `Prediksi subur: ${rangeText}${ovText}`,
  };
}

export function exampleData(today: string) {
  const t = toDay(today);
  return { example: true, logs: {}, periods: [75, 46, 17].map((ago) => ({ start: fromDay(t - ago), end: fromDay(t - ago + 4) })) };
}
