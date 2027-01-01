import React, {useEffect, useMemo, useRef, useState} from 'react';
import {unlocked} from '../lib/achievements';
import {BULAN, dayKindWithStats, fertileWindowForMonth, fmt, fromDay, hasLog, stats, summary, toDay} from '../lib/cycle';
import {
  BBT_MAX,
  BBT_MIN,
  CERVICAL_MUCUS_OPTIONS,
  ENERGY_OPTIONS,
  EXERCISE_OPTIONS,
  hasWellnessLog,
  isTtcGoal,
  MED_PRESETS,
  normalizeBbtTemp,
  normalizeExercise,
  normalizeMeds,
  normalizeSleepHours,
  PAIN_OPTIONS,
  SLEEP_MAX,
  SLEEP_MIN,
  SLEEP_PRESETS,
} from '../lib/wellness';
import {formatWaterMl} from '../lib/hydration';
import {CycleRing, Face, Mascot, MOODS} from './doodles';
import {WeekStrip} from './Header';
import {HydrationWidget} from './HydrationWidget';
import {AnimatedShinyText, NumberTicker, ShimmerButton} from './magicui';
import {FadeIn, GrowBar, Pop} from './motion';
import {LiveSticker, Sticker, STICKER_IDS, StickerPicker} from './stickers';
import {BText, Button, C, Chip, GAP, Heading, IconButton, Sketch, Tabs} from './theme';

const SYMPTOMS = ['Kram', 'Sakit kepala', 'Kembung', 'Jerawat', 'Lelah', 'Nyeri payudara'];

const COPY: Record<string, [string, string]> = {
  haid: ['Lagi haid', 'Istirahat cukup. Kompres hangat di perut boleh dicoba.'],
  folikular: ['Fase folikular', 'Energi biasanya mulai naik lagi.'],
  subur: ['Perkiraan masa subur', 'Peluang hamil lebih tinggi di hari-hari ini.'],
  luteal: ['Fase luteal', 'PMS bisa muncul. Pelan-pelan saja.'],
  telat: [
    'Haid belum datang',
    'Siklus bisa bergeser. Kalau mungkin hamil, lakukan tes. Kalau sering telat, periksa ke dokter.',
  ],
  empty: ['Halo!', 'Tandai hari pertama haidmu untuk mulai melihat prediksi.'],
};

const HERO_WASH = 'var(--c-hero-empty)';
const HERO_RING_ACCENT = 'var(--c-berry)';

const statTile: React.CSSProperties = {textAlign: 'center', padding: '2px 4px'};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
};

