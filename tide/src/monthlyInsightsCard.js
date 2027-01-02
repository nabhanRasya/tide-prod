import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { fetchAiInsights } from './ai';
import { computeWellnessAverages } from './wellness';
import { BULAN, fmt, stats, summary, toDay } from './cycle';
import { Mascot } from './doodles';
import { firstName } from './profil';
import { BText, Button, C, Chip, Glyph, MOOD_RAMP, RoughLine, Sketch } from './theme';

const CACHE_KEY = 'tide_ai_insights_v1';

const TONE_STYLE = {
  positive: { get bg() { return C.lilac; }, get ink() { return C.berryHover; }, get border() { return `${C.violet}33`; } },
  neutral: { get bg() { return C.paper; }, get ink() { return C.ink; }, get border() { return C.line; } },
  attention: { get bg() { return C.sun; }, get ink() { return C.amberInk; }, get border() { return `${C.amberInk}33`; } },
};

const MOOD_META = {
  senang: { label: 'Senang', color: MOOD_RAMP.senang },
  biasa: { label: 'Biasa', color: MOOD_RAMP.biasa },
  kesal: { label: 'Kesal', color: MOOD_RAMP.kesal },
  sedih: { label: 'Sedih', color: MOOD_RAMP.sedih },
};

const PHASE_LABELS = {
  haid: 'Fase Haid',
  folikular: 'Fase Folikular',
  subur: 'Masa Subur',
  luteal: 'Fase Luteal',
  telat: 'Menunggu Haid',
  empty: 'Belum tercatat',
};

