import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  CalendarDays,
  Check,
  Droplet,
  Droplets,
  Dumbbell,
  Minus,
  Moon,
  Pill,
  Plus,
  Sparkles,
  Thermometer,
  Zap,
} from 'lucide-react';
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
import {getPhaseMood} from '../lib/phaseTheme';
import {CycleRing, Face, Mascot, MOODS} from './doodles';
import {WeekStrip} from './Header';
import {HydrationWidget} from './HydrationWidget';
import {AnimatedShinyText, NumberTicker, ShimmerButton} from './magicui';
import {FadeIn, GrowBar, Pop} from './motion';
import {Row, RowGroup, Sheet} from './Sheet';
import {LiveSticker, Sticker, STICKER_IDS, StickerPicker} from './stickers';
import {BText, Button, C, Chip, GAP, IconButton, Sketch} from './theme';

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

const statTile: React.CSSProperties = {textAlign: 'center', padding: '2px 4px'};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
};

const FLOW_LEVELS = [
  {id: 'Flek', desc: 'Sangat ringan', drops: 1},
  {id: 'Sedikit', desc: 'Ringan', drops: 2},
  {id: 'Sedang', desc: 'Normal', drops: 3},
  {id: 'Banyak', desc: 'Deras', drops: 4},
] as const;