const DayLog = React.memo(function DayLog({
  date,
  log = {},
  data,
  gotIds,
  onLog,
  onPickSticker,
}: {
  date: string;
  log?: any;
  data: any;
  gotIds?: string[];
  onLog: (d: string, l: any) => void;
  onPickSticker?: (sticker: string) => void;
}) {
  const sym: string[] = log.symptoms || [];
  const got = useMemo(() => gotIds ?? (unlocked(data) as string[]), [gotIds, data]);
  const stickers = useMemo(
    () => STICKER_IDS.filter((id) => got.includes(id) || id === log.sticker),
    [got, log.sticker],
  );
  const [part, setPart] = useState<'mood' | 'body' | 'flow' | 'symptom' | 'note'>('mood');
  const [noteDraft, setNoteDraft] = useState<string>(log.note || '');
  const noteTimer = useRef<number | null>(null);
  const pendingNoteRef = useRef<{date: string; log: any; value: string} | null>(null);
  const onLogRef = useRef(onLog);
  onLogRef.current = onLog;

  useEffect(() => {
    setNoteDraft(log.note || '');
  }, [date, log.note]);

  const flushNote = () => {
    if (noteTimer.current) {
      window.clearTimeout(noteTimer.current);
      noteTimer.current = null;
    }
    const pending = pendingNoteRef.current;
    if (pending) {
      pendingNoteRef.current = null;
      onLogRef.current(pending.date, {...pending.log, note: pending.value});
    }
  };

  useEffect(() => {
    return () => flushNote();
  }, [date]);

  const latestLog = useMemo(() => ({...log, note: noteDraft}), [log, noteDraft]);

  return (
    <Sketch pad={16}>
      <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10}}>
        <Heading icon="pen" tint={C.muted}>
          Catatan {fmt(date)}
        </Heading>
        {log.mood && (
          <BText size={13} weight={600} color={C.soft}>
            {MOODS.find((m) => m.id === log.mood)?.label}
          </BText>
        )}
      </div>

      <Tabs
        label="Jenis catatan"
        value={part}
        onChange={setPart}
        items={[
          {id: 'mood', label: 'Mood', filled: !!(log.mood || log.sticker)},
          {id: 'body', label: 'Tubuh', filled: hasWellnessLog(log)},
          {id: 'flow', label: 'Darah', filled: !!log.flow},
          {id: 'symptom', label: 'Keluhan', filled: sym.length > 0},
          {id: 'note', label: 'Jurnal', filled: !!noteDraft},
        ]}
      />

      <div role="tabpanel" style={{minHeight: 108, paddingTop: part === 'mood' ? 0 : 12}}>
        {part === 'mood' && (
          <>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginTop: 10}}>
              {MOODS.map((m) => {
                const active = log.mood === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      flushNote();
                      onLog(date, {...latestLog, mood: active ? null : m.id});
                    }}
                    className="bk-press cursor-pointer"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: 60,
                      background: active ? `${m.colors[0]}26` : C.paper,
                      borderRadius: 14,
                      border: active ? `1.5px solid ${C.violet}` : `1px solid ${C.line}`,
                      padding: '6px 3px 6px',
                      gap: 3,
                    }}
                  >
                    <Pop on={active}>
                      <span style={{transform: 'scale(0.8)', display: 'flex'}}>
                        <Face mood={m} on={active} />
                      </span>
                    </Pop>
                    <BText size={12} weight={active ? 700 : 500} color={active ? C.ink : C.soft} className="text-[11.5px] lg:text-[12.5px]">
                      {m.label}
                    </BText>
                  </button>
                );
              })}
            </div>
            {stickers.length > 0 && (
              <div style={{marginTop: 12}}>
                <BText size={12.5} weight={600} color={C.soft} style={{display: 'block', marginBottom: 6}}>
                  Stiker hari ini
                </BText>
                <StickerPicker
                  ids={stickers}
                  value={log.sticker}
                  onPick={(sticker) => {
                    flushNote();
                    onLog(date, {...latestLog, sticker});
                    onPickSticker?.(sticker || '');
                  }}
                />
              </div>
            )}
          </>
        )}
        {part === 'body' && (
          <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            {/* Sleep Hours */}
            <div>
              <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8}}>
                <BText size={13.5} weight={700} color={C.ink}>
                  Durasi tidur
                </BText>
                <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                  <Button
                    label="−"
                    size="sm"
                    disabled={(log.sleepHours ?? 0) <= SLEEP_MIN}
                    onPress={() => {
                      flushNote();
                      const curr = log.sleepHours ?? 7;
                      const next = normalizeSleepHours(curr - 0.5);
                      const draft = {...latestLog};
                      if (next === null || next === 0) delete draft.sleepHours;
                      else draft.sleepHours = next;
                      onLog(date, draft);
                    }}
                  />
                  <BText size={14.5} weight={700} tabular style={{minWidth: 56, textAlign: 'center'}}>
                    {log.sleepHours !== undefined ? `${log.sleepHours} jam` : '—'}
                  </BText>
                  <Button
                    label="+"
                    size="sm"
                    disabled={(log.sleepHours ?? 0) >= SLEEP_MAX}
                    onPress={() => {
                      flushNote();
                      const curr = log.sleepHours ?? 6.5;
                      const next = normalizeSleepHours(curr + 0.5);
                      onLog(date, {...latestLog, sleepHours: next ?? 7});
                    }}
                  />
                </div>
              </div>
              <div style={rowStyle}>
                {SLEEP_PRESETS.map((hrs) => {
                  const on = log.sleepHours === hrs;
                  return (
                    <Chip
                      key={hrs}
                      label={`${hrs}j`}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = {...latestLog};
                        if (on) delete draft.sleepHours;
                        else draft.sleepHours = hrs;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Energy */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <BText size={13.5} weight={700} color={C.ink} style={{display: 'block', marginBottom: 8}}>
                Energi hari ini (1–5)
              </BText>
              <div style={rowStyle}>
                {ENERGY_OPTIONS.map((opt) => {
                  const on = log.energy === opt.value;
                  return (
                    <Chip
                      key={opt.value}
                      label={`${opt.value} · ${opt.label}`}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = {...latestLog};
                        if (on) delete draft.energy;
                        else draft.energy = opt.value;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Pain level */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <BText size={13.5} weight={700} color={C.ink} style={{display: 'block', marginBottom: 8}}>
                Tingkat nyeri / kram (0–5)
              </BText>
              <div style={rowStyle}>
                {PAIN_OPTIONS.map((opt) => {
                  const on = log.painLevel === opt.value;
                  return (
                    <Chip
                      key={opt.value}
                      label={`${opt.value} · ${opt.label}`}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = {...latestLog};
                        if (on) delete draft.painLevel;
                        else draft.painLevel = opt.value;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Suhu Basal Tubuh (BBT) */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
                <BText size={13.5} weight={700} color={C.ink}>
                  Suhu basal (BBT)
                </BText>
                <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
                  <Button
                    label="−"
                    size="sm"
                    disabled={log.bbtTemp !== undefined && log.bbtTemp <= BBT_MIN}
                    onPress={() => {
                      flushNote();
                      const base = log.bbtTemp ?? 36.6;
                      const next = normalizeBbtTemp(base - 0.1);
                      const draft = {...latestLog};
                      if (next === null) delete draft.bbtTemp;
                      else draft.bbtTemp = next;
                      onLog(date, draft);
                    }}
                  />
                  <BText size={14.5} weight={700} tabular style={{minWidth: 64, textAlign: 'center'}}>
                    {log.bbtTemp !== undefined ? `${log.bbtTemp.toFixed(1)} °C` : '—'}
                  </BText>
                  <Button
                    label="+"
                    size="sm"
                    disabled={log.bbtTemp !== undefined && log.bbtTemp >= BBT_MAX}
                    onPress={() => {
                      flushNote();
                      const base = log.bbtTemp ?? 36.4;
                      const next = normalizeBbtTemp(base + 0.1);
                      onLog(date, {...latestLog, bbtTemp: next ?? 36.5});
                    }}
                  />
                  {log.bbtTemp !== undefined && (
                    <Chip
                      label="Hapus"
                      on={false}
                      onPress={() => {
                        flushNote();
                        const draft = {...latestLog};
                        delete draft.bbtTemp;
                        onLog(date, draft);
                      }}
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Cairan Serviks */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <BText size={13.5} weight={700} color={C.ink} style={{display: 'block', marginBottom: 8}}>
                Cairan serviks
              </BText>
              <div style={rowStyle}>
                {CERVICAL_MUCUS_OPTIONS.map((opt) => {
                  const on = log.cervicalMucus === opt;
                  return (
                    <Chip
                      key={opt}
                      label={opt}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = {...latestLog};
                        if (on) delete draft.cervicalMucus;
                        else draft.cervicalMucus = opt;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Obat & Suplemen */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <BText size={13.5} weight={700} color={C.ink} style={{display: 'block', marginBottom: 8}}>
                Obat & suplemen
              </BText>
              <div style={rowStyle}>
                {MED_PRESETS.map((med) => {
                  const currentMeds: string[] = Array.isArray(log.meds) ? log.meds : [];
                  const on = currentMeds.includes(med);
                  return (
                    <Chip
                      key={med}
                      label={med}
                      on={on}
                      fill={C.line}
                      onPress={() => {
                        flushNote();
                        const nextMeds = normalizeMeds(
                          on ? currentMeds.filter((x) => x !== med) : [...currentMeds, med],
                        );
                        const draft = {...latestLog};
                        if (nextMeds.length === 0) delete draft.meds;
                        else draft.meds = nextMeds;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Olahraga */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <BText size={13.5} weight={700} color={C.ink} style={{display: 'block', marginBottom: 8}}>
                Olahraga
              </BText>
              <div style={rowStyle}>
                {EXERCISE_OPTIONS.map((ex) => {
                  const on = log.exercise === ex;
                  return (
                    <Chip
                      key={ex}
                      label={ex}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const nextEx = on ? null : normalizeExercise(ex);
                        const draft = {...latestLog};
                        if (!nextEx) delete draft.exercise;
                        else draft.exercise = nextEx;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {part === 'flow' && (
          <div style={rowStyle}>
            {['Flek', 'Sedikit', 'Sedang', 'Banyak'].map((v) => (
              <Chip
                key={v}
                label={v}
                on={log.flow === v}
                onPress={() => {
                  flushNote();
                  onLog(date, {...latestLog, flow: log.flow === v ? null : v});
                }}
              />
            ))}
          </div>
        )}
        {part === 'symptom' && (
          <div style={rowStyle}>
            {SYMPTOMS.map((s) => {
              const on = sym.includes(s);
              return (
                <Chip
                  key={s}
                  label={s}
                  on={on}
                  onPress={() => {
                    flushNote();
                    onLog(date, {
                      ...latestLog,
                      symptoms: on ? sym.filter((x) => x !== s) : [...sym, s],
                    });
                  }}
                />
              );
            })}
          </div>
        )}
        {part === 'note' && (
          <textarea
            value={noteDraft}
            onChange={(e) => {
              const val = e.target.value;
              setNoteDraft(val);
              pendingNoteRef.current = {date, log, value: val};
              if (noteTimer.current) window.clearTimeout(noteTimer.current);
              noteTimer.current = window.setTimeout(flushNote, 320);
            }}
            onBlur={flushNote}
            aria-label="Catatan harian"
            maxLength={500}
            rows={5}
            placeholder="Tulis catatan kecil untuk hari ini..."
            style={{
              width: '100%',
              minHeight: 112,
              padding: '12px 14px',
              backgroundColor: C.paper,
              border: `1px solid ${C.line}`,
              borderRadius: 14,
              resize: 'vertical',
              fontSize: 15,
              lineHeight: 1.5,
              color: C.ink,
            }}
          />
        )}
      </div>
    </Sketch>
  );
});

const PHASE_LABEL: Record<string, string> = {
  haid: 'Fase haid',
  folikular: 'Fase folikular',
  subur: 'Masa subur',
  luteal: 'Fase luteal',
  telat: 'Terlambat',
};

export const Home = React.memo(function Home({
  data,
  today,
  greeting,
  tipText,
  gotIds,
  cycleGoal,
  onStart,
  onEnd,
  onLog,
  onSetWater,
  onSettings,
  onPickDate,
  onLoadExample,
  onPickSticker,
}: {
  data: any;
  today: string;
  greeting: string;
  tipText: string;
  gotIds?: string[];
  cycleGoal?: string;
  onStart: (d: string) => void;
  onEnd: (d: string) => void;
  onLog: (d: string, l: any) => void;
  onSetWater: (d: string, ml: number) => void;
  onSettings: (patch: any) => void;
  onPickDate: (d?: string) => void;
  onLoadExample?: () => void;
  onPickSticker?: (sticker: string) => void;
}) {
  const ring = 216;
  const s: any = useMemo(
    () => summary(data.periods, today, data.settings),
    [data.periods, today, data.settings],
  );
  const ringKinds = useMemo(() => {
    if (s.empty || !s.last) return [];
    const baseDay = toDay(s.last.start);
    return Array.from({length: s.cycle}, (_, i) =>
      dayKindWithStats(fromDay(baseDay + i), s, today),
    );
  }, [s, today]);
  const remind =
    data.settings.remindDays &&
    !s.empty &&
    s.daysLeft >= 0 &&
    s.daysLeft <= data.settings.remindDays;
  const ttc = isTtcGoal(cycleGoal || data.settings?.cycleGoal);
  const daysToOv = !s.empty && s.ovulation ? toDay(s.ovulation) - toDay(today) : null;
  let [title, tip] = COPY[s.phase];
  if (ttc && !s.empty) {
    if (s.phase === 'subur') {
      title = daysToOv === 0 ? 'Hari puncak ovulasi' : 'Jendela subur aktif';
      tip = 'Peluang konsepsi sedang tinggi. Pantau suhu basal dan cairan serviks.';
    } else if (s.phase === 'folikular') {
      title = 'Menuju masa subur';
      tip =
        daysToOv !== null && daysToOv > 0
          ? `Perkiraan ovulasi ${daysToOv} hari lagi. Catat BBT tiap pagi.`
          : 'Mulai catat suhu basal untuk mengenali puncak subur.';
    }
  }
  const todayLog = data.logs[today] || {};
  const sticker = todayLog.sticker;
  const heroAccent = HERO_RING_ACCENT;
  const todayMoodLabel = MOODS.find((m) => m.id === todayLog.mood)?.label || null;
  const todaySymptoms: string[] = Array.isArray(todayLog.symptoms) ? todayLog.symptoms : [];
  const todayWaterMl = typeof todayLog.waterMl === 'number' && todayLog.waterMl > 0 ? todayLog.waterMl : 0;
  const hasTodaySnapshot = Boolean(
    todayMoodLabel || todayLog.sleepHours > 0 || todayLog.energy >= 1 || todayWaterMl > 0 || todaySymptoms.length > 0,
  );

  return (
    <FadeIn className="space-y-4 lg:space-y-5">
      {/* Desktop & Tablet greeting with unboxed date metadata */}
      <div className="hidden items-baseline justify-between gap-4 md:flex">
        <div className="min-w-0">
          <h1
            className="font-display text-[24px] font-bold leading-tight tracking-[-0.025em] lg:text-[28px]"
            style={{color: C.ink}}
          >
            {greeting}
          </h1>
          <p className="mt-0.5 text-[13.5px] lg:text-[14.5px]" style={{color: C.soft}}>
            {tipText}
          </p>
        </div>

        <BText size={13} weight={600} color={C.soft} tabular className="shrink-0 text-[12.5px] lg:text-[13.5px]">
          {Number(today.slice(8))} {BULAN[Number(today.slice(5, 7)) - 1]} {today.slice(0, 4)}
        </BText>
      </div>

      {/* 2-page notebook spread on tablet & desktop, single cozy column on mobile */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-5">
        <div className="flex flex-col gap-3 md:col-span-5 lg:gap-3.5">
          <div style={{position: 'relative'}}>
            <div
              aria-hidden="true"
              className={`mu-hero-glow${s.phase === 'subur' ? ' mu-hero-glow--subur' : ''}`}
            />
            <div
              style={{
                borderRadius: 26,
                position: 'relative',
                zIndex: 1,
                overflow: 'hidden',
                border: `1px solid ${C.line}`,
                background: `linear-gradient(180deg, ${HERO_WASH} 0%, var(--c-card) 68%)`,
                boxShadow: `0 16px 36px -22px color-mix(in srgb, ${heroAccent} 32%, transparent), 0 4px 16px -8px var(--c-drop-shadow)`,
              }}
            >
              <div
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '20px 20px 20px',
                }}
              >
                {/* Top phase kicker */}
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: sticker ? 'space-between' : 'center',
                    marginBottom: 8,
                    minHeight: 26,
                  }}
                >
                  {!s.empty && (
                    <AnimatedShinyText
                      baseColor={C.soft}
                      glintColor={heroAccent}
                      style={{fontSize: 12.5, fontWeight: 700, letterSpacing: '0.015em', fontVariantNumeric: 'tabular-nums'}}
                    >
                      {`${PHASE_LABEL[s.phase] || 'Siklus'} · Hari ke-${s.cycleDay}/${s.cycle}`}
                    </AnimatedShinyText>
                  )}

                  {!!sticker && (
                    <div
                      style={{
                        backgroundColor: 'var(--c-card)',
                        border: `1px solid ${C.line}`,
                        borderRadius: 999,
                        padding: 3,
                        boxShadow: '0 2px 6px var(--c-drop-shadow)',
                      }}
                    >
                      <Pop key={sticker} on>
                        <LiveSticker id={sticker} size={26} />
                      </Pop>
                    </div>
                  )}
                </div>

                {s.empty ? (
                  <div style={{margin: '4px 0'}}>
                    <Mascot phase={s.phase} size={156} />
                  </div>
                ) : (
                  <div style={{position: 'relative', padding: 2}}>
                    <CycleRing
                      size={ring}
                      current={Math.max(0, Math.min(s.cycleDay, s.cycle) - 1)}
                      kinds={ringKinds}
                    >
                      <Mascot phase={s.phase} size={ring * 0.64} />
                    </CycleRing>
                  </div>
                )}

                {!s.empty && (
                  <div
                    aria-hidden="true"
                    className="mt-2 flex items-center justify-center gap-3 text-[11.5px] font-medium"
                    style={{color: C.soft}}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{backgroundColor: '#FF6A9D'}} />
                      Haid
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{backgroundColor: '#41B88E'}} />
                      Subur
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full" style={{backgroundColor: '#F5BA3B'}} />
                      Ovulasi
                    </span>
                  </div>
                )}

                <h2
                  className="font-display mt-3.5 text-center text-[28px] font-extrabold leading-tight tracking-[-0.025em] sm:text-[31px]"
                  style={{color: C.ink}}
                >
                  {title}
                </h2>
                <p
                  className="mt-1.5 text-center text-[14px] leading-relaxed"
                  style={{color: C.soft, maxWidth: 280}}
                >
                  {tip}
                </p>

                {/* At-a-glance divided stat strip inside hero */}
                {!s.empty && (
                  <div
                    style={{
                      width: '100%',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr',
                      marginTop: 18,
                      paddingTop: 14,
                      borderTop: `1px solid ${C.line}`,
                    }}
                  >
                    <div style={statTile}>
                      <BText size={12} weight={500} color={C.soft} style={{display: 'block', marginBottom: 2}}>
                        {ttc && daysToOv !== null && daysToOv >= 0 ? 'Ovulasi lagi' : s.daysLeft < 0 ? 'Telat' : 'Haid lagi'}
                      </BText>
                      <BText size={16} weight={700} color={C.ink} tabular style={{display: 'block'}}>
                        {ttc && daysToOv !== null && daysToOv >= 0 ? (
                          daysToOv === 0 ? 'Hari ini' : <><NumberTicker value={daysToOv} /> hr</>
                        ) : s.daysLeft > 0 ? (
                          <><NumberTicker value={s.daysLeft} /> hr</>
                        ) : s.daysLeft === 0 ? (
                          'Hari ini'
                        ) : (
                          `${-s.daysLeft} hr`
                        )}
                      </BText>
                    </div>
                    <div style={{...statTile, borderLeft: `1px solid ${C.line}`}}>
                      <BText size={12} weight={500} color={C.soft} style={{display: 'block', marginBottom: 2}}>
                        {ttc ? 'Masa subur' : 'Perkiraan'}
                      </BText>
                      <BText size={16} weight={700} color={C.ink} tabular style={{display: 'block'}}>
                        {ttc && s.fertile
                          ? `${fmt(s.fertile[0])}–${fmt(s.fertile[1]).split(' ')[0]}`
                          : fmt(s.next)}
                      </BText>
                    </div>
                    <div style={{...statTile, borderLeft: `1px solid ${C.line}`}}>
                      <BText size={12} weight={500} color={C.soft} style={{display: 'block', marginBottom: 2}}>
                        Ovulasi
                      </BText>
                      <BText size={16} weight={700} color={C.ink} tabular style={{display: 'block'}}>
                        {fmt(s.ovulation)}
                      </BText>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {!!remind && (
            <Sketch fill={C.sun} pad={14}>
              <BText size={14} weight={600} color={C.amberInk}>
                Pengingat:{' '}
                {s.daysLeft === 0
                  ? 'haid diperkirakan hari ini.'
                  : `haid diperkirakan ${s.daysLeft} hari lagi.`}{' '}
                Siapkan pembalut.
              </BText>
            </Sketch>
          )}

          {s.ongoing ? (
            <Button
              label="Haid selesai hari ini"
              fill={C.card}
              color={C.ink}
              stroke={C.line}
              size="lg"
              onPress={() => onEnd(today)}
              style={{width: '100%'}}
            />
          ) : (
            <ShimmerButton
              minHeight={48}
              onClick={() => onStart(today)}
              style={{width: '100%'}}
            >
              <span>Haid mulai hari ini</span>
            </ShimmerButton>
          )}

          {s.empty && (
            <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
              <Button
                label="Haid terakhir sudah lewat? Pilih tanggalnya"
                onPress={onPickDate}
                style={{width: '100%'}}
              />
              {onLoadExample && !data.example && (
                <button
                  type="button"
                  onClick={onLoadExample}
                  className="bk-press cursor-pointer"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    padding: '6px 8px',
                    color: C.soft,
                    fontSize: 13.5,
                    fontWeight: 600,
                    textDecoration: 'underline',
                    textUnderlineOffset: 4,
                  }}
                >
                  Coba dengan data contoh
                </button>
              )}
            </div>
          )}

          {/* Grounded real-data snapshot card balancing the left desktop column */}
          {!s.empty && (
            <div
              className="hidden rounded-[22px] p-4 md:block"
              style={{
                backgroundColor: C.card,
                border: `1px solid ${C.line}`,
                boxShadow: '0 8px 24px -20px var(--c-drop-shadow)',
              }}
            >
              <div className="flex items-baseline justify-between gap-2 pb-2.5" style={{borderBottom: `1px solid ${C.line}`}}>
                <span className="text-[13.5px] font-bold" style={{color: C.ink}}>
                  Ringkasan hari ini
                </span>
                <span className="text-[12px] font-medium tabular-nums" style={{color: C.soft}}>
                  {fmt(today)}
                </span>
              </div>
              {hasTodaySnapshot ? (
                <>
                  <div className="mt-2.5 grid grid-cols-2">
                    <div className="pb-2.5 pr-3">
                      <div className="text-[11.5px]" style={{color: C.soft}}>Mood</div>
                      <div className="mt-0.5 text-[14px] font-bold" style={{color: C.ink}}>
                        {todayMoodLabel || '—'}
                      </div>
                    </div>
                    <div className="pb-2.5 pl-3" style={{borderLeft: `1px solid ${C.line}`}}>
                      <div className="text-[11.5px]" style={{color: C.soft}}>Tidur</div>
                      <div className="mt-0.5 text-[14px] font-bold tabular-nums" style={{color: C.ink}}>
                        {todayLog.sleepHours > 0 ? `${todayLog.sleepHours} jam` : '—'}
                      </div>
                    </div>
                    <div className="pt-2.5 pr-3" style={{borderTop: `1px solid ${C.line}`}}>
                      <div className="text-[11.5px]" style={{color: C.soft}}>Energi</div>
                      <div className="mt-0.5 text-[14px] font-bold tabular-nums" style={{color: C.ink}}>
                        {todayLog.energy >= 1 ? `${todayLog.energy}/5` : '—'}
                      </div>
                    </div>
                    <div className="pt-2.5 pl-3" style={{borderTop: `1px solid ${C.line}`, borderLeft: `1px solid ${C.line}`}}>
                      <div className="text-[11.5px]" style={{color: C.soft}}>Air minum</div>
                      <div className="mt-0.5 text-[14px] font-bold tabular-nums" style={{color: C.ink}}>
                        {todayWaterMl > 0 ? `${formatWaterMl(todayWaterMl)} ml` : '—'}
                      </div>
                    </div>
                  </div>
                  {(todaySymptoms.length > 0 || todayLog.painLevel !== undefined) && (
                    <p
                      className="mt-2.5 border-t pt-2.5 text-[12px]"
                      style={{borderColor: C.line, color: C.soft}}
                    >
                      {todaySymptoms.length > 0 && (
                        <>
                          Keluhan:{' '}
                          <strong className="font-semibold" style={{color: C.ink}}>
                            {todaySymptoms.join(', ')}
                          </strong>
                        </>
                      )}
                      {todaySymptoms.length > 0 && todayLog.painLevel !== undefined ? ' · ' : ''}
                      {todayLog.painLevel !== undefined && (
                        <>
                          Nyeri:{' '}
                          <strong className="font-semibold tabular-nums" style={{color: C.ink}}>
                            {todayLog.painLevel}/5
                          </strong>
                        </>
                      )}
                    </p>
                  )}
                </>
              ) : (
                <p className="mt-2.5 text-[12.5px] leading-relaxed" style={{color: C.soft}}>
                  Belum ada catatan hari ini. Isi mood, durasi tidur, atau target air minum di panel sebelah.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3.5 md:col-span-7 lg:gap-4">
          <div className="hidden md:block">
            <Sketch pad={10} lift={1}>
              <WeekStrip compact data={data} today={today} onPress={onPickDate} />
            </Sketch>
          </div>
          <DayLog
            date={today}
            log={data.logs[today]}
            data={data}
            gotIds={gotIds}
            onLog={onLog}
            onPickSticker={onPickSticker}
          />
          <HydrationWidget
            phase={s.phase}
            today={today}
            logs={data.logs}
            settings={data.settings}
            onSetWater={onSetWater}
            onSettings={onSettings}
          />
        </div>
      </div>
    </FadeIn>
  );
});

const LOOK: Record<string, [string, string]> = {
  period: ['#FF94B5', C.ink],
  predicted: [C.blush, C.ink],
  fertile: [C.mint, C.leaf],
  ovulation: [C.sun, C.amberInk],
};

const Ring = ({color}: {color: string}) => (
  <svg
    style={{position: 'absolute', pointerEvents: 'none'}}
    width={42}
    height={42}
    viewBox="0 0 40 40"
  >
    <path
      d="M22 3 C33 4 39 13 36 24 C33 35 22 39 13 35 C3 30 1 18 7 10 C12 3 20 2 28 5"
      fill="none"
      stroke={color}
      strokeWidth={2.2}
      strokeLinecap="round"
    />
  </svg>
);

export const Calendar = React.memo(function Calendar({
  data,
  today,
  initialDate,
  gotIds,
  onStart,
  onEnd,
  onRemove,
  onLog,
}: {
  data: any;
  today: string;
  initialDate?: string | null;
  gotIds?: string[];
  onStart: (d: string) => void;
  onEnd: (d: string) => void;
  onRemove: (d: string) => void;
  onLog: (d: string, l: any) => void;
}) {
  const [ym, setYm] = useState<[number, number]>(() => {
    const target = initialDate || today;
    const [yy, mm] = target.slice(0, 7).split('-').map(Number);
    return [yy, mm];
  });
  const [picked, setPicked] = useState(() => initialDate || today);
  const [dir, setDir] = useState(0);
  const [filterMode, setFilterMode] = useState<'all' | 'fertile'>('all');
  const [y, m] = ym;

  useEffect(() => {
    if (!initialDate) return;
    setPicked(initialDate);
    const [yy, mm] = initialDate.slice(0, 7).split('-').map(Number);
    setYm([yy, mm]);
  }, [initialDate]);

  const move = (d: number) => {
    setDir(d);
    const x = new Date(Date.UTC(y, m - 1 + d, 1));
    setYm([x.getUTCFullYear(), x.getUTCMonth() + 1]);
  };

  const cells = useMemo(() => {
    const first = Date.UTC(y, m - 1, 1) / 864e5;
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lead = (new Date(first * 864e5).getUTCDay() + 6) % 7;
    const s = stats(data.periods, data.settings);
    const list: Array<{d: string; kind: string | null} | null> = [
      ...Array(lead).fill(null),
      ...Array.from({length: count}, (_, i) => {
        const d = fromDay(first + i);
        return {d, kind: dayKindWithStats(d, s, today)};
      }),
    ];
    while (list.length % 7) list.push(null);
    return list;
  }, [y, m, data.periods, data.settings, today]);

  const fertileInfo = useMemo(
    () => fertileWindowForMonth(data.periods, data.settings, y, m, today),
    [data.periods, data.settings, y, m, today],
  );

  const starts = data.periods.find((p: any) => p.start === picked);
  const future = toDay(picked) > toDay(today);

  return (
    <FadeIn className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-6">
      <div className="flex flex-col gap-3.5 md:col-span-6 lg:gap-4">
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px'}}>
          <IconButton name="back" label="Bulan sebelumnya" onPress={() => move(-1)} />
          <BText title size={24} weight={700}>
            {BULAN[m - 1]} {y}
          </BText>
          <IconButton name="next" label="Bulan berikutnya" onPress={() => move(1)} />
        </div>

        <div
          role="tablist"
          aria-label="Filter kalender"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 4,
            padding: 4,
            borderRadius: 14,
            backgroundColor: C.card,
            border: `1px solid ${C.line}`,
          }}
        >
          {(
            [
              {id: 'all', label: 'Semua'},
              {id: 'fertile', label: 'Prediksi Subur'},
            ] as const
          ).map((opt) => {
            const active = filterMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(opt.id)}
                className="bk-press"
                style={{
                  minHeight: 34,
                  borderRadius: 10,
                  border: 'none',
                  backgroundColor: active ? C.card : 'transparent',
                  boxShadow: active ? '0 1px 4px rgba(31, 29, 26, 0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                {opt.id === 'fertile' && (
                  <span
                    aria-hidden="true"
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 99,
                      backgroundColor: active ? C.berry : C.soft,
                    }}
                  />
                )}
                <BText size={13.5} weight={active ? 700 : 600} color={active ? C.ink : C.soft}>
                  {opt.label}
                </BText>
              </button>
            );
          })}
        </div>

        {filterMode === 'fertile' && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 14,
              backgroundColor: C.muted,
              border: `1px solid ${C.line}`,
            }}
          >
            <BText size={13.5} weight={700} color={C.ink} style={{display: 'block'}}>
              {fertileInfo.summaryLabel}
            </BText>
          </div>
        )}

        <Sketch pad={20}>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 8}}>
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
              <BText key={d} size={13} weight={600} color={C.soft} style={{textAlign: 'center'}}>
                {d}
              </BText>
            ))}
          </div>
          <FadeIn key={`${y}-${m}`} x={dir * 26} y={0}>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', rowGap: 2}}>
              {cells.map((cell, i) => {
                if (!cell) return <div key={`empty-${i}`} style={{height: 46}} />;
                const {d, kind} = cell;
                const isFertileKind = kind === 'fertile' || kind === 'ovulation';
                const visibleKind = filterMode === 'fertile' ? (isFertileKind ? kind : null) : kind;
                const [bg, fg] = (visibleKind && LOOK[visibleKind]) || ['transparent', C.ink];
                const dimmed = filterMode === 'fertile' && !isFertileKind;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPicked(d)}
                    aria-pressed={d === picked}
                    aria-label={`${fmt(d)}${kind ? `, ${kind}` : ''}${d === today ? ', hari ini' : ''}`}
                    className="bk-press"
                    style={{
                      position: 'relative',
                      height: 46,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'transparent',
                      border: 'none',
                      padding: 0,
                      opacity: dimmed && d !== picked ? 0.3 : 1,
                      transition: 'opacity 180ms ease',
                    }}
                  >
                    {bg !== 'transparent' && (
                      <svg
                        style={{position: 'absolute', pointerEvents: 'none'}}
                        width={40}
                        height={38}
                        viewBox="0 0 40 38"
                      >
                        <path
                          d={
                            Number(d.slice(8)) % 2
                              ? 'M20 4 C30 3 37 10 36 19 C36 29 29 34 19 34 C9 35 3 28 4 19 C4 10 10 4 23 5'
                              : 'M18 4 C29 2 36 9 37 18 C37 27 31 35 20 34 C11 34 3 29 3 20 C3 11 9 6 21 4'
                          }
                          fill={bg}
                          stroke={visibleKind === 'predicted' ? C.berry : 'none'}
                          strokeWidth={1.35}
                          strokeDasharray={visibleKind === 'predicted' ? '4 3' : undefined}
                        />
                      </svg>
                    )}
                    {d === picked && <Ring color={C.berry} />}
                    <BText
                      size={15}
                      weight={d === picked || d === today || (filterMode === 'fertile' && isFertileKind) ? 700 : 500}
                      color={fg}
                      tabular
                      style={{
                        position: 'relative',
                        textDecoration: d === today ? 'underline' : 'none',
                        textUnderlineOffset: 3,
                      }}
                    >
                      {Number(d.slice(8))}
                    </BText>
                    {data.logs[d]?.sticker ? (
                      <span style={{position: 'absolute', right: 1, bottom: -1}}>
                        <Sticker id={data.logs[d].sticker} size={18} />
                      </span>
                    ) : hasLog(data.logs[d]) ? (
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          bottom: 4,
                          width: 5,
                          height: 5,
                          borderRadius: 3,
                          backgroundColor: C.stroke,
                        }}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </FadeIn>
        </Sketch>

        <div style={{...rowStyle, justifyContent: 'center', gap: 20, paddingTop: 2}}>
          {(
            (filterMode === 'fertile'
              ? [
                  ['Subur', C.mint, false],
                  ['Ovulasi', C.sun, false],
                ]
              : [
                  ['Haid', '#FF94B5', false],
                  ['Prediksi', C.blush, true],
                  ['Subur', C.mint, false],
                  ['Ovulasi', C.sun, false],
                ]) as Array<readonly [string, string, boolean]>
          ).map(([t, c, dashed]) => (
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 7}}>
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  backgroundColor: c,
                  border: `1.5px ${dashed ? 'dashed' : 'solid'} ${dashed ? C.berry : C.stroke}`,
                  display: 'inline-block',
                }}
              />
              <BText size={13.5} weight={500} color={C.soft}>
                {t}
              </BText>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 md:col-span-6 lg:gap-5">
        {future ? (
          <Sketch pad={28} style={{textAlign: 'center'}}>
            <BText title size={22} weight={700} style={{display: 'block'}}>
              {fmt(picked)} belum tiba
            </BText>
            <BText size={14.5} color={C.soft} style={{display: 'block', marginTop: 8}}>
              Tanggal ini belum bisa dicatat. Pilih hari ini atau sebelumnya.
            </BText>
          </Sketch>
        ) : (
          <>
            <Sketch pad={18}>
              <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12}}>
                <BText title size={22} weight={700} tabular>
                  {fmt(picked)} {picked.slice(0, 4)}
                </BText>
                <div style={rowStyle}>
                  {starts ? (
                    <Button
                      label={`Hapus haid ${fmt(picked)}`}
                      color={C.berry}
                      size="sm"
                      onPress={() => onRemove(picked)}
                    />
                  ) : (
                    <Button
                      label="Mulai haid"
                      fill={C.berry}
                      color={C.onBerry}
                      size="sm"
                      onPress={() => onStart(picked)}
                    />
                  )}
                  <Button
                    label="Selesai"
                    fill={C.card}
                    color={C.ink}
                    size="sm"
                    onPress={() => onEnd(picked)}
                  />
                </div>
              </div>
            </Sketch>
            <DayLog date={picked} log={data.logs[picked]} data={data} gotIds={gotIds} onLog={onLog} />
          </>
        )}
      </div>
    </FadeIn>
  );
});

export const History = React.memo(function History({data}: {data: any}) {
  const {s, items, top} = useMemo(() => {
    const computed = stats(data.periods, data.settings);
    const reversed = [...computed.list].reverse();
    const tally: Record<string, number> = {};
    Object.values(data.logs).forEach((l: any) =>
      (l.symptoms || []).forEach((x: string) => {
        tally[x] = (tally[x] || 0) + 1;
      }),
    );
    const topList = Object.entries(tally)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    return {s: computed, items: reversed, top: topList};
  }, [data.periods, data.settings, data.logs]);

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: GAP}}>
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16}}>
        <Sketch fill={C.card} pad={20}>
          <BText title size={34} weight={700} tabular style={{display: 'block'}}>
            <NumberTicker value={s.cycle} />
          </BText>
          <BText size={14} weight={500} color={C.soft} style={{display: 'block', marginTop: 2}}>
            hari per siklus
          </BText>
        </Sketch>
        <Sketch fill={C.card} pad={20}>
          <BText title size={34} weight={700} tabular style={{display: 'block'}}>
            <NumberTicker value={s.period} />
          </BText>
          <BText size={14} weight={500} color={C.soft} style={{display: 'block', marginTop: 2}}>
            hari lama haid
          </BText>
        </Sketch>
      </div>

      <BText size={14} color={C.soft}>
        {data.settings.manual
          ? 'Memakai angka yang kamu atur.'
          : s.samples
            ? `Rata-rata dari ${s.samples} siklus terakhir.`
            : 'Belum cukup data, memakai angka di tab Atur.'}
      </BText>

      {top.length > 0 && (
        <Sketch pad={20}>
          <BText title size={20} weight={700} style={{display: 'block', marginBottom: 6}}>
            Keluhan tersering
          </BText>
          {top.map(([name, n]) => (
            <div key={name} style={{marginTop: 12}}>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 5}}>
                <BText size={14.5} weight={600}>
                  {name}
                </BText>
                <BText size={14} color={C.soft} tabular>
                  {n} hari
                </BText>
              </div>
              <GrowBar fraction={n / top[0][1]} color={C.berry} />
            </div>
          ))}
        </Sketch>
      )}

      {items.length === 0 ? (
        <Sketch pad={26} style={{textAlign: 'center'}}>
          <BText title size={20} weight={700} style={{display: 'block'}}>
            Belum ada catatan haid
          </BText>
          <BText size={14.5} color={C.soft} style={{display: 'block', marginTop: 6}}>
            Tandai hari pertama haid di Beranda atau Kalender agar riwayat muncul di sini.
          </BText>
        </Sketch>
      ) : (
        <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
          {items.map((p: any, i: number) => {
            const newer: any = items[i - 1];
            const gap = newer ? toDay(newer.start) - toDay(p.start) : null;
            return (
              <div key={p.start} className="bk-cv-auto">
                <Sketch pad={16} lift={1}>
                  <BText size={17} weight={700} tabular style={{display: 'block'}}>
                    {fmt(p.start)} {p.start.slice(0, 4)} – {p.end ? fmt(p.end) : 'berlangsung'}
                  </BText>
                  <BText size={13.5} color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
                    {gap !== null ? `Siklus ${gap} hari` : 'Siklus saat ini'}
                  </BText>
                </Sketch>
              </div>
            );
          })}
        </div>
      )}

      <BText size={13} color={C.soft}>
        Prediksi hanya perkiraan. Jangan dipakai sebagai kontrasepsi atau diagnosis.
      </BText>
    </div>
  );
});
