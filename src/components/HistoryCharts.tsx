import React, {useMemo, useState} from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {fmt, fromDay, toDay} from '../lib/cycle';
import {waterTargetForDate} from '../lib/wellness';
import {BText, Button, C, Chip, MOOD_RAMP, Sketch} from './theme';

const RANGES = [7, 14, 30] as const;
const SYMPTOMS = ['Kram', 'Sakit kepala', 'Kembung', 'Jerawat', 'Lelah', 'Nyeri payudara'];

const MOOD_META: Record<string, {label: string; score: number; color: string}> = {
  senang: {label: 'Senang', score: 4, color: MOOD_RAMP.senang},
  biasa: {label: 'Biasa', score: 3, color: MOOD_RAMP.biasa},
  kesal: {label: 'Kesal', score: 2, color: MOOD_RAMP.kesal},
  sedih: {label: 'Sedih', score: 1, color: MOOD_RAMP.sedih},
};

const MOOD_SCORE_LABEL: Record<number, string> = {
  1: 'Sedih',
  2: 'Kesal',
  3: 'Biasa',
  4: 'Senang',
};

const tooltipBoxStyle: React.CSSProperties = {
  backgroundColor: C.card,
  border: `1.5px solid ${C.stroke}`,
  borderRadius: 16,
  padding: '8px 12px',
  boxShadow: '0 6px 16px -10px rgba(36, 28, 64, 0.2)',
  fontFamily: 'var(--font-body)',
  color: C.ink,
};

const TICK_STYLE = {
  fill: C.soft,
  fontSize: 11.5,
  fontFamily: 'var(--font-body)',
};

const MOOD_LINE_MARGIN = {top: 10, right: 14, left: 0, bottom: 4};
const MOOD_BAR_MARGIN = {top: 10, right: 14, left: -10, bottom: 4};
const SYMPTOM_LINE_MARGIN = {top: 10, right: 14, left: -10, bottom: 4};
const SYMPTOM_BAR_MARGIN = {top: 6, right: 18, left: 4, bottom: 6};
const LINE_AXIS_STYLE = {stroke: C.line};
const LINE_CURSOR_STYLE = {stroke: C.line, strokeDasharray: '4 4'};
const BAR_CURSOR_STYLE = {fill: 'color-mix(in srgb, var(--c-line) 65%, transparent)'};
const MOOD_ACTIVE_DOT = {r: 7, fill: C.berry, stroke: C.card, strokeWidth: 2};
const SYMPTOM_DOT = {r: 4, fill: C.violet, stroke: C.card, strokeWidth: 1.5};
const SYMPTOM_ACTIVE_DOT = {r: 6.5, fill: C.violet, stroke: C.card, strokeWidth: 2};
const MOOD_DOMAIN: [number, number] = [0.7, 4.3];
const MOOD_TICKS = [1, 2, 3, 4];
const BAR_TOP_RADIUS: [number, number, number, number] = [10, 10, 0, 0];
const BAR_RIGHT_RADIUS: [number, number, number, number] = [0, 10, 10, 0];

