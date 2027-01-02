import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { fmt, fromDay, toDay } from './cycle';
import { waterTargetForDate } from './hydration';
import { BText, Button, C, Chip, MOOD_RAMP, Sketch } from './theme';

const RANGES = [7, 14, 30];
const SYMPTOMS = ['Kram', 'Sakit kepala', 'Kembung', 'Jerawat', 'Lelah', 'Nyeri payudara'];

const MOOD_META = {
  senang: { label: 'Senang', score: 4, color: MOOD_RAMP.senang },
  biasa: { label: 'Biasa', score: 3, color: MOOD_RAMP.biasa },
  kesal: { label: 'Kesal', score: 2, color: MOOD_RAMP.kesal },
  sedih: { label: 'Sedih', score: 1, color: MOOD_RAMP.sedih },
};

const MOOD_SCORE_LABEL = { 1: 'Sedih', 2: 'Kesal', 3: 'Biasa', 4: 'Senang' };

const SLEEP_COLOR = '#5AA9E6';

// Sumbu X bersama untuk grafik air dan tubuh.
function DateAxis({ series, x, height, every }) {
  return series.map((item, idx) =>
    idx % every === 0 ? (
      <SvgText key={item.date} x={x(idx)} y={height - 6} textAnchor="middle" fontSize={10} fill={C.soft}>
        {item.shortDate}
      </SvgText>
    ) : null,
  );
}

function Detail({ children }) {
  return (
    <View style={{ marginTop: 6, backgroundColor: C.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: C.line }}>
      <BText variant="footnote" weight={800}>{children}</BText>
    </View>
  );
}

function WaterCard({ series, daysLogged, target, range, width, every, onGoLog }) {
  const [picked, setPicked] = useState(null);
  const H = 200;
  const padL = 44;
  const padR = 10;
  const padT = 12;
  const padB = 26;
  const plotH = H - padT - padB;
  const top = Math.max(500, Math.ceil(Math.max(target, ...series.map((d) => d.waterMl)) / 500) * 500);
  const slot = (width - padL - padR) / series.length;
  const bar = Math.min(32, slot * 0.7);
  const x = (i) => padL + i * slot + slot / 2;
  const y = (ml) => padT + (1 - ml / top) * plotH;
  const item = picked !== null ? series[picked] : null;

  return (
    <Sketch pad={14}>
      <BText title variant="title3">Hidrasi harian (ml)</BText>
      <BText variant="subheadline" color={C.soft} tabular style={{ marginBottom: 12 }}>
        {daysLogged > 0
          ? `${daysLogged} hari tercatat · target hari ini ${target.toLocaleString('id-ID')} ml`
          : `Belum ada catatan air minum dalam ${range} hari terakhir`}
      </BText>
      {daysLogged === 0 ? (
        <EmptyChartState message="Mulai catat konsumsi air harian di widget Air minum di Beranda." buttonFill={C.muted} onGoLog={onGoLog} />
      ) : (
        <>
          <Svg width={width} height={H}>
            {[0, top / 2, top].map((tick) => (
              <React.Fragment key={tick}>
                <Line x1={padL} y1={y(tick)} x2={width - padR} y2={y(tick)} stroke={C.dot} strokeDasharray="4 4" />
                <SvgText x={padL - 8} y={y(tick) + 4} textAnchor="end" fontSize={10.5} fill={C.soft}>{tick}</SvgText>
              </React.Fragment>
            ))}
            {series.map((d, i) =>
              d.waterMl > 0 ? (
                <Rect key={d.date} x={x(i) - bar / 2} y={y(d.waterMl)} width={bar} height={y(0) - y(d.waterMl)} rx={Math.min(8, bar / 2)} fill={d.met ? C.leaf : SLEEP_COLOR} />
              ) : null,
            )}
            <Line x1={padL} y1={y(target)} x2={width - padR} y2={y(target)} stroke={C.leaf} strokeDasharray="4 4" />
            <DateAxis series={series} x={x} height={H} every={every} />
            {series.map((d, i) => (
              <Rect key={`hit-${d.date}`} x={padL + i * slot} y={padT} width={slot} height={plotH} fill="transparent" onPress={() => setPicked(i)} />
            ))}
          </Svg>
          {item && <Detail>{item.fullDate}: {item.waterMl} ml dari target {item.targetMl} ml</Detail>}
        </>
      )}
    </Sketch>
  );
}

