import { toDay, fromDay, fmt, stats, hasLog, type CycleSettings, type DayLog, type Period } from './cycle';
import { computeWellnessAverages, hasWellnessLog } from './wellness';

export interface HealthLog extends DayLog {
  bbtTemp?: number | null;
  cervicalMucus?: string | null;
  meds?: string[] | null;
  exercise?: string | null;
  sleepHours?: number | null;
  energy?: number | null;
  painLevel?: number | null;
  waterMl?: number | null;
}

export interface InsightData {
  periods?: Period[];
  logs?: Record<string, HealthLog | null | undefined>;
  settings?: CycleSettings & {name?: string | null};
  example?: boolean;
}

// Hanya melihat 6 catatan terakhir.
export function warnings(periods?: Period[] | null): string[] {
  const p = stats(periods).list.slice(-7);
  const out: string[] = [];
  p.forEach((x, i) => {
    if (i > 0) {
      const gap = toDay(x.start) - toDay(p[i - 1].start);
      if (gap < 21) out.push(`Siklus ${gap} hari sebelum ${fmt(x.start)}, lebih pendek dari 21 hari.`);
      if (gap > 35) out.push(`Siklus ${gap} hari sebelum ${fmt(x.start)}, lebih panjang dari 35 hari (atau ada haid yang belum dicatat).`);
    }
    if (x.end) {
      const len = toDay(x.end) - toDay(x.start) + 1;
      if (len > 7) out.push(`Haid mulai ${fmt(x.start)} berlangsung ${len} hari, lebih dari 7 hari.`);
    }
  });
  return out;
}

export function report(data: InsightData, today: string, consultNote = ''): string {
  const since = toDay(today) - 183;
  const s = stats(data.periods, data.settings);
  const full = (d: string) => `${fmt(d)} ${d.slice(0, 4)}`;
  const lines = ['RINGKASAN HAID (6 bulan terakhir)', `Dibuat ${full(today)} dari catatan sendiri`];
  if (data.example) lines.push('PERHATIAN: ini data contoh.');
  lines.push('', `Panjang siklus: ${s.cycle} hari`, `Lama haid: ${s.period} hari`, '', 'Riwayat haid:');
  const recent = s.list.filter((p) => toDay(p.start) >= since);
  recent.forEach((p) => lines.push(`- ${full(p.start)} s.d. ${p.end ? full(p.end) : 'belum ditandai selesai'}`));
  if (!recent.length) lines.push('- belum ada catatan');
  const days = Object.keys(data.logs || {}).filter((d) => {
    const l = data.logs![d];
    return toDay(d) >= since && l && (hasLog(l) || hasWellnessLog(l) || l.waterMl! > 0);
  }).sort();
  lines.push('', 'Catatan harian:');
  days.forEach((d) => {
    const l = data.logs![d]!;
    lines.push(`- ${full(d)}: ${[
      l.flow && `darah ${l.flow.toLowerCase()}`,
      l.mood && `perasaan ${l.mood}`,
      ...(l.symptoms || []),
      l.bbtTemp! > 0 && `suhu BBT ${l.bbtTemp}°C`,
      l.cervicalMucus && `cairan ${l.cervicalMucus.toLowerCase()}`,
      Array.isArray(l.meds) && l.meds.length > 0 && `obat/suplemen: ${l.meds.join(', ')}`,
      l.exercise && `olahraga: ${l.exercise.toLowerCase()}`,
      l.sleepHours! > 0 && `tidur ${l.sleepHours} jam`,
      l.energy! >= 1 && `energi ${l.energy}/5`,
      typeof l.painLevel === 'number' && l.painLevel > 0 && `nyeri ${l.painLevel}/5`,
      l.waterMl! > 0 && `air ${l.waterMl} ml`,
      l.sticker && `stiker ${l.sticker}`,
      l.note,
    ].filter(Boolean).join(', ')}`);
  });
  if (!days.length) lines.push('- belum ada catatan');
  const trimmedNote = String(consultNote || '').trim();
  if (trimmedNote) {
    lines.push('', 'Pertanyaan / catatan untuk dokter:', trimmedNote);
  }
  return lines.join('\n');
}

