import React, {useEffect, useMemo, useState} from 'react';
import {Activity, CalendarDays, CheckCircle2, HeartPulse, TrendingUp} from 'lucide-react';
import {BULAN, fmt, stats, summary, toDay} from '../lib/cycle';
import {firstName} from '../lib/profil';
import {computeWellnessAverages} from '../lib/wellness';
import {Mascot} from './doodles';
import {InlineMarkdown, MarkdownText} from './MarkdownText';
import {TextSkeleton} from './skeleton';
import {BText, Button, C, Chip, Glyph, RoughLine, Sketch, MOOD_RAMP} from './theme';

type InsightTone = 'positive' | 'neutral' | 'attention';

type InsightPattern = {
  title: string;
  detail: string;
  tone: InsightTone;
};

type MonthlyInsight = {
  headline: string;
  summary: string;
  patterns: InsightPattern[];
  tips: string[];
  doctorNote?: string;
  dataBasis: string;
};

type CachedEntry = {
  insight: MonthlyInsight;
  generatedAt: string;
  signature: string;
};

type CacheMap = Record<string, CachedEntry>;

const CACHE_KEY = 'bulanku_ai_insights_v1';

const TONE_STYLE: Record<InsightTone, {bg: string; ink: string; border: string}> = {
  positive: {bg: C.muted, ink: C.ink, border: C.line},
  neutral: {bg: C.paper, ink: C.ink, border: C.line},
  // Kuning hanya untuk hal yang perlu diperhatikan.
  attention: {bg: C.sun, ink: C.amberInk, border: `color-mix(in srgb, ${C.amberInk} 24%, transparent)`},
};

const MOOD_META: Record<string, {label: string; color: string}> = {
  senang: {label: 'Senang', color: MOOD_RAMP.senang},
  biasa: {label: 'Biasa', color: MOOD_RAMP.biasa},
  kesal: {label: 'Kesal', color: MOOD_RAMP.kesal},
  sedih: {label: 'Sedih', color: MOOD_RAMP.sedih},
};

const PHASE_LABELS: Record<string, string> = {
  haid: 'Fase Haid',
  folikular: 'Fase Folikular',
  subur: 'Masa Subur',
  luteal: 'Fase Luteal',
  telat: 'Menunggu Haid',
  empty: 'Belum tercatat',
};