function formatUpdatedAt(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${BULAN[d.getMonth()]} · ${hh}:${mm}`;
}

function phaseForDay(dayNum, periods, avgCycle, avgPeriod) {
  const sorted = [...periods].sort((a, b) => toDay(a.start) - toDay(b.start));
  for (let i = sorted.length - 1; i >= 0; i--) {
    const s = toDay(sorted[i].start);
    if (dayNum >= s) {
      const end = sorted[i].end ? toDay(sorted[i].end) : s + avgPeriod - 1;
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

export const MonthlyInsightsCard = React.memo(function MonthlyInsightsCard({ data, today, onGoLog, onAiUsed }) {
  const [rangeDays, setRangeDays] = useState(30);
  const [cache, setCache] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(CACHE_KEY)
      .then((raw) => {
        if (raw) setCache(JSON.parse(raw) || {});
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setError('');
  }, [rangeDays]);

  const analytics = useMemo(() => {
    const todayNum = toDay(today);
    const minDay = todayNum - (rangeDays - 1);
    const periods = Array.isArray(data.periods) ? [...data.periods].sort((a, b) => toDay(a.start) - toDay(b.start)) : [];
    const logs = data.logs || {};
    const cycleStats = stats(periods, data.settings || {});
    const cycleSummary = summary(periods, today, data.settings || {});

    const cycleGaps = [];
    for (let i = 1; i < periods.length; i++) {
      const gap = toDay(periods[i].start) - toDay(periods[i - 1].start);
      if (gap >= 15 && gap <= 60) {
        cycleGaps.push({ label: `${fmt(periods[i - 1].start)} – ${fmt(periods[i].start)}`, days: gap });
      }
    }
    const recentGaps = cycleGaps.slice(-5);
    const minGap = recentGaps.length ? Math.min(...recentGaps.map((g) => g.days)) : null;
    const maxGap = recentGaps.length ? Math.max(...recentGaps.map((g) => g.days)) : null;
    const variation = minGap !== null && maxGap !== null ? maxGap - minGap : null;

    let regularityLabel = 'Butuh 2+ siklus';
    if (variation !== null && recentGaps.length >= 2) {
      if (variation <= 3) regularityLabel = `Sangat teratur (±${variation} hr)`;
      else if (variation <= 7) regularityLabel = `Cukup stabil (±${variation} hr)`;
      else regularityLabel = `Bervariasi (${minGap}–${maxGap} hr)`;
    } else if (recentGaps.length === 1) {
      regularityLabel = `${recentGaps[0].days} hari (1 jarak)`;
    }

    const periodDurations = periods.filter((p) => p.end).map((p) => toDay(p.end) - toDay(p.start) + 1).filter((d) => d >= 1 && d <= 15);
    const minDur = periodDurations.length ? Math.min(...periodDurations) : null;
    const maxDur = periodDurations.length ? Math.max(...periodDurations) : null;

    let logCount = 0;
    const moodTally = { senang: 0, biasa: 0, kesal: 0, sedih: 0 };
    let moodTotal = 0;
    const symptomMap = {};
    let flowHeavyDays = 0;

    for (const [date, l] of Object.entries(logs)) {
      const d = toDay(date);
      if (Number.isNaN(d) || d < minDay || d > todayNum || !l) continue;
      if (!(l.mood || l.flow || (Array.isArray(l.symptoms) && l.symptoms.length > 0) || l.note || l.sleepHours !== undefined || l.energy !== undefined || l.painLevel !== undefined || l.bbtTemp !== undefined || l.cervicalMucus || (Array.isArray(l.meds) && l.meds.length > 0) || l.exercise || (l.waterMl ?? 0) > 0)) continue;
      logCount += 1;
      if (l.flow === 'Banyak' || l.flow === 'banyak') flowHeavyDays += 1;
      if (l.mood && MOOD_META[l.mood]) {
        moodTally[l.mood] += 1;
        moodTotal += 1;
      }
      if (Array.isArray(l.symptoms) && l.symptoms.length > 0) {
        const phase = periods.length ? phaseForDay(d, periods, cycleStats.cycle, cycleStats.period) : 'Lainnya';
        l.symptoms.forEach((sym) => {
          if (!symptomMap[sym]) symptomMap[sym] = { count: 0, phases: {} };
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

    const topSymptoms = Object.entries(symptomMap)
      .map(([name, info]) => ({
        name,
        count: info.count,
        topPhase: Object.entries(info.phases).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      logCount,
      periodCount: periods.length,
      consistencyPct: Math.min(100, Math.round((logCount / rangeDays) * 100)),
      hasEnoughData: logCount > 0 || periods.length > 0,
      signature: `${today}|${rangeDays}|${periods.length}|${logCount}|${data.updatedAt || 0}|${data.example ? 'ex' : 'real'}`,
      avgCycle: cycleStats.cycle,
      avgPeriod: cycleStats.period,
      minDur,
      maxDur,
      regularityLabel,
      recentGaps,
      cycleSummary,
      moodBreakdown,
      moodTotal,
      topMood: moodTotal > 0 ? moodBreakdown[0] : null,
      topSymptoms,
      flowHeavyDays,
      wellness: computeWellnessAverages(logs, today, rangeDays),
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
      const body = await fetchAiInsights({
        today,
        rangeDays,
        name: firstName(data),
        example: !!data.example,
        periods: data.periods || [],
        logs: data.logs || {},
        settings: {
          cycleLength: data.settings?.cycle,
          periodLength: data.settings?.period,
        },
      });
      if (!body?.insight || typeof body.insight.summary !== 'string') {
        setError('Format analisis belum lengkap. Silakan coba lagi.');
        return;
      }
      const nextEntry = {
        insight: {
          headline: String(body.insight.headline || 'Ringkasan pola bulananmu'),
          summary: String(body.insight.summary || ''),
          patterns: Array.isArray(body.insight.patterns)
            ? body.insight.patterns.slice(0, 4).map((p) => ({
                title: String(p?.title || ''),
                detail: String(p?.detail || ''),
                tone: p?.tone === 'positive' || p?.tone === 'attention' ? p.tone : 'neutral',
              }))
            : [],
          tips: Array.isArray(body.insight.tips) ? body.insight.tips.slice(0, 3).map((t) => String(t)) : [],
          doctorNote: body.insight.doctorNote ? String(body.insight.doctorNote).trim() : '',
          dataBasis: String(body.insight.dataBasis || `${rangeDays} hari terakhir`),
        },
        generatedAt: body.generatedAt || new Date().toISOString(),
        signature: analytics.signature,
      };
      const nextCache = { ...cache, [cacheKey]: nextEntry };
      setCache(nextCache);
      AsyncStorage.setItem(CACHE_KEY, JSON.stringify(nextCache)).catch(() => {});
      onAiUsed?.();
    } catch (err) {
      setError(err?.message || 'Tidak bisa terhubung ke layanan analisis. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const maxSymptomVal = analytics.topSymptoms[0]?.count || 1;
  const maxGapVal = Math.max(35, ...analytics.recentGaps.map((g) => g.days));

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <BText variant="footnote" weight={700} color={C.soft} tabular>
          {analytics.periodCount} haid tercatat · {analytics.logCount} hari jurnal ({rangeDays} hari terakhir)
        </BText>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Chip label="30 hari" on={rangeDays === 30} fill={C.lilac} onPress={() => setRangeDays(30)} />
          <Chip label="90 hari" on={rangeDays === 90} fill={C.lilac} onPress={() => setRangeDays(90)} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Sketch fill={C.card} pad={13} lift={2} style={{ width: '48.2%' }}>
          <BText variant="caption1" color={C.soft} weight={800}>Rata-rata siklus</BText>
          <BText title variant="title2" tabular>{analytics.avgCycle} hr</BText>
          <BText variant="caption1" color={C.soft}>{analytics.regularityLabel}</BText>
        </Sketch>
        <Sketch fill={C.card} pad={13} lift={2} style={{ width: '48.2%' }}>
          <BText variant="caption1" color={C.soft} weight={800}>Durasi haid</BText>
          <BText title variant="title2" tabular>{analytics.avgPeriod} hr</BText>
          <BText variant="caption1" color={C.soft} tabular>
            {analytics.minDur !== null && analytics.maxDur !== null
              ? analytics.minDur === analytics.maxDur ? `Stabil ${analytics.minDur} hari` : `Rentang ${analytics.minDur}–${analytics.maxDur} hari`
              : 'Mengikuti pengaturan awal'}
          </BText>
        </Sketch>
        <Sketch fill={C.card} pad={13} lift={2} style={{ width: '48.2%' }}>
          <BText variant="caption1" color={C.soft} weight={800}>Konsistensi jurnal</BText>
          <BText title variant="title2" tabular>{analytics.consistencyPct}%</BText>
          <BText variant="caption1" color={C.soft} tabular>{analytics.logCount} dari {rangeDays} hari terisi</BText>
        </Sketch>
        <Sketch fill={C.card} pad={13} lift={2} style={{ width: '48.2%' }}>
          <BText variant="caption1" color={C.soft} weight={800}>Suasana hati terbanyak</BText>
          <BText title variant="title3">{analytics.topMood ? analytics.topMood.label : 'Belum ada'}</BText>
          <BText variant="caption1" color={C.soft} tabular>
            {analytics.topMood ? `${analytics.topMood.count} hari (${analytics.topMood.pct}%)` : 'Catat mood di Beranda'}
          </BText>
        </Sketch>
      </View>

      {['avgWaterMl', 'avgSleep', 'avgEnergy', 'avgPain', 'avgBbt'].some((k) => analytics.wellness[k] !== null) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {[
            ['Rata-rata air', analytics.wellness.avgWaterMl, (v) => `${v.toLocaleString('id-ID')} ml`, analytics.wellness.waterCount],
            ['Rata-rata tidur', analytics.wellness.avgSleep, (v) => `${v} jam`, analytics.wellness.sleepCount],
            ['Rata-rata energi', analytics.wellness.avgEnergy, (v) => `${v} / 5`, analytics.wellness.energyCount],
            ['Rata-rata nyeri', analytics.wellness.avgPain, (v) => `${v} / 5`, analytics.wellness.painCount],
            ...(analytics.wellness.avgBbt !== null ? [['Rata-rata BBT', analytics.wellness.avgBbt, (v) => `${v.toFixed(2)} °C`, analytics.wellness.bbtCount]] : []),
          ].map(([label, value, show, count]) => (
            <Sketch key={label} pad={13} lift={0} style={{ width: '48.2%' }}>
              <BText variant="caption1" color={C.soft}>{label}</BText>
              <BText title variant="body" tabular>{value !== null ? show(value) : '—'}</BText>
              <BText variant="caption1" color={C.soft} tabular>{count > 0 ? `${count} hr tercatat` : 'Belum dicatat'}</BText>
            </Sketch>
          ))}
        </View>
      )}

      <Sketch pad={16} lift={2.5}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mascot phase="analisis" size={44} animate={false} />
          <View style={{ flex: 1 }}>
            <BText title variant="title3">Ringkasan & pola bulanan</BText>
            <BText variant="footnote" color={C.soft}>Wawasan kesehatan dari catatan siklus, suasana hati, dan keluhanmu.</BText>
          </View>
        </View>

        {analytics.hasEnoughData && (
          <View style={{ marginTop: 12 }}>
            <Button
              label={loading ? 'Menganalisis...' : current ? (isOutdated ? 'Perbarui analisis' : 'Analisis ulang') : 'Buat analisis pola'}
              size="sm"
              fill={current ? C.card : C.berry}
              color={current ? C.ink : '#FFFFFF'}
              disabled={loading}
              onPress={generateInsight}
            />
          </View>
        )}

        <RoughLine style={{ marginVertical: 12 }} />

        {!analytics.hasEnoughData ? (
          <View style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
            <BText variant="subheadline" color={C.soft} style={{ textAlign: 'center' }}>
              Belum ada catatan haid atau jurnal harian untuk dianalisis. Catat di Beranda agar Binar bisa merangkum pola bulanan.
            </BText>
            <Button label="Mulai catat di Beranda" size="sm" fill={C.muted} onPress={onGoLog} />
          </View>
        ) : loading ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
            <ActivityIndicator color={C.berry} />
            <BText variant="subheadline" color={C.soft}>Binar sedang membaca pola siklus, suasana hati, dan keluhanmu…</BText>
          </View>
        ) : error ? (
          <View style={{ backgroundColor: C.sun, borderRadius: 16, padding: 12, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <Glyph name="alert" size={18} color={C.amberInk} />
              <BText variant="subheadline" color={C.amberInk} style={{ flex: 1 }}>{error}</BText>
            </View>
            <Button label="Coba lagi" size="sm" fill={C.card} onPress={generateInsight} />
          </View>
        ) : current ? (
          <View style={{ gap: 12 }}>
            <BText title variant="title3" color={C.berry}>{current.insight.headline}</BText>
            <BText variant="callout">{current.insight.summary}</BText>

            {current.insight.patterns.length > 0 && (
              <View style={{ gap: 8 }}>
                <BText title variant="body">Pola yang terlihat</BText>
                {current.insight.patterns.map((p, idx) => {
                  const tone = TONE_STYLE[p.tone] || TONE_STYLE.neutral;
                  return (
                    <View key={`${p.title}-${idx}`} style={{ backgroundColor: tone.bg, borderColor: tone.border, borderWidth: 1, borderRadius: 16, padding: 12 }}>
                      <BText variant="callout" weight={800} color={tone.ink}>{p.title}</BText>
                      <BText variant="subheadline" style={{ marginTop: 2 }}>{p.detail}</BText>
                    </View>
                  );
                })}
              </View>
            )}

            {current.insight.tips.length > 0 && (
              <View style={{ gap: 6 }}>
                <BText title variant="body">Saran untukmu</BText>
                {current.insight.tips.map((tip, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <Glyph name="check" size={16} color={C.violet} />
                    <BText variant="subheadline" style={{ flex: 1 }}>{tip}</BText>
                  </View>
                ))}
              </View>
            )}

            {!!current.insight.doctorNote && (
              <View style={{ backgroundColor: C.sun, borderRadius: 16, padding: 12, flexDirection: 'row', gap: 8 }}>
                <Glyph name="alert" size={18} color={C.amberInk} />
                <BText variant="subheadline" color={C.amberInk} style={{ flex: 1 }}>{current.insight.doctorNote}</BText>
              </View>
            )}

            <BText variant="caption1" color={C.soft}>
              {current.insight.dataBasis}{current.generatedAt ? ` · Diperbarui ${formatUpdatedAt(current.generatedAt)}` : ''} · Bukan diagnosis medis.
            </BText>
          </View>
        ) : (
          <BText variant="subheadline" color={C.soft}>
            Ketuk Buat analisis pola di atas untuk merangkum keteraturan siklus, perubahan suasana hati, dan saran perawatan diri.
          </BText>
        )}
      </Sketch>

      <Sketch pad={16} lift={2}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <BText title variant="body">Ritme & prediksi siklus</BText>
          <BText variant="caption1" color={C.soft}>{PHASE_LABELS[analytics.cycleSummary.phase || 'empty']}</BText>
        </View>
        {!analytics.cycleSummary.empty ? (
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
            <View style={{ flex: 1, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 12 }}>
              <BText variant="caption1" color={C.soft}>Siklus berjalan</BText>
              <BText title variant="body" tabular>Hari ke-{analytics.cycleSummary.cycleDay}</BText>
              <BText variant="caption1" color={C.berry}>{PHASE_LABELS[analytics.cycleSummary.phase || 'empty']}</BText>
            </View>
            <View style={{ flex: 1, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 12 }}>
              <BText variant="caption1" color={C.soft}>Haid berikutnya</BText>
              <BText title variant="body" color={C.berry} tabular>{fmt(analytics.cycleSummary.next)}</BText>
              <BText variant="caption1" color={C.soft} tabular>
                {analytics.cycleSummary.daysLeft > 0 ? `${analytics.cycleSummary.daysLeft} hari lagi` : analytics.cycleSummary.daysLeft === 0 ? 'Diperkirakan hari ini' : `Lewat ${Math.abs(analytics.cycleSummary.daysLeft)} hari`}
              </BText>
            </View>
          </View>
        ) : (
          <BText variant="footnote" color={C.soft} style={{ marginBottom: 12 }}>Catat minimal 1 tanggal haid untuk melihat prediksi.</BText>
        )}

        {analytics.recentGaps.length > 0 && (
          <View style={{ gap: 8 }}>
            <BText variant="subheadline" weight={800}>Riwayat panjang antar-siklus</BText>
            {analytics.recentGaps.map((gap, i) => {
              const widthPct = Math.min(100, Math.max(18, Math.round((gap.days / maxGapVal) * 100)));
              return (
                <View key={`${gap.label}-${i}`} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <BText variant="caption1" color={C.soft}>{gap.label}</BText>
                    <BText variant="footnote" weight={800} tabular>{gap.days} hari</BText>
                  </View>
                  <View style={{ height: 8, borderRadius: 999, backgroundColor: C.muted, overflow: 'hidden' }}>
                    <View style={{ width: `${widthPct}%`, height: '100%', borderRadius: 999, backgroundColor: C.berry }} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Sketch>

      <Sketch pad={16} lift={2}>
        <BText title variant="body" style={{ marginBottom: 12 }}>Peta suasana hati & gejala ({rangeDays} hari)</BText>
        {analytics.moodTotal === 0 ? (
          <BText variant="footnote" color={C.soft}>Belum ada catatan suasana hati dalam {rangeDays} hari terakhir.</BText>
        ) : (
          <View style={{ gap: 8 }}>
            {analytics.moodBreakdown.map((m) => (
              <View key={m.id} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <BText variant="footnote" weight={800}>{m.label}</BText>
                  <BText variant="caption1" color={C.soft} tabular>{m.count} hari · {m.pct}%</BText>
                </View>
                <View style={{ height: 8, borderRadius: 999, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
                  <View style={{ width: `${m.pct}%`, height: '100%', borderRadius: 999, backgroundColor: m.color }} />
                </View>
              </View>
            ))}
          </View>
        )}

        {analytics.topSymptoms.length > 0 && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <BText title variant="body">Gejala tersering & fase munculnya</BText>
            {analytics.topSymptoms.map((sym) => {
              const pct = Math.max(14, Math.round((sym.count / maxSymptomVal) * 100));
              return (
                <View key={sym.name} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <BText variant="footnote" weight={800}>{sym.name}</BText>
                    <BText variant="caption1" color={C.soft} tabular>
                      {sym.topPhase && sym.topPhase !== 'Lainnya' ? `Sering di fase ${sym.topPhase} · ` : ''}{sym.count}×
                    </BText>
                  </View>
                  <View style={{ height: 8, borderRadius: 999, backgroundColor: C.muted, overflow: 'hidden' }}>
                    <View style={{ width: `${pct}%`, height: '100%', borderRadius: 999, backgroundColor: C.berry }} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Sketch>
    </View>
  );
});