const JOURNAL_PROMPTS = [
  'Tidur cukup',
  'Perut terasa nyaman',
  'Kram ringan',
  'Butuh istirahat lebih',
  'Lagi produktif',
] as const;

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
  const sym: string[] = Array.isArray(log.symptoms) ? log.symptoms : [];
  const got = useMemo(() => gotIds ?? (unlocked(data) as string[]), [gotIds, data]);
  const stickers = useMemo(
    () => STICKER_IDS.filter((id) => got.includes(id) || id === log.sticker),
    [got, log.sticker],
  );
  const [part, setPart] = useState<'mood' | 'body' | 'flow' | 'symptom' | 'note'>('mood');
  const [noteDraft, setNoteDraft] = useState<string>(log.note || '');
  const [noteSaving, setNoteSaving] = useState(false);
  const noteTimer = useRef<number | null>(null);
  const pendingNoteRef = useRef<{date: string; log: any; value: string} | null>(null);
  const onLogRef = useRef(onLog);
  onLogRef.current = onLog;

  useEffect(() => {
    setNoteDraft(log.note || '');
    setNoteSaving(false);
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
    setNoteSaving(false);
  };

  useEffect(() => {
    return () => flushNote();
  }, [date]);

  const latestLog = useMemo(() => ({...log, note: noteDraft}), [log, noteDraft]);

  const moodMeta = MOODS.find((m) => m.id === log.mood) || null;
  const filledTabs = [
    Boolean(log.mood || log.sticker),
    hasWellnessLog(log),
    Boolean(log.flow),
    sym.length > 0,
    Boolean(noteDraft.trim()),
  ].filter(Boolean).length;

  const bbtVal =
    typeof log.bbtTemp === 'number' && Number.isFinite(log.bbtTemp) ? log.bbtTemp : null;

  const summaryPills = useMemo(() => {
    const items: Array<{key: string; tab: typeof part; text: string}> = [];
    if (moodMeta) items.push({key: 'mood', tab: 'mood', text: moodMeta.label});
    if (log.sleepHours > 0) items.push({key: 'sleep', tab: 'body', text: `Tidur ${log.sleepHours}j`});
    if (log.energy >= 1) items.push({key: 'energy', tab: 'body', text: `Energi ${log.energy}/5`});
    if (bbtVal !== null) items.push({key: 'bbt', tab: 'body', text: `${bbtVal.toFixed(1)} °C`});
    if (log.flow) items.push({key: 'flow', tab: 'flow', text: `Darah: ${log.flow}`});
    if (sym.length > 0) {
      items.push({
        key: 'sym',
        tab: 'symptom',
        text: sym.length === 1 ? sym[0] : `${sym.length} keluhan`,
      });
    }
    if (noteDraft.trim()) items.push({key: 'note', tab: 'note', text: 'Jurnal tertulis'});
    return items;
  }, [moodMeta, log.sleepHours, log.energy, bbtVal, log.flow, sym, noteDraft]);

  const tabItems: Array<{
    id: typeof part;
    label: string;
    filled: boolean;
  }> = [
    {id: 'mood', label: 'Mood', filled: !!(log.mood || log.sticker)},
    {id: 'body', label: 'Tubuh', filled: hasWellnessLog(log)},
    {id: 'flow', label: 'Darah', filled: !!log.flow},
    {id: 'symptom', label: 'Keluhan', filled: sym.length > 0},
    {id: 'note', label: 'Jurnal', filled: !!noteDraft.trim()},
  ];

  const handleNoteChange = (val: string) => {
    const clipped = val.slice(0, 500);
    setNoteDraft(clipped);
    setNoteSaving(true);
    pendingNoteRef.current = {date, log, value: clipped};
    if (noteTimer.current) window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(flushNote, 320);
  };

  return (
    <section
      aria-label={`Catatan ${fmt(date)}`}
      className="rounded-[24px] p-4 sm:p-5"
      style={{
        backgroundColor: C.card,
        border: `1px solid ${C.line}`,
        boxShadow: '0 10px 28px -22px var(--c-drop-shadow)',
      }}
    >
      {/* Card Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2
            className="font-display m-0 truncate text-title3 font-bold tracking-[-0.02em] sm:text-title3"
            style={{color: C.ink}}
          >
            Catatan {fmt(date)}
          </h2>
          <p className="mt-0.5 mb-0 text-caption1 font-medium" style={{color: C.soft}}>
            {filledTabs > 0
              ? `${filledTabs} dari 5 bagian sudah tercatat`
              : 'Ketuk salah satu bagian untuk mulai mencatat'}
          </p>
        </div>

        {moodMeta && (
          <button
            type="button"
            onClick={() => setPart('mood')}
            className="bk-press inline-flex shrink-0 items-center gap-1.5 rounded-full border-none px-3 py-1.5 text-caption1 font-bold"
            style={{
              backgroundColor: `${moodMeta.colors[0]}26`,
              color: C.ink,
            }}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{backgroundColor: moodMeta.colors[0]}}
            />
            {moodMeta.label}
          </button>
        )}
      </div>

      {/* Interactive Category Summary Bar when entries exist */}
      {summaryPills.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {summaryPills.map((item) => {
            const activeTab = part === item.tab;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setPart(item.tab)}
                className="bk-press inline-flex items-center gap-1 rounded-full px-3 py-1 text-caption2 font-semibold transition-colors"
                style={{
                  backgroundColor: activeTab ? C.muted : C.paper,
                  color: activeTab ? C.ink : C.soft,
                  border: `1px solid ${activeTab ? C.stroke : C.line}`,
                }}
              >
                {item.text}
              </button>
            );
          })}
        </div>
      )}

      {/* Enhanced Category Tab Strip */}
      <div
        role="tablist"
        aria-label="Jenis catatan"
        className="bk-scroll-x-clean mt-3 flex items-stretch gap-1 overflow-x-auto rounded-2xl p-1"
        style={{backgroundColor: C.muted}}
      >
        {tabItems.map(({id, label, filled}) => {
          const on = id === part;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setPart(id)}
              className="bk-press flex min-h-[38px] flex-1 shrink-0 items-center justify-center gap-1.5 rounded-xl border-none px-3 text-caption1 whitespace-nowrap transition-all sm:text-footnote"
              style={{
                backgroundColor: on ? C.card : 'transparent',
                color: on ? C.ink : C.soft,
                fontWeight: on ? 700 : 600,
                boxShadow: on ? '0 2px 6px var(--c-drop-shadow)' : 'none',
              }}
            >
              <span>{label}</span>
              {filled && (
                <span
                  aria-label="sudah diisi"
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{backgroundColor: C.berry}}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div role="tabpanel" className="pt-3">
        {part === 'mood' && (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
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
                    className="bk-press relative flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl px-1.5 py-2 transition-all"
                    style={{
                      background: active ? `${m.colors[0]}26` : C.paper,
                      border: active ? `1.5px solid ${C.berry}` : `1px solid ${C.line}`,
                    }}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full"
                        style={{backgroundColor: C.berry, color: C.onBerry}}
                      >
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                    <Pop on={active}>
                      <span style={{transform: 'scale(0.84)', display: 'flex'}}>
                        <Face mood={m} on={active} />
                      </span>
                    </Pop>
                    <BText
                      variant="caption1"
                      weight={active ? 700 : 600}
                      color={active ? C.ink : C.soft}
                      className="text-caption2 lg:text-caption1"
                    >
                      {m.label}
                    </BText>
                  </button>
                );
              })}
            </div>

            {stickers.length > 0 && (
              <div
                className="rounded-2xl p-3"
                style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
              >
                <div className="mb-2 flex items-center justify-between">
                  <BText variant="caption1" weight={700} color={C.ink}>
                    Stiker hari ini
                  </BText>
                  {log.sticker && (
                    <span className="text-caption2 font-semibold" style={{color: C.soft}}>
                      Terpasang
                    </span>
                  )}
                </div>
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
          </div>
        )}

        {part === 'body' && (
          <div className="space-y-3">
            {/* Sleep & BBT quick cards */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Sleep Hours */}
              <div
                className="rounded-2xl p-3"
                style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Moon size={15} style={{color: C.soft}} />
                    <span className="text-footnote font-bold" style={{color: C.ink}}>
                      Durasi tidur
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Kurangi durasi tidur"
                      disabled={(log.sleepHours ?? 0) <= SLEEP_MIN}
                      onClick={() => {
                        flushNote();
                        const curr = log.sleepHours ?? 7;
                        const next = normalizeSleepHours(curr - 0.5);
                        const draft = {...latestLog};
                        if (next === null || next === 0) delete draft.sleepHours;
                        else draft.sleepHours = next;
                        onLog(date, draft);
                      }}
                      className="bk-press bk-btn-tonal flex h-7 w-7 items-center justify-center rounded-full border-none"
                    >
                      <Minus size={14} />
                    </button>
                    <span
                      className="min-w-[54px] text-center text-footnote font-extrabold tabular-nums"
                      style={{color: C.ink}}
                    >
                      {log.sleepHours !== undefined ? `${log.sleepHours} jam` : '—'}
                    </span>
                    <button
                      type="button"
                      aria-label="Tambah durasi tidur"
                      disabled={(log.sleepHours ?? 0) >= SLEEP_MAX}
                      onClick={() => {
                        flushNote();
                        const curr = log.sleepHours ?? 6.5;
                        const next = normalizeSleepHours(curr + 0.5);
                        onLog(date, {...latestLog, sleepHours: next ?? 7});
                      }}
                      className="bk-press bk-btn-tonal flex h-7 w-7 items-center justify-center rounded-full border-none"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {SLEEP_PRESETS.map((hrs) => {
                    const on = log.sleepHours === hrs;
                    return (
                      <button
                        key={hrs}
                        type="button"
                        aria-pressed={on}
                        onClick={() => {
                          flushNote();
                          const draft = {...latestLog};
                          if (on) delete draft.sleepHours;
                          else draft.sleepHours = hrs;
                          onLog(date, draft);
                        }}
                        className="bk-press rounded-full px-3 py-1 text-caption1 font-bold transition-colors"
                        style={{
                          backgroundColor: on ? C.berry : C.card,
                          color: on ? C.onBerry : C.soft,
                          border: `1px solid ${on ? C.berry : C.line}`,
                        }}
                      >
                        {hrs}j
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Suhu Basal Tubuh (BBT) */}
              <div
                className="flex flex-col justify-between rounded-2xl p-3"
                style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Thermometer size={15} style={{color: C.soft}} />
                    <span className="text-footnote font-bold" style={{color: C.ink}}>
                      Suhu basal (BBT)
                    </span>
                  </div>
                  {bbtVal !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        flushNote();
                        const draft = {...latestLog};
                        delete draft.bbtTemp;
                        onLog(date, draft);
                      }}
                      className="border-none bg-transparent p-0 text-caption2 font-semibold"
                      style={{color: C.soft}}
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label="Kurangi suhu basal"
                    disabled={bbtVal !== null && bbtVal <= BBT_MIN}
                    onClick={() => {
                      flushNote();
                      const base = bbtVal ?? 36.6;
                      const next = normalizeBbtTemp(base - 0.1);
                      const draft = {...latestLog};
                      if (next === null) delete draft.bbtTemp;
                      else draft.bbtTemp = next;
                      onLog(date, draft);
                    }}
                    className="bk-press bk-btn-tonal flex h-8 w-8 items-center justify-center rounded-full border-none"
                  >
                    <Minus size={15} />
                  </button>
                  <span
                    className="text-center text-subheadline font-extrabold tabular-nums"
                    style={{color: C.ink}}
                  >
                    {bbtVal !== null ? `${bbtVal.toFixed(1)} °C` : '— °C'}
                  </span>
                  <button
                    type="button"
                    aria-label="Tambah suhu basal"
                    disabled={bbtVal !== null && bbtVal >= BBT_MAX}
                    onClick={() => {
                      flushNote();
                      const base = bbtVal ?? 36.4;
                      const next = normalizeBbtTemp(base + 0.1);
                      onLog(date, {...latestLog, bbtTemp: next ?? 36.5});
                    }}
                    className="bk-press bk-btn-tonal flex h-8 w-8 items-center justify-center rounded-full border-none"
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            </div>

            {/* Energy 1-5 segmented scale */}
            <div className="pt-1">
              <div className="mb-2 flex items-center gap-1.5">
                <Zap size={15} style={{color: C.soft}} />
                <span className="text-footnote font-bold" style={{color: C.ink}}>
                  Energi hari ini
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {ENERGY_OPTIONS.map((opt) => {
                  const on = log.energy === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        flushNote();
                        const draft = {...latestLog};
                        if (on) delete draft.energy;
                        else draft.energy = opt.value;
                        onLog(date, draft);
                      }}
                      className="bk-press flex flex-col items-center justify-center rounded-xl py-2 text-center transition-colors"
                      style={{
                        backgroundColor: on ? C.lilac : C.paper,
                        border: `1px solid ${on ? C.berry : C.line}`,
                        color: on ? C.ink : C.soft,
                      }}
                    >
                      <span className="text-footnote font-extrabold tabular-nums">{opt.value}</span>
                      <span className="text-caption2 font-semibold leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pain level */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <div className="mb-2 flex items-center gap-1.5">
                <Activity size={15} style={{color: C.soft}} />
                <span className="text-footnote font-bold" style={{color: C.ink}}>
                  Tingkat nyeri / kram (0–5)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                {PAIN_OPTIONS.map((opt) => {
                  const on = log.painLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        flushNote();
                        const draft = {...latestLog};
                        if (on) delete draft.painLevel;
                        else draft.painLevel = opt.value;
                        onLog(date, draft);
                      }}
                      className="bk-press flex flex-col items-center justify-center rounded-xl px-1.5 py-2 text-center transition-colors"
                      style={{
                        backgroundColor: on ? (opt.value >= 3 ? C.blush : C.lilac) : C.paper,
                        border: `1px solid ${on ? C.berry : C.line}`,
                        color: on ? C.ink : C.soft,
                      }}
                    >
                      <span className="text-footnote font-extrabold tabular-nums">{opt.value}</span>
                      <span className="text-caption2 font-semibold leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cairan Serviks */}
            <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 12}}>
              <div className="mb-2 flex items-center gap-1.5">
                <Droplets size={15} style={{color: C.soft}} />
                <span className="text-footnote font-bold" style={{color: C.ink}}>
                  Cairan serviks
                </span>
              </div>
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
              <div className="mb-2 flex items-center gap-1.5">
                <Pill size={15} style={{color: C.soft}} />
                <span className="text-footnote font-bold" style={{color: C.ink}}>
                  Obat &amp; suplemen
                </span>
              </div>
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
              <div className="mb-2 flex items-center gap-1.5">
                <Dumbbell size={15} style={{color: C.soft}} />
                <span className="text-footnote font-bold" style={{color: C.ink}}>
                  Olahraga
                </span>
              </div>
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
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FLOW_LEVELS.map(({id, desc, drops}) => {
              const on = log.flow === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    flushNote();
                    onLog(date, {...latestLog, flow: on ? null : id});
                  }}
                  className="bk-press flex flex-col items-start gap-2 rounded-2xl p-3 text-left transition-all"
                  style={{
                    backgroundColor: on ? 'var(--c-hero-haid)' : C.paper,
                    border: on ? `1.5px solid ${C.berry}` : `1px solid ${C.line}`,
                  }}
                >
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {Array.from({length: 4}, (_, i) => (
                      <Droplet
                        key={i}
                        size={14}
                        strokeWidth={2}
                        style={{
                          color: i < drops ? '#E04F82' : C.stroke,
                          fill: i < drops ? '#E04F82' : 'transparent',
                          opacity: i < drops ? 1 : 0.45,
                        }}
                      />
                    ))}
                  </div>
                  <div>
                    <div className="text-footnote font-bold" style={{color: C.ink}}>
                      {id}
                    </div>
                    <div className="text-caption2" style={{color: C.soft}}>
                      {desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {part === 'symptom' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-caption1 font-medium" style={{color: C.soft}}>
                {sym.length > 0 ? `${sym.length} keluhan dipilih` : 'Pilih gejala yang kamu rasakan'}
              </span>
              {sym.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    flushNote();
                    onLog(date, {...latestLog, symptoms: []});
                  }}
                  className="border-none bg-transparent p-0 text-caption1 font-semibold"
                  style={{color: C.soft}}
                >
                  Bersihkan
                </button>
              )}
            </div>
            <div style={rowStyle}>
              {SYMPTOMS.map((s) => {
                const on = sym.includes(s);
                return (
                  <Chip
                    key={s}
                    label={s}
                    on={on}
                    fill={C.blush}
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
          </div>
        )}

        {part === 'note' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {JOURNAL_PROMPTS.map((prompt) => {
                const included = noteDraft.toLowerCase().includes(prompt.toLowerCase());
                return (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      if (included) return;
                      const nextVal = noteDraft.trim()
                        ? `${noteDraft.trim()}. ${prompt}`
                        : prompt;
                      handleNoteChange(nextVal);
                    }}
                    className="bk-press rounded-full px-3 py-1 text-caption2 font-semibold transition-colors"
                    style={{
                      backgroundColor: included ? C.muted : C.paper,
                      color: included ? C.ink : C.soft,
                      border: `1px solid ${included ? C.stroke : C.line}`,
                    }}
                  >
                    + {prompt}
                  </button>
                );
              })}
            </div>

            <div
              className="overflow-hidden rounded-2xl"
              style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
            >
              <textarea
                value={noteDraft}
                onChange={(e) => handleNoteChange(e.target.value)}
                onBlur={flushNote}
                aria-label="Catatan harian"
                maxLength={500}
                rows={4}
                placeholder="Tulis catatan kecil untuk hari ini..."
                className="w-full resize-y border-none bg-transparent px-3 pt-3 pb-2 text-subheadline leading-relaxed focus:outline-none"
                style={{color: C.ink, minHeight: 104}}
              />
              <div
                className="flex items-center justify-between gap-2 px-3 py-2 text-caption2 font-medium"
                style={{borderTop: `1px solid ${C.line}`, color: C.soft}}
              >
                <span>
                  {noteSaving
                    ? 'Menyimpan…'
                    : noteDraft.trim()
                      ? 'Tersimpan otomatis'
                      : 'Tersimpan di perangkat'}
                </span>
                <div className="flex items-center gap-3">
                  {noteDraft.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        setNoteDraft('');
                        pendingNoteRef.current = {date, log, value: ''};
                        flushNote();
                      }}
                      className="border-none bg-transparent p-0 text-caption2 font-semibold"
                      style={{color: C.soft}}
                    >
                      Hapus
                    </button>
                  )}
                  <span className="tabular-nums">{noteDraft.length}/500</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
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
  const [heroSheetOpen, setHeroSheetOpen] = useState(false);
  const todayLog = data.logs[today] || {};
  const sticker = todayLog.sticker;
  const phaseMood = getPhaseMood(s.phase);
  const heroAccent = phaseMood.accent;
  const heroWash = phaseMood.wash;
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
            className="font-display text-title2 font-bold leading-tight tracking-[-0.025em] lg:text-title1"
            style={{color: C.ink}}
          >
            {greeting}
          </h1>
          <p className="mt-0.5 text-footnote lg:text-subheadline" style={{color: C.soft}}>
            {tipText}
          </p>
        </div>

        <BText variant="caption1" weight={600} color={C.soft} tabular className="shrink-0 text-caption1 lg:text-footnote">
          {Number(today.slice(8))} {BULAN[Number(today.slice(5, 7)) - 1]} {today.slice(0, 4)}
        </BText>
      </div>

      {/* 2-page notebook spread on tablet & desktop, single cozy column on mobile */}
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-5">
        <div className="flex flex-col gap-3 md:col-span-5 lg:gap-3">
          <div style={{position: 'relative'}}>
            <div
              aria-hidden="true"
              className={`mu-hero-glow ${phaseMood.glowClass}`}
            />
            <div
              style={{
                borderRadius: 24,
                position: 'relative',
                zIndex: 1,
                overflow: 'hidden',
                border: `1px solid color-mix(in srgb, ${heroAccent} 22%, var(--c-line))`,
                background: `linear-gradient(180deg, ${heroWash} 0%, var(--c-card) 76%)`,
                boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.42), 0 18px 40px -24px color-mix(in srgb, ${heroAccent} 34%, transparent), 0 4px 16px -8px var(--c-drop-shadow)`,
              }}
            >
              <div
                aria-hidden="true"
                className="mu-hero-shimmer"
                style={{'--mu-shimmer-accent': heroAccent} as React.CSSProperties}
              />
              <div
                style={{
                  position: 'relative',
                  zIndex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '24px 20px 20px',
                }}
              >
                {/* Top phase kicker */}
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: sticker ? 'space-between' : 'center',
                    marginBottom: 12,
                    minHeight: sticker ? 40 : 26,
                  }}
                >
                  {!s.empty ? (
                    <AnimatedShinyText
                      baseColor={C.soft}
                      glintColor={heroAccent}
                      style={{fontSize: 12.5, fontWeight: 700, letterSpacing: '0.015em', fontVariantNumeric: 'tabular-nums'}}
                    >
                      {`${PHASE_LABEL[s.phase] || 'Siklus'} · Hari ke-${s.cycleDay}/${s.cycle}`}
                    </AnimatedShinyText>
                  ) : (
                    <span className="text-caption1 font-semibold tracking-[0.02em]" style={{color: C.soft}}>
                      Pelacak siklus pribadi
                    </span>
                  )}

                  {!!sticker && (
                    <Pop key={sticker} on>
                      <LiveSticker id={sticker} size={40} />
                    </Pop>
                  )}
                </div>

                {s.empty ? (
                  <div className="my-1 flex flex-col items-center">
                    <Mascot phase={s.phase} size={154} />
                    <div
                      aria-hidden="true"
                      className="-mt-2 h-2.5 w-24 rounded-full blur-[5px]"
                      style={{backgroundColor: 'var(--c-drop-shadow)'}}
                    />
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
                    className="mt-3 flex items-center justify-center gap-3 text-caption2 font-medium"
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
                  className="font-display mt-3 text-center text-title1 font-extrabold leading-[1.12] tracking-[-0.025em] sm:text-large-title"
                  style={{color: C.ink}}
                >
                  {title}
                </h2>
                <p
                  className="mt-1.5 mb-0 text-center text-footnote leading-relaxed"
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
                      marginTop: 16,
                      paddingTop: 12,
                      borderTop: `1px solid ${C.line}`,
                    }}
                  >
                    <div style={statTile}>
                      <BText variant="caption1" weight={500} color={C.soft} style={{display: 'block', marginBottom: 2}}>
                        {ttc && daysToOv !== null && daysToOv >= 0 ? 'Ovulasi lagi' : s.daysLeft < 0 ? 'Telat' : 'Haid lagi'}
                      </BText>
                      <BText variant="callout" weight={700} color={C.ink} tabular style={{display: 'block'}}>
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
                      <BText variant="caption1" weight={500} color={C.soft} style={{display: 'block', marginBottom: 2}}>
                        {ttc ? 'Masa subur' : 'Perkiraan'}
                      </BText>
                      <BText variant="callout" weight={700} color={C.ink} tabular style={{display: 'block'}}>
                        {ttc && s.fertile
                          ? `${fmt(s.fertile[0])}–${fmt(s.fertile[1]).split(' ')[0]}`
                          : fmt(s.next)}
                      </BText>
                    </div>
                    <div style={{...statTile, borderLeft: `1px solid ${C.line}`}}>
                      <BText variant="caption1" weight={500} color={C.soft} style={{display: 'block', marginBottom: 2}}>
                        Ovulasi
                      </BText>
                      <BText variant="callout" weight={700} color={C.ink} tabular style={{display: 'block'}}>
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
              <BText variant="footnote" weight={600} color={C.amberInk}>
                Pengingat:{' '}
                {s.daysLeft === 0
                  ? 'haid diperkirakan hari ini.'
                  : `haid diperkirakan ${s.daysLeft} hari lagi.`}{' '}
                Siapkan pembalut.
              </BText>
            </Sketch>
          )}

          {s.empty ? (
            <>
              <ShimmerButton
                minHeight={48}
                onClick={() => setHeroSheetOpen(true)}
                style={{width: '100%'}}
              >
                <span>Mulai catat haid</span>
              </ShimmerButton>

              <Sheet
                open={heroSheetOpen}
                onClose={() => setHeroSheetOpen(false)}
                title="Mulai catat haid"
                description="Pilih cara mulai mencatat siklusmu."
              >
                <RowGroup title="Pilih cara mulai">
                  <Row
                    Icon={Droplet}
                    label="Haid mulai hari ini"
                    value="Tandai hari ini"
                    onPress={() => {
                      setHeroSheetOpen(false);
                      onStart(today);
                    }}
                  />
                  <Row
                    Icon={CalendarDays}
                    label="Haid terakhir sudah lewat"
                    value="Pilih tanggalnya"
                    onPress={() => {
                      setHeroSheetOpen(false);
                      onPickDate();
                    }}
                  />
                  {onLoadExample && !data.example && (
                    <Row
                      Icon={Sparkles}
                      label="Coba dengan data contoh"
                      value="Simulasi"
                      onPress={() => {
                        setHeroSheetOpen(false);
                        onLoadExample();
                      }}
                    />
                  )}
                </RowGroup>
              </Sheet>
            </>
          ) : s.ongoing ? (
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

          {/* Grounded real-data snapshot card balancing the left desktop column */}
          {!s.empty && (
            <div
              className="hidden rounded-[24px] p-4 md:block"
              style={{
                backgroundColor: C.card,
                border: `1px solid ${C.line}`,
                boxShadow: '0 8px 24px -20px var(--c-drop-shadow)',
              }}
            >
              <div className="flex items-baseline justify-between gap-2 pb-3" style={{borderBottom: `1px solid ${C.line}`}}>
                <span className="text-footnote font-bold" style={{color: C.ink}}>
                  Ringkasan hari ini
                </span>
                <span className="text-caption1 font-medium tabular-nums" style={{color: C.soft}}>
                  {fmt(today)}
                </span>
              </div>
              {hasTodaySnapshot ? (
                <>
                  <div className="mt-3 grid grid-cols-2">
                    <div className="pb-3 pr-3">
                      <div className="text-caption2" style={{color: C.soft}}>Mood</div>
                      <div className="mt-0.5 text-footnote font-bold" style={{color: C.ink}}>
                        {todayMoodLabel || '—'}
                      </div>
                    </div>
                    <div className="pb-3 pl-3" style={{borderLeft: `1px solid ${C.line}`}}>
                      <div className="text-caption2" style={{color: C.soft}}>Tidur</div>
                      <div className="mt-0.5 text-footnote font-bold tabular-nums" style={{color: C.ink}}>
                        {todayLog.sleepHours > 0 ? `${todayLog.sleepHours} jam` : '—'}
                      </div>
                    </div>
                    <div className="pt-3 pr-3" style={{borderTop: `1px solid ${C.line}`}}>
                      <div className="text-caption2" style={{color: C.soft}}>Energi</div>
                      <div className="mt-0.5 text-footnote font-bold tabular-nums" style={{color: C.ink}}>
                        {todayLog.energy >= 1 ? `${todayLog.energy}/5` : '—'}
                      </div>
                    </div>
                    <div className="pt-3 pl-3" style={{borderTop: `1px solid ${C.line}`, borderLeft: `1px solid ${C.line}`}}>
                      <div className="text-caption2" style={{color: C.soft}}>Air minum</div>
                      <div className="mt-0.5 text-footnote font-bold tabular-nums" style={{color: C.ink}}>
                        {todayWaterMl > 0 ? `${formatWaterMl(todayWaterMl)} ml` : '—'}
                      </div>
                    </div>
                  </div>
                  {(todaySymptoms.length > 0 || todayLog.painLevel !== undefined) && (
                    <p
                      className="mt-3 border-t pt-3 text-caption1"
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
                <p className="mt-3 text-caption1 leading-relaxed" style={{color: C.soft}}>
                  Belum ada catatan hari ini. Isi mood, durasi tidur, atau target air minum di panel sebelah.
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 md:col-span-7 lg:gap-4">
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
      <div className="flex flex-col gap-3 md:col-span-6 lg:gap-4">
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 2px'}}>
          <IconButton name="back" label="Bulan sebelumnya" onPress={() => move(-1)} />
          <BText title variant="title3" weight={700}>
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
            borderRadius: 16,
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
                  borderRadius: 12,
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
                <BText variant="footnote" weight={active ? 700 : 600} color={active ? C.ink : C.soft}>
                  {opt.label}
                </BText>
              </button>
            );
          })}
        </div>

        {filterMode === 'fertile' && (
          <div
            style={{
              padding: '12px 12px',
              borderRadius: 16,
              backgroundColor: C.muted,
              border: `1px solid ${C.line}`,
            }}
          >
            <BText variant="footnote" weight={700} color={C.ink} style={{display: 'block'}}>
              {fertileInfo.summaryLabel}
            </BText>
          </div>
        )}

        <Sketch pad={20}>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: 8}}>
            {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
              <BText key={d} variant="caption1" weight={600} color={C.soft} style={{textAlign: 'center'}}>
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
                      variant="subheadline"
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
                          borderRadius: 4,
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
            <div key={t} style={{display: 'flex', alignItems: 'center', gap: 8}}>
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 8,
                  backgroundColor: c,
                  border: `1.5px ${dashed ? 'dashed' : 'solid'} ${dashed ? C.berry : C.stroke}`,
                  display: 'inline-block',
                }}
              />
              <BText variant="footnote" weight={500} color={C.soft}>
                {t}
              </BText>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 md:col-span-6 lg:gap-5">
        {future ? (
          <Sketch pad={28} style={{textAlign: 'center'}}>
            <BText title variant="title3" weight={700} style={{display: 'block'}}>
              {fmt(picked)} belum tiba
            </BText>
            <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 8}}>
              Tanggal ini belum bisa dicatat. Pilih hari ini atau sebelumnya.
            </BText>
          </Sketch>
        ) : (
          <>
            <Sketch pad={18}>
              <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12}}>
                <BText title variant="title3" weight={700} tabular>
                  {fmt(picked)} {picked.slice(0, 4)}
                </BText>
                <div style={rowStyle}>
                  {starts ? (
                    <Button
                      label={`Hapus haid ${fmt(picked)}`}
                      color={C.danger}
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
          <BText title variant="title1" weight={700} tabular style={{display: 'block'}}>
            <NumberTicker value={s.cycle} />
          </BText>
          <BText variant="footnote" weight={500} color={C.soft} style={{display: 'block', marginTop: 2}}>
            hari per siklus
          </BText>
        </Sketch>
        <Sketch fill={C.card} pad={20}>
          <BText title variant="title1" weight={700} tabular style={{display: 'block'}}>
            <NumberTicker value={s.period} />
          </BText>
          <BText variant="footnote" weight={500} color={C.soft} style={{display: 'block', marginTop: 2}}>
            hari lama haid
          </BText>
        </Sketch>
      </div>

      <BText variant="footnote" color={C.soft}>
        {data.settings.manual
          ? 'Memakai angka yang kamu atur.'
          : s.samples
            ? `Rata-rata dari ${s.samples} siklus terakhir.`
            : 'Belum cukup data, memakai angka di tab Atur.'}
      </BText>

      {top.length > 0 && (
        <Sketch pad={20}>
          <BText title variant="body" weight={700} style={{display: 'block', marginBottom: 6}}>
            Keluhan tersering
          </BText>
          {top.map(([name, n]) => (
            <div key={name} style={{marginTop: 12}}>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 6}}>
                <BText variant="footnote" weight={600}>
                  {name}
                </BText>
                <BText variant="footnote" color={C.soft} tabular>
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
          <BText title variant="body" weight={700} style={{display: 'block'}}>
            Belum ada catatan haid
          </BText>
          <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 6}}>
            Tandai hari pertama haid di Beranda atau Kalender agar riwayat muncul di sini.
          </BText>
        </Sketch>
      ) : (
        <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          {items.map((p: any, i: number) => {
            const newer: any = items[i - 1];
            const gap = newer ? toDay(newer.start) - toDay(p.start) : null;
            return (
              <div key={p.start} className="bk-cv-auto">
                <Sketch pad={16} lift={1}>
                  <BText variant="callout" weight={700} tabular style={{display: 'block'}}>
                    {fmt(p.start)} {p.start.slice(0, 4)} – {p.end ? fmt(p.end) : 'berlangsung'}
                  </BText>
                  <BText variant="footnote" color={C.soft} tabular style={{display: 'block', marginTop: 2}}>
                    {gap !== null ? `Siklus ${gap} hari` : 'Siklus saat ini'}
                  </BText>
                </Sketch>
              </div>
            );
          })}
        </div>
      )}

      <BText variant="caption1" color={C.soft}>
        Prediksi hanya perkiraan. Jangan dipakai sebagai kontrasepsi atau diagnosis.
      </BText>
    </div>
  );
});