function readCache(): CacheMap {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeCache(map: CacheMap) {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function formatUpdatedAt(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${BULAN[d.getMonth()]} · ${hh}:${mm}`;
}

function phaseForDay(
  dayNum: number,
  periods: Array<{start: string; end?: string | null}>,
  avgCycle: number,
  avgPeriod: number,
): string {
  const sorted = [...periods].sort((a, b) => toDay(a.start) - toDay(b.start));
  for (let i = sorted.length - 1; i >= 0; i--) {
    const s = toDay(sorted[i].start);
    if (dayNum >= s) {
      const end = sorted[i].end ? toDay(sorted[i].end!) : s + avgPeriod - 1;
      if (dayNum <= end) return 'Haid';
      const nextStart = i + 1 < sorted.length ? toDay(sorted[i + 1].start) : s + avgCycle;
      const ov = nextStart - 14;
      if (dayNum >= ov - 5 && dayNum <= ov + 1) return 'Subur';
      if (dayNum > ov + 1) return 'Luteal';
      return 'Folikular';
    }
  }
  return 'Lainnya';
}

export const MonthlyInsightsCard = React.memo(function MonthlyInsightsCard({
  data,
  today,
  onGoLog,
  onAiUsed,
}: {
  data: any;
  today: string;
  onGoLog: () => void;
  onAiUsed?: () => void;
}) {
  const [rangeDays, setRangeDays] = useState<30 | 90>(30);
  const [cache, setCache] = useState<CacheMap>(() => readCache());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
  }, [rangeDays]);

  const analytics = useMemo(() => {
    const todayNum = toDay(today);
    const minDay = todayNum - (rangeDays - 1);
    const periods: Array<{start: string; end?: string | null}> = Array.isArray(data.periods)
      ? [...data.periods].sort((a, b) => toDay(a.start) - toDay(b.start))
      : [];
    const logs = data.logs || {};
    const cycleStats = stats(periods, data.settings || {});
    const cycleSummary = summary(periods, today, data.settings || {});

    // Cycle gaps & durations for regularity analysis
    const cycleGaps: Array<{label: string; days: number}> = [];
    for (let i = 1; i < periods.length; i++) {
      const gap = toDay(periods[i].start) - toDay(periods[i - 1].start);
      if (gap >= 15 && gap <= 60) {
        cycleGaps.push({
          label: `${fmt(periods[i - 1].start)} – ${fmt(periods[i].start)}`,
          days: gap,
        });
      }
    }
    const recentGaps = cycleGaps.slice(-5);
    const minGap = recentGaps.length ? Math.min(...recentGaps.map((g) => g.days)) : null;
    const maxGap = recentGaps.length ? Math.max(...recentGaps.map((g) => g.days)) : null;
    const variation = minGap !== null && maxGap !== null ? maxGap - minGap : null;

    let regularityLabel = 'Butuh 2+ siklus';
    let regularityTone: 'positive' | 'neutral' | 'attention' = 'neutral';
    if (variation !== null && recentGaps.length >= 2) {
      if (variation <= 3) {
        regularityLabel = `Sangat teratur (±${variation} hr)`;
        regularityTone = 'positive';
      } else if (variation <= 7) {
        regularityLabel = `Cukup stabil (±${variation} hr)`;
        regularityTone = 'neutral';
      } else {
        regularityLabel = `Bervariasi (${minGap}–${maxGap} hr)`;
        regularityTone = 'attention';
      }
    } else if (recentGaps.length === 1) {
      regularityLabel = `${recentGaps[0].days} hari (1 jarak)`;
    }

    const periodDurations = periods
      .filter((p) => p.end)
      .map((p) => toDay(p.end!) - toDay(p.start) + 1)
      .filter((d) => d >= 1 && d <= 15);
    const minDur = periodDurations.length ? Math.min(...periodDurations) : null;
    const maxDur = periodDurations.length ? Math.max(...periodDurations) : null;

    // Logs breakdown inside selected window
    let logCount = 0;
    const moodTally: Record<string, number> = {senang: 0, biasa: 0, kesal: 0, sedih: 0};
    let moodTotal = 0;
    const symptomMap: Record<string, {count: number; phases: Record<string, number>}> = {};
    let flowHeavyDays = 0;

    for (const [date, entry] of Object.entries(logs)) {
      const d = toDay(date);
      if (Number.isNaN(d) || d < minDay || d > todayNum) continue;
      const l: any = entry;
      if (!l) continue;
      const hasEntry =
        l.mood ||
        l.flow ||
        (Array.isArray(l.symptoms) && l.symptoms.length > 0) ||
        l.note ||
        l.sleepHours !== undefined ||
        l.energy !== undefined ||
        l.painLevel !== undefined ||
        l.bbtTemp !== undefined ||
        l.cervicalMucus ||
        (Array.isArray(l.meds) && l.meds.length > 0) ||
        l.exercise ||
        (l.waterMl ?? 0) > 0;
      if (!hasEntry) continue;
      logCount += 1;

      if (l.flow === 'banyak') flowHeavyDays += 1;

      if (l.mood && MOOD_META[l.mood]) {
        moodTally[l.mood] += 1;
        moodTotal += 1;
      }

      if (Array.isArray(l.symptoms) && l.symptoms.length > 0) {
        const phase = periods.length
          ? phaseForDay(d, periods, cycleStats.cycle, cycleStats.period)
          : 'Lainnya';
        l.symptoms.forEach((sym: string) => {
          if (!symptomMap[sym]) {
            symptomMap[sym] = {count: 0, phases: {}};
          }
          symptomMap[sym].count += 1;
          symptomMap[sym].phases[phase] = (symptomMap[sym].phases[phase] || 0) + 1;
        });
      }
    }

    const moodBreakdown = Object.entries(MOOD_META)
      .map(([id, meta]) => ({
        id,
        label: meta.label,
        color: meta.color,
        count: moodTally[id] || 0,
        pct: moodTotal > 0 ? Math.round(((moodTally[id] || 0) / moodTotal) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const topMood = moodTotal > 0 ? moodBreakdown[0] : null;

    const topSymptoms = Object.entries(symptomMap)
      .map(([name, info]) => {
        const topPhase = Object.entries(info.phases).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
        return {name, count: info.count, topPhase};
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const consistencyPct = Math.min(100, Math.round((logCount / rangeDays) * 100));
    const periodCount = periods.length;
    const wellness = computeWellnessAverages(logs, today, rangeDays);
    const signature = `${today}|${rangeDays}|${periodCount}|${logCount}|${data.updatedAt || 0}|${data.example ? 'ex' : 'real'}`;

    return {
      logCount,
      periodCount,
      consistencyPct,
      hasEnoughData: logCount > 0 || periodCount > 0,
      signature,
      avgCycle: cycleStats.cycle,
      avgPeriod: cycleStats.period,
      minDur,
      maxDur,
      regularityLabel,
      regularityTone,
      recentGaps,
      variation,
      cycleSummary,
      moodBreakdown,
      moodTotal,
      topMood,
      topSymptoms,
      flowHeavyDays,
      wellness,
    };
  }, [data, today, rangeDays]);

  const cacheKey = String(rangeDays);
  const current = cache[cacheKey];
  const isOutdated = !!current && current.signature !== analytics.signature;

  const generateInsight = async () => {
    if (!analytics.hasEnoughData || loading) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/ai-insights', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          today,
          rangeDays,
          name: firstName(data),
          example: !!data.example,
          periods: data.periods || [],
          logs: data.logs || {},
          settings: {
            cycleLength: data.settings?.cycle ?? data.settings?.cycleLength,
            periodLength: data.settings?.period ?? data.settings?.periodLength,
          },
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body?.error || 'Gagal membuat analisis pola. Silakan coba lagi.');
        setLoading(false);
        return;
      }

      if (!body?.insight || typeof body.insight.summary !== 'string') {
        setError('Format analisis belum lengkap. Silakan coba lagi.');
        setLoading(false);
        return;
      }

      const nextEntry: CachedEntry = {
        insight: {
          headline: String(body.insight.headline || 'Ringkasan pola bulananmu'),
          summary: String(body.insight.summary || ''),
          patterns: Array.isArray(body.insight.patterns)
            ? body.insight.patterns.slice(0, 4).map((p: any) => ({
                title: String(p?.title || ''),
                detail: String(p?.detail || ''),
                tone: p?.tone === 'positive' || p?.tone === 'attention' ? p.tone : 'neutral',
              }))
            : [],
          tips: Array.isArray(body.insight.tips)
            ? body.insight.tips.slice(0, 3).map((t: any) => String(t))
            : [],
          doctorNote: body.insight.doctorNote ? String(body.insight.doctorNote).trim() : '',
          dataBasis: String(body.insight.dataBasis || `${rangeDays} hari terakhir`),
        },
        generatedAt: body.generatedAt || new Date().toISOString(),
        signature: analytics.signature,
      };

      const nextCache = {...cache, [cacheKey]: nextEntry};
      setCache(nextCache);
      writeCache(nextCache);
      onAiUsed?.();
    } catch {
      setError('Tidak bisa terhubung ke layanan analisis. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const maxSymptomVal = analytics.topSymptoms[0]?.count || 1;
  const maxGapVal = Math.max(35, ...analytics.recentGaps.map((g) => g.days));

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Global Range Toolbar & Overview */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-footnote font-medium" style={{color: C.soft}}>
          <span className="bk-tabular">{analytics.periodCount} haid tercatat</span>
          <span aria-hidden="true">·</span>
          <span className="bk-tabular">
            {analytics.logCount} hari jurnal ({rangeDays} hari terakhir)
          </span>
          {data.example && (
            <>
              <span aria-hidden="true">·</span>
              <span>Data contoh</span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2" role="group" aria-label="Rentang waktu analisis">
          <Chip
            label="30 hari"
            on={rangeDays === 30}
            fill={C.line}
            onPress={() => setRangeDays(30)}
          />
          <Chip
            label="90 hari"
            on={rangeDays === 90}
            fill={C.line}
            onPress={() => setRangeDays(90)}
          />
        </div>
      </div>

      {/* 4-Card Key Analytics Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Sketch fill={C.card} pad={18} lift={1}>
          <BText variant="caption1" color={C.soft} weight={600} style={{display: 'block'}}>
            Rata-rata siklus
          </BText>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <BText title variant="title2" weight={700} color={C.ink} tabular>
              {analytics.avgCycle}
            </BText>
            <BText variant="footnote" color={C.soft}>
              hari
            </BText>
          </div>
          <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 4}}>
            {analytics.regularityLabel}
          </BText>
        </Sketch>

        <Sketch fill={C.card} pad={18} lift={1}>
          <BText variant="caption1" color={C.soft} weight={600} style={{display: 'block'}}>
            Durasi haid
          </BText>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <BText title variant="title2" weight={700} color={C.ink} tabular>
              {analytics.avgPeriod}
            </BText>
            <BText variant="footnote" color={C.soft}>
              hari
            </BText>
          </div>
          <BText variant="caption1" color={C.soft} tabular style={{display: 'block', marginTop: 4}}>
            {analytics.minDur !== null && analytics.maxDur !== null
              ? analytics.minDur === analytics.maxDur
                ? `Stabil ${analytics.minDur} hari`
                : `Rentang ${analytics.minDur}–${analytics.maxDur} hari`
              : 'Mengikuti pengaturan awal'}
          </BText>
        </Sketch>

        <Sketch fill={C.card} pad={18} lift={1}>
          <BText variant="caption1" color={C.soft} weight={600} style={{display: 'block'}}>
            Konsistensi jurnal
          </BText>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <BText title variant="title2" weight={700} color={C.ink} tabular>
              {analytics.consistencyPct}%
            </BText>
          </div>
          <BText variant="caption1" color={C.soft} tabular style={{display: 'block', marginTop: 4}}>
            {analytics.logCount} dari {rangeDays} hari terisi
          </BText>
        </Sketch>

        <Sketch fill={C.card} pad={18} lift={1}>
          <BText variant="caption1" color={C.soft} weight={600} style={{display: 'block'}}>
            Suasana hati terbanyak
          </BText>
          <div className="mt-1.5">
            <BText title variant="title3" weight={700} color={C.ink}>
              {analytics.topMood ? analytics.topMood.label : 'Belum ada'}
            </BText>
          </div>
          <BText variant="caption1" color={C.soft} tabular style={{display: 'block', marginTop: 4}}>
            {analytics.topMood
              ? `${analytics.topMood.count} hari (${analytics.topMood.pct}%)`
              : 'Catat mood di Beranda'}
          </BText>
        </Sketch>
      </div>

      {/* Compact Wellness & Hydration Averages Strip */}
      {(analytics.wellness.avgWaterMl !== null ||
        analytics.wellness.avgSleep !== null ||
        analytics.wellness.avgEnergy !== null ||
        analytics.wellness.avgPain !== null ||
        analytics.wellness.avgBbt !== null) && (
        <div
          className={`grid grid-cols-2 gap-3 ${analytics.wellness.avgBbt !== null ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}
        >
          <Sketch fill={C.card} pad={14} lift={0}>
            <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
              Rata-rata air
            </BText>
            <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
              {analytics.wellness.avgWaterMl !== null
                ? `${analytics.wellness.avgWaterMl.toLocaleString('id-ID')} ml`
                : '—'}
            </BText>
            <BText variant="caption1" color={C.soft} tabular>
              {analytics.wellness.waterCount > 0 ? `${analytics.wellness.waterCount} hr tercatat` : 'Belum dicatat'}
            </BText>
          </Sketch>

          <Sketch fill={C.card} pad={14} lift={0}>
            <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
              Rata-rata tidur
            </BText>
            <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
              {analytics.wellness.avgSleep !== null ? `${analytics.wellness.avgSleep} jam` : '—'}
            </BText>
            <BText variant="caption1" color={C.soft} tabular>
              {analytics.wellness.sleepCount > 0 ? `${analytics.wellness.sleepCount} hr tercatat` : 'Belum dicatat'}
            </BText>
          </Sketch>

          <Sketch fill={C.card} pad={14} lift={0}>
            <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
              Rata-rata energi
            </BText>
            <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
              {analytics.wellness.avgEnergy !== null ? `${analytics.wellness.avgEnergy} / 5` : '—'}
            </BText>
            <BText variant="caption1" color={C.soft} tabular>
              {analytics.wellness.energyCount > 0 ? `${analytics.wellness.energyCount} hr tercatat` : 'Belum dicatat'}
            </BText>
          </Sketch>

          <Sketch fill={C.card} pad={14} lift={0}>
            <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
              Rata-rata nyeri
            </BText>
            <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
              {analytics.wellness.avgPain !== null ? `${analytics.wellness.avgPain} / 5` : '—'}
            </BText>
            <BText variant="caption1" color={C.soft} tabular>
              {analytics.wellness.painCount > 0 ? `${analytics.wellness.painCount} hr tercatat` : 'Belum dicatat'}
            </BText>
          </Sketch>

          {analytics.wellness.avgBbt !== null && (
            <Sketch fill={C.card} pad={14} lift={0}>
              <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
                Rata-rata BBT
              </BText>
              <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
                {analytics.wellness.avgBbt.toFixed(2)} °C
              </BText>
              <BText variant="caption1" color={C.soft} tabular>
                {`${analytics.wellness.bbtCount} hr tercatat`}
              </BText>
            </Sketch>
          )}
        </div>
      )}

      {/* Personalized AI Insights Card */}
      <Sketch fill={C.card} pad={22} lift={1}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              aria-hidden="true"
              style={{
                position: 'relative',
                flexShrink: 0,
                width: 72,
                height: 72,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  inset: -4,
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, color-mix(in srgb, #CFE4F2 52%, transparent) 0%, transparent 72%)',
                  pointerEvents: 'none',
                }}
              />
              <span style={{position: 'relative', zIndex: 1, display: 'flex'}}>
                <Mascot phase="analisis" size={64} animate />
              </span>
            </div>
            <div className="space-y-1">
              <BText title variant="body" weight={700} color={C.ink} style={{display: 'block', letterSpacing: '-0.02em'}}>
                Ringkasan &amp; pola bulanan
              </BText>
              <BText
                variant="footnote"
                color={C.soft}
                style={{display: 'block', lineHeight: 1.5, maxWidth: 520}}
              >
                Wawasan kesehatan dari catatan siklus, suasana hati, dan keluhanmu.
              </BText>
            </div>
          </div>

          {analytics.hasEnoughData && (
            <div className="flex shrink-0 items-center">
              <Button
                label={
                  loading
                    ? 'Menganalisis...'
                    : current
                      ? isOutdated
                        ? 'Perbarui analisis'
                        : 'Analisis ulang'
                      : 'Buat analisis pola'
                }
                size="sm"
                fill={current ? C.card : C.ink}
                color={current ? C.ink : C.paper}
                stroke={current ? C.line : C.ink}
                disabled={loading}
                onPress={generateInsight}
              />
            </div>
          )}
        </div>

        <RoughLine color={C.line} style={{margin: '16px 0'}} />

        {!analytics.hasEnoughData ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <BText variant="callout" color={C.soft} style={{maxWidth: 440, lineHeight: 1.5}}>
              Belum ada catatan haid atau jurnal harian untuk dianalisis. Catat hari pertama haid,
              perasaan, atau keluhanmu agar Binar bisa merangkum pola bulanan yang personal.
            </BText>
            <Button label="Mulai catat di Beranda" size="sm" fill={C.muted} onPress={onGoLog} />
          </div>
        ) : loading ? (
          <div className="space-y-3 py-2">
            <BText variant="subheadline" color={C.soft} style={{display: 'block'}}>
              Binar sedang membaca pola siklus, suasana hati, dan keluhanmu…
            </BText>
            <TextSkeleton lines={4} label="Menganalisis pola" />
          </div>
        ) : error ? (
          <div
            style={{
              backgroundColor: C.sun,
              borderRadius: 16,
              padding: '12px 12px',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{display: 'flex', alignItems: 'flex-start', gap: 8, flex: '1 1 220px'}}>
              <Glyph name="alert" size={20} color={C.amberInk} />
              <BText variant="subheadline" color={C.amberInk}>
                {error}
              </BText>
            </div>
            <Button label="Coba lagi" size="sm" fill={C.card} onPress={generateInsight} />
          </div>
        ) : current ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <BText title variant="body" weight={700} color={C.ink} style={{display: 'block', letterSpacing: '-0.02em'}}>
                {current.insight.headline}
              </BText>
              <MarkdownText
                text={current.insight.summary}
                color={C.ink}
                fontSize={14.5}
                lineHeight={1.58}
                compact
              />
            </div>

            {current.insight.patterns.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-1.5">
                  <TrendingUp size={15} color={C.soft} />
                  <BText title variant="callout" weight={700} color={C.ink}>
                    Pola yang terlihat
                  </BText>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {current.insight.patterns.map((p, idx) => {
                    const tone = TONE_STYLE[p.tone] || TONE_STYLE.neutral;
                    return (
                      <div
                        key={`${p.title}-${idx}`}
                        style={{
                          backgroundColor: tone.bg,
                          border: `1px solid ${tone.border}`,
                          borderRadius: 16,
                          padding: '12px 12px',
                        }}
                      >
                        <BText
                          variant="callout"
                          weight={800}
                          color={tone.ink}
                          style={{display: 'block', marginBottom: 4}}
                        >
                          {p.title}
                        </BText>
                        <BText variant="subheadline" color={C.ink} style={{display: 'block', lineHeight: 1.44}}>
                          <InlineMarkdown text={p.detail} />
                        </BText>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {current.insight.tips.length > 0 && (
              <div className="space-y-2">
                <BText title variant="callout" weight={700} color={C.ink} style={{display: 'block'}}>
                  Saran untukmu
                </BText>
                <ul className="m-0 list-none space-y-2 p-0">
                  {current.insight.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <CheckCircle2
                        size={16}
                        color={C.soft}
                        style={{marginTop: 2, flexShrink: 0}}
                      />
                      <BText variant="footnote" color={C.ink} style={{lineHeight: 1.5}}>
                        <InlineMarkdown text={tip} />
                      </BText>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {!!current.insight.doctorNote && (
              <div
                style={{
                  backgroundColor: C.sun,
                  borderRadius: 16,
                  padding: '12px 12px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <span style={{marginTop: 2, flexShrink: 0}}>
                  <Glyph name="alert" size={18} color={C.amberInk} />
                </span>
                <BText variant="subheadline" color={C.amberInk} style={{lineHeight: 1.45}}>
                  <InlineMarkdown text={current.insight.doctorNote} />
                </BText>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3" style={{borderColor: C.line}}>
              <BText variant="footnote" color={C.soft}>
                {current.insight.dataBasis}
                {current.generatedAt ? ` · Diperbarui ${formatUpdatedAt(current.generatedAt)}` : ''}
              </BText>
              <BText variant="footnote" color={C.soft}>
                Bukan diagnosis medis.
              </BText>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 py-1 sm:flex-row sm:items-center sm:justify-between">
            <BText variant="subheadline" color={C.soft} style={{lineHeight: 1.5, maxWidth: 560}}>
              Ketuk <strong>Buat analisis pola</strong> di atas untuk merangkum keteraturan siklus,
              perubahan suasana hati, gejala dominan, dan saran perawatan diri dari catatanmu.
            </BText>
          </div>
        )}
      </Sketch>

      {/* Instant Quantitative Breakdown: 2-Column Analytical Cards */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-5">
        {/* Column 1: Cycle Rhythm & Upcoming Window */}
        <div className="space-y-4 md:col-span-6">
          <Sketch pad={20} lift={1}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarDays size={16} color={C.soft} />
                <BText title variant="callout" weight={700} color={C.ink}>
                  Ritme &amp; prediksi siklus
                </BText>
              </div>
              <BText variant="caption1" weight={500} color={C.soft}>
                {PHASE_LABELS[analytics.cycleSummary.phase || 'empty'] || 'Fase aktif'}
              </BText>
            </div>

            {!analytics.cycleSummary.empty ? (
              <div className="grid grid-cols-2 gap-3">
                <div
                  className="rounded-xl p-3"
                  style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                >
                  <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
                    Siklus berjalan
                  </BText>
                  <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
                    Hari ke-{analytics.cycleSummary.cycleDay}
                  </BText>
                  <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 2}}>
                    {PHASE_LABELS[analytics.cycleSummary.phase || 'empty']}
                  </BText>
                </div>

                <div
                  className="rounded-xl p-3"
                  style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                >
                  <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
                    Perkiraan haid berikutnya
                  </BText>
                  <BText title variant="body" weight={700} color={C.ink} tabular style={{display: 'block', marginTop: 2}}>
                    {fmt(analytics.cycleSummary.next)}
                  </BText>
                  <BText variant="caption1" color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
                    {analytics.cycleSummary.daysLeft > 0
                      ? `${analytics.cycleSummary.daysLeft} hari lagi`
                      : analytics.cycleSummary.daysLeft === 0
                        ? 'Diperkirakan hari ini'
                        : `Lewat ${Math.abs(analytics.cycleSummary.daysLeft)} hari`}
                  </BText>
                </div>
              </div>
            ) : (
              <BText variant="footnote" color={C.soft} style={{display: 'block'}}>
                Catat minimal 1 tanggal haid untuk melihat prediksi fase subur dan haid berikutnya.
              </BText>
            )}

            <RoughLine color={C.line} style={{margin: '12px 0 12px'}} />

            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <TrendingUp size={15} color={C.soft} />
                <BText variant="footnote" weight={700} color={C.ink}>
                  Riwayat panjang antar-siklus
                </BText>
              </div>
              {analytics.recentGaps.length > 0 && (
                <BText variant="caption1" color={C.soft} tabular>
                  {analytics.recentGaps.length} jarak terakhir
                </BText>
              )}
            </div>

            {analytics.recentGaps.length === 0 ? (
              <BText variant="footnote" color={C.soft}>
                Catat minimal 2 siklus haid untuk membandingkan kestabilan panjang siklusmu.
              </BText>
            ) : (
              <div className="space-y-2">
                {analytics.recentGaps.map((gap, i) => {
                  const widthPct = Math.min(100, Math.max(18, Math.round((gap.days / maxGapVal) * 100)));
                  return (
                    <div key={`${gap.label}-${i}`} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <BText variant="caption1" color={C.soft}>
                          {gap.label}
                        </BText>
                        <BText variant="footnote" weight={800} tabular color={C.ink}>
                          {gap.days} hari
                        </BText>
                      </div>
                      <div
                        style={{
                          height: 8,
                          borderRadius: 999,
                          backgroundColor: C.line,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${widthPct}%`,
                            height: '100%',
                            borderRadius: 999,
                            backgroundColor: C.ink,
                            opacity: 0.72,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Sketch>
        </div>

        {/* Column 2: Mood Distribution & Symptom Phase Hotspots */}
        <div className="space-y-4 md:col-span-6">
          <Sketch pad={20} lift={1}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartPulse size={16} color={C.soft} />
                <BText title variant="callout" weight={700} color={C.ink}>
                  Peta suasana hati ({rangeDays} hari)
                </BText>
              </div>
              <BText variant="caption1" color={C.soft} tabular>
                {analytics.moodTotal} hari
              </BText>
            </div>

            {analytics.moodTotal === 0 ? (
              <BText variant="footnote" color={C.soft}>
                Belum ada catatan suasana hati dalam {rangeDays} hari terakhir.
              </BText>
            ) : (
              <div className="space-y-3">
                {analytics.moodBreakdown.map((m) => (
                  <div key={m.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <BText variant="footnote" weight={600} color={C.ink}>
                        {m.label}
                      </BText>
                      <BText variant="caption1" color={C.soft} tabular>
                        {m.count} hari · {m.pct}%
                      </BText>
                    </div>
                    <div
                      style={{
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: C.paper,
                        border: `1px solid ${C.line}`,
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: `${m.pct}%`,
                          height: '100%',
                          borderRadius: 999,
                          backgroundColor: m.color,
                          opacity: m.count > 0 ? 0.86 : 0,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <RoughLine color={C.line} style={{margin: '12px 0 12px'}} />

            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Activity size={16} color={C.soft} />
                <BText title variant="callout" weight={700} color={C.ink}>
                  Gejala tersering &amp; fase munculnya
                </BText>
              </div>
              {analytics.flowHeavyDays > 0 && (
                <BText variant="caption1" color={C.soft} tabular>
                  {analytics.flowHeavyDays} hr aliran deras
                </BText>
              )}
            </div>

            {analytics.topSymptoms.length === 0 ? (
              <BText variant="footnote" color={C.soft}>
                Belum ada keluhan fisik yang tercatat pada rentang {rangeDays} hari ini.
              </BText>
            ) : (
              <div className="space-y-2">
                {analytics.topSymptoms.map((sym) => {
                  const pct = Math.max(14, Math.round((sym.count / maxSymptomVal) * 100));
                  return (
                    <div key={sym.name} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <BText variant="footnote" weight={800} color={C.ink}>
                          {sym.name}
                        </BText>
                        <BText variant="caption1" color={C.soft} tabular>
                          {sym.topPhase && sym.topPhase !== 'Lainnya'
                            ? `Sering di fase ${sym.topPhase} · `
                            : ''}
                          {sym.count}×
                        </BText>
                      </div>
                      <div
                        style={{
                          height: 8,
                          borderRadius: 999,
                          backgroundColor: C.line,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            borderRadius: 999,
                            backgroundColor: C.berry,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Sketch>
        </div>
      </div>
    </div>
  );
});