const NotebookTooltip = React.memo(function NotebookTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: any[];
  mode: 'mood-line' | 'mood-bar' | 'symptom-line' | 'symptom-bar' | 'water' | 'wellness';
}) {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div style={tooltipBoxStyle}>
      <BText variant="callout" tabular style={{display: 'block'}}>
        {mode === 'mood-line' || mode === 'symptom-line' ? item.fullDate : item.name}
      </BText>
      {mode === 'mood-line' && (
        <BText variant="subheadline" color={C.soft} style={{display: 'block'}}>
          {item.moodLabel ? `Suasana hati: ${item.moodLabel}` : 'Belum dicatat'}
        </BText>
      )}
      {mode === 'mood-bar' && (
        <BText variant="subheadline" color={C.soft} tabular style={{display: 'block'}}>
          {item.count} hari
        </BText>
      )}
      {mode === 'symptom-bar' && (
        <BText variant="subheadline" color={C.soft} tabular style={{display: 'block'}}>
          Muncul {item.count} hari
        </BText>
      )}
      {mode === 'symptom-line' && (
        <div style={{marginTop: 2}}>
          <BText variant="subheadline" color={C.soft} tabular style={{display: 'block'}}>
            {item.count > 0 ? `${item.count} gejala tercatat` : 'Tidak ada keluhan'}
          </BText>
          {item.list.length > 0 && (
            <BText variant="footnote" color={C.ink} style={{display: 'block', maxWidth: 190}}>
              {item.list.join(', ')}
            </BText>
          )}
        </div>
      )}
      {mode === 'water' && (
        <div style={{marginTop: 2}}>
          <BText variant="subheadline" color={C.ink} tabular style={{display: 'block'}}>
            {item.waterMl > 0 ? `${item.waterMl.toLocaleString('id-ID')} ml` : 'Belum tercatat'}
          </BText>
          <BText variant="footnote" color={C.soft} tabular style={{display: 'block'}}>
            Target: {item.targetMl.toLocaleString('id-ID')} ml
          </BText>
        </div>
      )}
      {mode === 'wellness' && (
        <div style={{marginTop: 2, display: 'flex', flexDirection: 'column', gap: 2}}>
          {item.sleepHours !== null && (
            <BText variant="footnote" color={C.ink} tabular style={{display: 'block'}}>
              Tidur: {item.sleepHours} jam
            </BText>
          )}
          {item.energy !== null && (
            <BText variant="footnote" color={C.ink} tabular style={{display: 'block'}}>
              Energi: {item.energy}/5
            </BText>
          )}
          {item.painLevel !== null && (
            <BText variant="footnote" color={C.ink} tabular style={{display: 'block'}}>
              Nyeri: {item.painLevel}/5
            </BText>
          )}
          {item.sleepHours === null && item.energy === null && item.painLevel === null && (
            <BText variant="footnote" color={C.soft} style={{display: 'block'}}>
              Belum dicatat
            </BText>
          )}
        </div>
      )}
    </div>
  );
});

const MoodDot = React.memo(function MoodDot(props: any) {
  const {cx, cy, payload} = props;
  if (cx == null || cy == null || !payload?.mood) return null;
  const meta = MOOD_META[payload.mood];
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5.5}
      fill={meta ? meta.color : C.berry}
      stroke={C.violet}
      strokeWidth={1.5}
    />
  );
});

function EmptyChartState({
  message,
  buttonFill,
  onGoLog,
}: {
  message: string;
  buttonFill: string;
  onGoLog: () => void;
}) {
  return (
    <div
      style={{
        height: 220,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '0 12px',
        gap: 12,
      }}
    >
      <BText variant="callout" color={C.soft} style={{maxWidth: 260}}>
        {message}
      </BText>
      <Button label="Catat di Beranda" size="sm" fill={buttonFill} onPress={onGoLog} />
    </div>
  );
}