function BodyCard({ series, daysLogged, range, width, every, onGoLog }) {
  const [picked, setPicked] = useState(null);
  const H = 200;
  const padL = 32;
  const padR = 14;
  const padT = 12;
  const padB = 26;
  const plotH = H - padT - padB;
  const top = Math.max(12, Math.ceil(Math.max(0, ...series.map((d) => d.sleepHours || 0))));
  const step = (width - padL - padR) / Math.max(1, series.length - 1);
  const x = (i) => padL + i * step;
  const y = (v) => padT + (1 - v / top) * plotH;
  const lines = [
    { key: 'sleepHours', label: 'Tidur (jam)', color: SLEEP_COLOR },
    { key: 'energy', label: 'Energi (1–5)', color: C.leaf },
    { key: 'painLevel', label: 'Nyeri (0–5)', color: C.berry },
  ];
  const item = picked !== null ? series[picked] : null;

  return (
    <Sketch pad={14}>
      <BText title variant="title3">Tidur, energi & nyeri</BText>
      <BText variant="subheadline" color={C.soft} tabular style={{ marginBottom: 12 }}>
        {daysLogged > 0 ? `${daysLogged} hari tercatat dalam ${range} hari terakhir` : `Belum ada catatan tubuh dalam ${range} hari terakhir`}
      </BText>
      {daysLogged === 0 ? (
        <EmptyChartState message="Catat jam tidur, energi, dan tingkat nyeri di tab Tubuh di Beranda." buttonFill={C.muted} onGoLog={onGoLog} />
      ) : (
        <>
          <Svg width={width} height={H}>
            {[0, top / 2, top].map((tick) => (
              <React.Fragment key={tick}>
                <Line x1={padL} y1={y(tick)} x2={width - padR} y2={y(tick)} stroke={C.dot} strokeDasharray="4 4" />
                <SvgText x={padL - 8} y={y(tick) + 4} textAnchor="end" fontSize={10.5} fill={C.soft}>{tick}</SvgText>
              </React.Fragment>
            ))}
            {lines.map(({ key, color }) => {
              const pts = series.map((d, i) => (d[key] === null ? null : [x(i), y(d[key])])).filter(Boolean);
              return (
                <React.Fragment key={key}>
                  {pts.length > 1 && <Path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={color} strokeWidth={2.2} />}
                  {pts.map((p) => <Circle key={p[0]} cx={p[0]} cy={p[1]} r={3.5} fill={color} />)}
                </React.Fragment>
              );
            })}
            <DateAxis series={series} x={x} height={H} every={every} />
            {series.map((d, i) => (
              <Rect key={`hit-${d.date}`} x={x(i) - step / 2} y={padT} width={step} height={plotH} fill="transparent" onPress={() => setPicked(i)} />
            ))}
          </Svg>
          {item && (
            <Detail>
              {item.fullDate}: {[
                item.sleepHours !== null && `tidur ${item.sleepHours} jam`,
                item.energy !== null && `energi ${item.energy}/5`,
                item.painLevel !== null && `nyeri ${item.painLevel}/5`,
              ].filter(Boolean).join(', ') || 'belum dicatat'}
            </Detail>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 8 }}>
            {lines.map(({ label, color }) => (
              <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 99, backgroundColor: color }} />
                <BText variant="caption1" color={C.soft}>{label}</BText>
              </View>
            ))}
          </View>
        </>
      )}
    </Sketch>
  );
}