export function structuredDoctorSummary(data: InsightData, today: string) {
  const since = toDay(today) - 183;
  const s = stats(data.periods || [], data.settings || {});
  const full = (d: string) => `${fmt(d)} ${d.slice(0, 4)}`;

  const enrichedAll = s.list.map((p, idx) => {
    const prev = idx > 0 ? s.list[idx - 1] : null;
    const cycleGapDays = prev ? toDay(p.start) - toDay(prev.start) : null;
    const durationDays = p.end ? toDay(p.end) - toDay(p.start) + 1 : null;
    const durationFlag = durationDays === null ? 'active' : durationDays > 7 ? 'long' : 'normal';
    const gapFlag =
      cycleGapDays === null
        ? null
        : cycleGapDays < 21
          ? 'short'
          : cycleGapDays > 35
            ? 'long'
            : 'normal';
    return {
      start: p.start,
      end: p.end,
      startLabel: full(p.start),
      shortStartLabel: fmt(p.start),
      endLabel: p.end ? full(p.end) : 'Berlangsung',
      durationDays,
      durationFlag,
      cycleGapDays,
      gapFlag,
    };
  });

  const recentPeriods = enrichedAll
    .filter((p) => toDay(p.start) >= since)
    .reverse();

  const validGaps = recentPeriods
    .map((p) => p.cycleGapDays)
    .filter((g): g is number => typeof g === 'number' && g >= 10 && g <= 90);
  const cycleRange =
    validGaps.length > 0
      ? { min: Math.min(...validGaps), max: Math.max(...validGaps) }
      : null;

  const symptomCounts: Record<string, number> = {};
  const medsCounts: Record<string, number> = {};
  const exerciseCounts: Record<string, number> = {};
  const cervicalCounts: Record<string, number> = {};
  const moodCounts: Record<string, number> = {};
  const flowCounts: Record<string, number> = {};
  let loggedDays = 0;

  for (const [d, l] of Object.entries(data.logs || {})) {
    if (toDay(d) < since || !l) continue;
    if (!(hasLog(l) || hasWellnessLog(l) || l.waterMl! > 0)) continue;
    loggedDays += 1;
    (l.symptoms || []).forEach((sym) => {
      symptomCounts[sym] = (symptomCounts[sym] || 0) + 1;
    });
    if (Array.isArray(l.meds)) {
      l.meds.forEach((m) => {
        medsCounts[m] = (medsCounts[m] || 0) + 1;
      });
    }
    if (l.exercise) {
      exerciseCounts[l.exercise] = (exerciseCounts[l.exercise] || 0) + 1;
    }
    if (l.cervicalMucus) {
      cervicalCounts[l.cervicalMucus] = (cervicalCounts[l.cervicalMucus] || 0) + 1;
    }
    if (l.mood) {
      moodCounts[l.mood] = (moodCounts[l.mood] || 0) + 1;
    }
    if (l.flow) {
      flowCounts[l.flow] = (flowCounts[l.flow] || 0) + 1;
    }
  }

  const sortPairs = (obj: Record<string, number>, limit = 5) =>
    Object.entries(obj)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name, count]) => ({ name, count }));

  return {
    generatedLabel: full(today),
    patientName: (data.settings?.name || '').trim(),
    isExample: Boolean(data.example),
    avgCycle: s.cycle,
    avgPeriod: s.period,
    cycleSamples: s.samples,
    periodCount6m: recentPeriods.length,
    cycleRange,
    warnings: warnings(data.periods || []),
    recentPeriods,
    loggedDays,
    topSymptoms: sortPairs(symptomCounts, 6),
    topMeds: sortPairs(medsCounts, 5),
    topExercise: sortPairs(exerciseCounts, 4),
    topCervical: sortPairs(cervicalCounts, 4),
    moodBreakdown: sortPairs(moodCounts, 5),
    flowBreakdown: sortPairs(flowCounts, 4),
    wellness: computeWellnessAverages(data.logs, today, 183),
  };
}