export const HistoryCharts = React.memo(function HistoryCharts({
  data,
  today,
  onGoLog,
}: {
  data: any;
  today: string;
  onGoLog: () => void;
}) {
  const [range, setRange] = useState<(typeof RANGES)[number]>(14);
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');

  const {
    moodSeries,
    moodCounts,
    moodDaysLogged,
    symptomSeries,
    symptomCounts,
    totalSymptoms,
    symptomDaysLogged,
    maxSymptomCount,
    waterSeries,
    waterDaysLogged,
    waterTargetRef,
    wellnessSeries,
    wellnessDaysLogged,
  } = useMemo(() => {
    const endDay = toDay(today);
    const startDay = endDay - (range - 1);
    const logs = data.logs || {};

    const mSeries: Array<{
      date: string;
      shortDate: string;
      fullDate: string;
      score: number | null;
      mood: string | null;
      moodLabel: string | null;
    }> = [];

    const mTally: Record<string, number> = {
      senang: 0,
      biasa: 0,
      sedih: 0,
      kesal: 0,
    };

    const sSeries: Array<{
      date: string;
      shortDate: string;
      fullDate: string;
      count: number;
      list: string[];
    }> = [];

    const sTally: Record<string, number> = {};
    SYMPTOMS.forEach((s) => {
      sTally[s] = 0;
    });

    const wSeries: Array<{
      date: string;
      shortDate: string;
      fullDate: string;
      waterMl: number;
      targetMl: number;
      met: boolean;
    }> = [];
    const wellSeries: Array<{
      date: string;
      shortDate: string;
      fullDate: string;
      sleepHours: number | null;
      energy: number | null;
      painLevel: number | null;
    }> = [];

    let mDays = 0;
    let sDays = 0;
    let sTotal = 0;
    let wDays = 0;
    let wellDays = 0;

    for (let d = startDay; d <= endDay; d++) {
      const dateStr = fromDay(d);
      const shortDate = `${Number(dateStr.slice(8))}/${Number(dateStr.slice(5, 7))}`;
      const fullDate = fmt(dateStr);
      const entry = logs[dateStr] || {};

      const moodId: string | null = entry.mood && MOOD_META[entry.mood] ? entry.mood : null;
      if (moodId) {
        mDays += 1;
        mTally[moodId] = (mTally[moodId] || 0) + 1;
      }
      mSeries.push({
        date: dateStr,
        shortDate,
        fullDate,
        score: moodId ? MOOD_META[moodId].score : null,
        mood: moodId,
        moodLabel: moodId ? MOOD_META[moodId].label : null,
      });

      const list: string[] = Array.isArray(entry.symptoms) ? entry.symptoms : [];
      if (list.length > 0) {
        sDays += 1;
        sTotal += list.length;
        list.forEach((sym) => {
          sTally[sym] = (sTally[sym] || 0) + 1;
        });
      }
      sSeries.push({
        date: dateStr,
        shortDate,
        fullDate,
        count: list.length,
        list,
      });

      const waterMl = typeof entry.waterMl === 'number' && entry.waterMl > 0 ? Math.round(entry.waterMl) : 0;
      const targetMl = waterTargetForDate(data, dateStr);
      if (waterMl > 0) wDays += 1;
      wSeries.push({
        date: dateStr,
        shortDate,
        fullDate,
        waterMl,
        targetMl,
        met: waterMl >= targetMl,
      });

      const sleepHours = typeof entry.sleepHours === 'number' ? entry.sleepHours : null;
      const energy = typeof entry.energy === 'number' ? entry.energy : null;
      const painLevel = typeof entry.painLevel === 'number' ? entry.painLevel : null;
      if (sleepHours !== null || energy !== null || painLevel !== null) wellDays += 1;
      wellSeries.push({
        date: dateStr,
        shortDate,
        fullDate,
        sleepHours,
        energy,
        painLevel,
      });
    }

    const mCounts = ['senang', 'biasa', 'kesal', 'sedih'].map((id) => ({
      id,
      name: MOOD_META[id].label,
      count: mTally[id] || 0,
      color: MOOD_META[id].color,
    }));

    const sCounts = Object.entries(sTally)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({name, count}));

    const maxCount = Math.max(
      1,
      ...sSeries.map((item) => item.count),
      ...sCounts.map((item) => item.count),
    );

    const wTargetRef = waterTargetForDate(data, today);

    return {
      moodSeries: mSeries,
      moodCounts: mCounts,
      moodDaysLogged: mDays,
      symptomSeries: sSeries,
      symptomCounts: sCounts,
      symptomDaysLogged: sDays,
      totalSymptoms: sTotal,
      maxSymptomCount: maxCount,
      waterSeries: wSeries,
      waterDaysLogged: wDays,
      waterTargetRef: wTargetRef,
      wellnessSeries: wellSeries,
      wellnessDaysLogged: wellDays,
    };
  }, [data.logs, data.periods, data.settings, today, range]);

  const xInterval = range === 30 ? 4 : range === 14 ? 2 : 0;

  return (
    <section aria-label="Grafik tren suasana hati dan gejala fisik" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Rentang waktu">
          {RANGES.map((r) => (
            <Chip
              key={r}
              label={`${r} hari`}
              on={range === r}
              fill={C.line}
              onPress={() => setRange(r)}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Jenis grafik">
          <Chip
            label="Garis"
            on={chartType === 'line'}
            fill={C.line}
            onPress={() => setChartType('line')}
          />
          <Chip
            label="Batang"
            on={chartType === 'bar'}
            fill={C.line}
            onPress={() => setChartType('bar')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
        {/* Card 1: Suasana Hati */}
        <Sketch pad={20}>
          <div style={{marginBottom: 12}}>
            <BText title variant="body" weight={700} style={{display: 'block'}}>
              Tren suasana hati
            </BText>
            <BText variant="footnote" color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
              {moodDaysLogged > 0
                ? `${moodDaysLogged} hari tercatat dalam ${range} hari terakhir`
                : `Belum ada catatan dalam ${range} hari terakhir`}
            </BText>
          </div>

          {moodDaysLogged === 0 ? (
            <EmptyChartState
              message={`Belum ada catatan perasaan pada ${range} hari terakhir. Yuk catat hari ini!`}
              buttonFill={C.muted}
              onGoLog={onGoLog}
            />
          ) : chartType === 'line' ? (
            <div style={{width: '100%', height: 192}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={moodSeries} margin={MOOD_LINE_MARGIN}>
                  <CartesianGrid strokeDasharray="4 4" stroke={C.dot} vertical={false} />
                  <XAxis
                    dataKey="shortDate"
                    interval={xInterval}
                    tick={TICK_STYLE}
                    axisLine={LINE_AXIS_STYLE}
                    tickLine={false}
                  />
                  <YAxis
                    domain={MOOD_DOMAIN}
                    ticks={MOOD_TICKS}
                    width={52}
                    tickFormatter={(v) => MOOD_SCORE_LABEL[v] || ''}
                    tick={TICK_STYLE}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<NotebookTooltip mode="mood-line" />}
                    cursor={LINE_CURSOR_STYLE}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke={C.berry}
                    strokeWidth={2.5}
                    connectNulls
                    dot={<MoodDot />}
                    activeDot={MOOD_ACTIVE_DOT}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{width: '100%', height: 220}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moodCounts} margin={MOOD_BAR_MARGIN}>
                  <CartesianGrid strokeDasharray="4 4" stroke={C.dot} vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={TICK_STYLE}
                    axisLine={LINE_AXIS_STYLE}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    width={36}
                    tick={TICK_STYLE}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<NotebookTooltip mode="mood-bar" />}
                    cursor={BAR_CURSOR_STYLE}
                  />
                  <Bar
                    dataKey="count"
                    radius={BAR_TOP_RADIUS}
                    maxBarSize={46}
                    isAnimationActive={false}
                  >
                    {moodCounts.map((entry) => (
                      <Cell key={entry.id} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Sketch>

        {/* Card 2: Gejala Fisik */}
        <Sketch pad={20}>
          <div style={{marginBottom: 12}}>
            <BText title variant="body" weight={700} style={{display: 'block'}}>
              Tren gejala fisik
            </BText>
            <BText variant="footnote" color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
              {totalSymptoms > 0
                ? `${totalSymptoms} keluhan dari ${symptomDaysLogged} hari tercatat`
                : `Belum ada catatan dalam ${range} hari terakhir`}
            </BText>
          </div>

          {totalSymptoms === 0 ? (
            <EmptyChartState
              message={`Belum ada catatan gejala fisik pada ${range} hari terakhir. Yuk catat keluhanmu!`}
              buttonFill={C.muted}
              onGoLog={onGoLog}
            />
          ) : chartType === 'line' ? (
            <div style={{width: '100%', height: 192}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={symptomSeries} margin={SYMPTOM_LINE_MARGIN}>
                  <CartesianGrid strokeDasharray="4 4" stroke={C.dot} vertical={false} />
                  <XAxis
                    dataKey="shortDate"
                    interval={xInterval}
                    tick={TICK_STYLE}
                    axisLine={LINE_AXIS_STYLE}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    domain={[0, Math.max(2, maxSymptomCount)]}
                    width={36}
                    tick={TICK_STYLE}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<NotebookTooltip mode="symptom-line" />}
                    cursor={LINE_CURSOR_STYLE}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke={C.violet}
                    strokeWidth={2.5}
                    dot={SYMPTOM_DOT}
                    activeDot={SYMPTOM_ACTIVE_DOT}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div style={{width: '100%', height: Math.max(220, symptomCounts.length * 38)}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={symptomCounts}
                  layout="vertical"
                  margin={SYMPTOM_BAR_MARGIN}
                >
                  <CartesianGrid strokeDasharray="4 4" stroke={C.dot} horizontal={false} />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    domain={[0, Math.max(1, maxSymptomCount)]}
                    tick={TICK_STYLE}
                    axisLine={LINE_AXIS_STYLE}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={106}
                    tick={TICK_STYLE}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<NotebookTooltip mode="symptom-bar" />}
                    cursor={BAR_CURSOR_STYLE}
                  />
                  <Bar
                    dataKey="count"
                    fill={C.violet}
                    radius={BAR_RIGHT_RADIUS}
                    barSize={24}
                    isAnimationActive={false}
                  >
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Sketch>

        {/* Card 3: Hidrasi harian */}
        <Sketch pad={20}>
          <div style={{marginBottom: 12}}>
            <BText title variant="body" weight={700} style={{display: 'block'}}>
              Hidrasi harian (ml)
            </BText>
            <BText variant="footnote" color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
              {waterDaysLogged > 0
                ? `${waterDaysLogged} hari tercatat · target hari ini ${waterTargetRef.toLocaleString('id-ID')} ml`
                : `Belum ada catatan air minum dalam ${range} hari terakhir`}
            </BText>
          </div>

          {waterDaysLogged === 0 ? (
            <EmptyChartState
              message="Mulai catat konsumsi air harian di widget Air minum di Beranda."
              buttonFill={C.muted}
              onGoLog={onGoLog}
            />
          ) : (
            <div style={{width: '100%', height: 220}}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={waterSeries} margin={{top: 10, right: 16, left: -4, bottom: 2}}>
                  <CartesianGrid strokeDasharray="4 4" stroke={C.dot} vertical={false} />
                  <XAxis
                    dataKey="shortDate"
                    interval={xInterval}
                    tick={TICK_STYLE}
                    axisLine={LINE_AXIS_STYLE}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    width={46}
                    tick={TICK_STYLE}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<NotebookTooltip mode="water" />} cursor={BAR_CURSOR_STYLE} />
                  <ReferenceLine y={waterTargetRef} stroke={C.leaf} strokeDasharray="4 4" />
                  <Bar dataKey="waterMl" radius={BAR_TOP_RADIUS} maxBarSize={32} isAnimationActive={false}>
                    {waterSeries.map((entry) => (
                      <Cell key={entry.date} fill={entry.met ? C.leaf : '#5AA9E6'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Sketch>

        {/* Card 4: Tidur, Energi & Nyeri */}
        <Sketch pad={20}>
          <div style={{marginBottom: 12}}>
            <BText title variant="body" weight={700} style={{display: 'block'}}>
              Tidur, energi & nyeri
            </BText>
            <BText variant="footnote" color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
              {wellnessDaysLogged > 0
                ? `${wellnessDaysLogged} hari tercatat dalam ${range} hari terakhir`
                : `Belum ada catatan tubuh dalam ${range} hari terakhir`}
            </BText>
          </div>

          {wellnessDaysLogged === 0 ? (
            <EmptyChartState
              message="Catat jam tidur, energi, dan tingkat nyeri di tab Tubuh di Beranda."
              buttonFill={C.muted}
              onGoLog={onGoLog}
            />
          ) : (
            <div style={{width: '100%', height: 220}}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={wellnessSeries} margin={{top: 10, right: 18, left: -6, bottom: 2}}>
                  <CartesianGrid strokeDasharray="4 4" stroke={C.dot} vertical={false} />
                  <XAxis
                    dataKey="shortDate"
                    interval={xInterval}
                    tick={TICK_STYLE}
                    axisLine={LINE_AXIS_STYLE}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 12]}
                    width={36}
                    tick={TICK_STYLE}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<NotebookTooltip mode="wellness" />} cursor={LINE_CURSOR_STYLE} />
                  <Line
                    type="monotone"
                    dataKey="sleepHours"
                    name="Tidur (jam)"
                    stroke="#5AA9E6"
                    strokeWidth={2.2}
                    connectNulls
                    dot={{r: 3.5, fill: '#5AA9E6'}}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="energy"
                    name="Energi (1-5)"
                    stroke={C.leaf}
                    strokeWidth={2.2}
                    connectNulls
                    dot={{r: 3.5, fill: C.leaf}}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="painLevel"
                    name="Nyeri (0-5)"
                    stroke={C.berry}
                    strokeWidth={2.2}
                    connectNulls
                    dot={{r: 3.5, fill: C.berry}}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          {wellnessDaysLogged > 0 && (
            <div style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 8}}>
              {[
                ['Tidur (jam)', '#5AA9E6'],
                ['Energi (1–5)', C.leaf],
                ['Nyeri (0–5)', C.berry],
              ].map(([label, col]) => (
                <div key={label} style={{display: 'flex', alignItems: 'center', gap: 6}}>
                  <span style={{width: 10, height: 10, borderRadius: 99, backgroundColor: col, display: 'inline-block'}} />
                  <BText variant="caption1" color={C.soft}>
                    {label}
                  </BText>
                </div>
              ))}
            </div>
          )}
        </Sketch>
      </div>
    </section>
  );
});