function EmptyChartState({ message, buttonFill, onGoLog }) {
  return (
    <View style={{ height: 180, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, gap: 12 }}>
      <BText variant="callout" color={C.soft} style={{ textAlign: 'center', maxWidth: 260 }}>
        {message}
      </BText>
      <Button label="Catat di Beranda" size="sm" fill={buttonFill} onPress={onGoLog} />
    </View>
  );
}

export const HistoryCharts = React.memo(function HistoryCharts({ data, today, onGoLog }) {
  const [range, setRange] = useState(14);
  const [chartType, setChartType] = useState('line');
  const [chartW, setChartW] = useState(300);
  const [selectedIdx, setSelectedIdx] = useState(null);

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
    waterTarget,
    bodySeries,
    bodyDaysLogged,
  } = useMemo(() => {
    const endDay = toDay(today);
    const startDay = endDay - (range - 1);
    const logs = data.logs || {};
    const mSeries = [];
    const mTally = { senang: 0, biasa: 0, sedih: 0, kesal: 0 };
    const sSeries = [];
    const sTally = {};
    SYMPTOMS.forEach((s) => { sTally[s] = 0; });
    let mDays = 0;
    let sDays = 0;
    let sTotal = 0;
    const wSeries = [];
    const bSeries = [];
    let wDays = 0;
    let bDays = 0;

    for (let d = startDay; d <= endDay; d++) {
      const dateStr = fromDay(d);
      const shortDate = `${Number(dateStr.slice(8))}/${Number(dateStr.slice(5, 7))}`;
      const fullDate = fmt(dateStr);
      const entry = logs[dateStr] || {};
      const moodId = entry.mood && MOOD_META[entry.mood] ? entry.mood : null;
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

      const list = Array.isArray(entry.symptoms) ? entry.symptoms : [];
      if (list.length > 0) {
        sDays += 1;
        sTotal += list.length;
        list.forEach((sym) => { sTally[sym] = (sTally[sym] || 0) + 1; });
      }
      sSeries.push({ date: dateStr, shortDate, fullDate, count: list.length, list });

      const waterMl = typeof entry.waterMl === 'number' && entry.waterMl > 0 ? Math.round(entry.waterMl) : 0;
      const targetMl = waterTargetForDate(data, dateStr);
      if (waterMl > 0) wDays += 1;
      wSeries.push({ date: dateStr, shortDate, fullDate, waterMl, targetMl, met: waterMl >= targetMl });

      const sleepHours = typeof entry.sleepHours === 'number' ? entry.sleepHours : null;
      const energy = typeof entry.energy === 'number' ? entry.energy : null;
      const painLevel = typeof entry.painLevel === 'number' ? entry.painLevel : null;
      if (sleepHours !== null || energy !== null || painLevel !== null) bDays += 1;
      bSeries.push({ date: dateStr, shortDate, fullDate, sleepHours, energy, painLevel });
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
      .map(([name, count]) => ({ name, count }));

    const maxCount = Math.max(1, ...sSeries.map((i) => i.count), ...sCounts.map((i) => i.count));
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
      waterTarget: waterTargetForDate(data, today),
      bodySeries: bSeries,
      bodyDaysLogged: bDays,
    };
  }, [data.logs, data.periods, data.settings, today, range]);

  const W = Math.max(240, chartW);
  const H = 176;
  const padL = 46;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xStep = moodSeries.length > 1 ? plotW / (moodSeries.length - 1) : plotW;
  const labelEvery = range === 30 ? 6 : range === 14 ? 3 : 1;

  const moodPts = moodSeries
    .map((m, idx) => (m.score ? { idx, x: padL + idx * xStep, y: padT + ((4 - m.score) / 3) * plotH, item: m } : null))
    .filter(Boolean);
  const moodPath = moodPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const symPts = symptomSeries.map((s, idx) => ({
    idx,
    x: padL + idx * xStep,
    y: padT + ((maxSymptomCount - s.count) / Math.max(1, maxSymptomCount)) * plotH,
    item: s,
  }));
  const symPath = symPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  const inspectedMood = selectedIdx !== null ? moodSeries[selectedIdx] : null;
  const inspectedSym = selectedIdx !== null ? symptomSeries[selectedIdx] : null;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {RANGES.map((r) => (
            <Chip
              key={r}
              label={`${r} hari`}
              on={range === r}
              fill={C.lilac}
              onPress={() => {
                setRange(r);
                setSelectedIdx(null);
              }}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <Chip label="Garis" on={chartType === 'line'} fill={C.lilac} onPress={() => setChartType('line')} />
          <Chip label="Batang" on={chartType === 'bar'} fill={C.lilac} onPress={() => setChartType('bar')} />
        </View>
      </View>

      <Sketch pad={14} onLayout={(e) => setChartW(e.nativeEvent.layout.width - 28)}>
        <View onLayout={(e) => setChartW(e.nativeEvent.layout.width)}>
          <BText title variant="title3">Tren suasana hati</BText>
          <BText variant="subheadline" color={C.soft} tabular style={{ marginBottom: 12 }}>
            {moodDaysLogged > 0 ? `${moodDaysLogged} hari tercatat dalam ${range} hari terakhir` : `Belum ada catatan dalam ${range} hari terakhir`}
          </BText>

          {moodDaysLogged === 0 ? (
            <EmptyChartState message={`Belum ada catatan perasaan pada ${range} hari terakhir. Yuk catat hari ini!`} buttonFill={C.muted} onGoLog={onGoLog} />
          ) : chartType === 'line' ? (
            <>
              <Svg width={W} height={H}>
                {[1, 2, 3, 4].map((tick) => {
                  const y = padT + ((4 - tick) / 3) * plotH;
                  return (
                    <React.Fragment key={tick}>
                      <Line x1={padL} y1={y} x2={W - padR} y2={y} stroke={C.dot} strokeDasharray="4 4" />
                      <SvgText x={padL - 8} y={y + 4} textAnchor="end" fontSize={10.5} fill={C.soft}>
                        {MOOD_SCORE_LABEL[tick]}
                      </SvgText>
                    </React.Fragment>
                  );
                })}
                {moodPts.length > 1 && <Path d={moodPath} fill="none" stroke={C.berry} strokeWidth={2.5} />}
                {moodSeries.map((item, idx) =>
                  idx % labelEvery === 0 ? (
                    <SvgText key={item.date} x={padL + idx * xStep} y={H - 6} textAnchor="middle" fontSize={10} fill={C.soft}>
                      {item.shortDate}
                    </SvgText>
                  ) : null,
                )}
                {moodPts.map((pt) => (
                  <Circle
                    key={pt.idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={selectedIdx === pt.idx ? 7.5 : 5.5}
                    fill={MOOD_META[pt.item.mood]?.color || C.berry}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                    onPress={() => setSelectedIdx(pt.idx)}
                  />
                ))}
              </Svg>
              {inspectedMood && (
                <View style={{ marginTop: 6, backgroundColor: C.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: C.line }}>
                  <BText variant="footnote" weight={800}>
                    {inspectedMood.fullDate}: {inspectedMood.moodLabel ? `Suasana hati ${inspectedMood.moodLabel}` : 'Belum dicatat'}
                  </BText>
                </View>
              )}
            </>
          ) : (
            <View style={{ gap: 12 }}>
              {moodCounts.map((entry) => {
                const maxVal = Math.max(1, ...moodCounts.map((m) => m.count));
                const pct = Math.round((entry.count / maxVal) * 100);
                return (
                  <View key={entry.id} style={{ gap: 4 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <BText variant="subheadline" weight={800}>{entry.name}</BText>
                      <BText variant="footnote" color={C.soft} tabular>{entry.count} hari</BText>
                    </View>
                    <View style={{ height: 12, borderRadius: 999, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, overflow: 'hidden' }}>
                      <View style={{ width: `${pct}%`, height: '100%', borderRadius: 999, backgroundColor: entry.color }} />
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </Sketch>

      <Sketch pad={14}>
        <BText title variant="title3">Tren gejala fisik</BText>
        <BText variant="subheadline" color={C.soft} tabular style={{ marginBottom: 12 }}>
          {totalSymptoms > 0 ? `${totalSymptoms} keluhan dari ${symptomDaysLogged} hari tercatat` : `Belum ada catatan dalam ${range} hari terakhir`}
        </BText>

        {totalSymptoms === 0 ? (
          <EmptyChartState message={`Belum ada catatan gejala fisik pada ${range} hari terakhir. Yuk catat keluhanmu!`} buttonFill={C.muted} onGoLog={onGoLog} />
        ) : chartType === 'line' ? (
          <>
            <Svg width={W} height={H}>
              {[0, Math.ceil(maxSymptomCount / 2), maxSymptomCount].map((tick, idx) => {
                const y = padT + ((maxSymptomCount - tick) / Math.max(1, maxSymptomCount)) * plotH;
                return (
                  <React.Fragment key={`${tick}-${idx}`}>
                    <Line x1={padL} y1={y} x2={W - padR} y2={y} stroke={C.dot} strokeDasharray="4 4" />
                    <SvgText x={padL - 10} y={y + 4} textAnchor="end" fontSize={10.5} fill={C.soft}>
                      {tick}
                    </SvgText>
                  </React.Fragment>
                );
              })}
              {symPts.length > 1 && <Path d={symPath} fill="none" stroke={C.violet} strokeWidth={2.5} />}
              {symptomSeries.map((item, idx) =>
                idx % labelEvery === 0 ? (
                  <SvgText key={item.date} x={padL + idx * xStep} y={H - 6} textAnchor="middle" fontSize={10} fill={C.soft}>
                    {item.shortDate}
                  </SvgText>
                ) : null,
              )}
              {symPts.map((pt) => (
                <Circle
                  key={pt.idx}
                  cx={pt.x}
                  cy={pt.y}
                  r={selectedIdx === pt.idx ? 6.5 : 4}
                  fill={C.violet}
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                  onPress={() => setSelectedIdx(pt.idx)}
                />
              ))}
            </Svg>
            {inspectedSym && (
              <View style={{ marginTop: 6, backgroundColor: C.paper, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: C.line }}>
                <BText variant="footnote" weight={800}>
                  {inspectedSym.fullDate}: {inspectedSym.count > 0 ? inspectedSym.list.join(', ') : 'Tidak ada keluhan'}
                </BText>
              </View>
            )}
          </>
        ) : (
          <View style={{ gap: 12 }}>
            {symptomCounts.map((item) => {
              const pct = Math.max(12, Math.round((item.count / Math.max(1, maxSymptomCount)) * 100));
              return (
                <View key={item.name} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <BText variant="subheadline" weight={800}>{item.name}</BText>
                    <BText variant="footnote" color={C.soft} tabular>Muncul {item.count} hari</BText>
                  </View>
                  <View style={{ height: 12, borderRadius: 999, backgroundColor: C.muted, overflow: 'hidden' }}>
                    <View style={{ width: `${pct}%`, height: '100%', borderRadius: 999, backgroundColor: C.violet }} />
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </Sketch>

      <WaterCard key={`w${range}`} series={waterSeries} daysLogged={waterDaysLogged} target={waterTarget} range={range} width={W} every={labelEvery} onGoLog={onGoLog} />
      <BodyCard key={`b${range}`} series={bodySeries} daysLogged={bodyDaysLogged} range={range} width={W} every={labelEvery} onGoLog={onGoLog} />
    </View>
  );
});
