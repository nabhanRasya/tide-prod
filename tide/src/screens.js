import React, { useEffect, useMemo, useRef, useState } from 'react';
import { font } from './font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Animated, Modal, Pressable, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { unlocked } from './achievements';
import { BULAN, dayKindWithStats, fertileWindowForMonth, fmt, fromDay, hasLog, stats, summary, toDay } from './cycle';
import { AppIcon } from './icons';
import {
  BBT_MAX,
  BBT_MIN,
  buildRecentHydrationDays,
  CERVICAL_MUCUS_OPTIONS,
  clampWaterMl,
  computeHydrationProgress,
  ENERGY_OPTIONS,
  EXERCISE_OPTIONS,
  formatHourMinute,
  formatWaterMl,
  getHydrationGoal,
  getHydrationReminderStatus,
  hasWellnessLog,
  isTtcGoal,
  MED_PRESETS,
  normalizeBbtTemp,
  normalizeExercise,
  normalizeMeds,
  normalizeSleepHours,
  normalizeWaterSettings,
  PAIN_OPTIONS,
  SLEEP_MAX,
  SLEEP_MIN,
  SLEEP_PRESETS,
  WATER_GLASS_ML,
  WATER_INTERVAL_OPTIONS,
} from './hydration';
import { CycleRing, Face, Mascot, MOODS } from './doodles';
import { FadeIn, GrowBar, Pop, usePress } from './motion';
import { LiveSticker, Sticker, STICKER_IDS, StickerPicker } from './stickers';
import { BText, Button, C, Chip, GAP, Heading, IconButton, Sketch, Tabs } from './theme';

const SYMPTOMS = ['Kram', 'Sakit kepala', 'Kembung', 'Jerawat', 'Lelah', 'Nyeri payudara'];

const COPY = {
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

const PHASE_LABEL = {
  haid: 'Fase haid',
  folikular: 'Fase folikular',
  subur: 'Masa subur',
  luteal: 'Fase luteal',
  telat: 'Terlambat',
  empty: 'Pelacak siklus pribadi',
};

const phaseHeroBg = (phase) =>
  ({
    haid: C.heroHaid,
    folikular: C.heroFolikular,
    subur: C.heroSubur,
    luteal: C.heroLuteal,
    telat: C.heroTelat,
    empty: C.heroEmpty,
  })[phase] || C.heroEmpty;

const FLOW_LEVELS = [
  { id: 'Flek', desc: 'Bercak ringan', drops: 1 },
  { id: 'Sedikit', desc: 'Aliran pelan', drops: 2 },
  { id: 'Sedang', desc: 'Normal harian', drops: 3 },
  { id: 'Banyak', desc: 'Perlu ganti rutin', drops: 4 },
];

const JOURNAL_PROMPTS = [
  'Tidur nyenyak',
  'Kram ringan',
  'Mood stabil',
  'Minum cukup',
  'Butuh istirahat',
];

const DropSvg = ({ filled }) => (
  <Svg width={13} height={15} viewBox="0 0 24 24">
    <Path
      d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"
      fill={filled ? '#E04F82' : 'none'}
      stroke={filled ? '#E04F82' : C.stroke}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity={filled ? 1 : 0.45}
    />
  </Svg>
);

const SheetOptionRow = ({ icon, label, value, onPress, last = false }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 12,
      paddingVertical: 12,
      borderBottomWidth: last ? 0 : 1,
      borderBottomColor: C.line,
    }}
  >
    <View
      style={{
        width: 34,
        height: 34,
        borderRadius: 12,
        backgroundColor: C.muted,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppIcon name={icon} size={16} color={C.ink} />
    </View>
    <BText variant="subheadline" weight={600} color={C.ink} style={{ flex: 1 }}>
      {label}
    </BText>
    {!!value && (
      <BText variant="caption1" weight={500} color={C.soft}>
        {value}
      </BText>
    )}
    <AppIcon name="chevron-right" size={16} color={C.soft} />
  </Pressable>
);

const DayLog = React.memo(function DayLog({ date, log = {}, data, gotIds, onLog, onPickSticker }) {
  const sym = log.symptoms || [];
  const got = useMemo(() => gotIds ?? unlocked(data), [gotIds, data]);
  const stickers = useMemo(
    () => STICKER_IDS.filter((id) => got.includes(id) || id === log.sticker),
    [got, log.sticker],
  );
  const [part, setPart] = useState('mood');
  const [noteDraft, setNoteDraft] = useState(log.note || '');
  const noteTimer = useRef(null);
  const pendingNoteRef = useRef(null);
  const onLogRef = useRef(onLog);
  onLogRef.current = onLog;

  useEffect(() => {
    setNoteDraft(log.note || '');
  }, [date, log.note]);

  const flushNote = () => {
    if (noteTimer.current) {
      clearTimeout(noteTimer.current);
      noteTimer.current = null;
    }
    const pending = pendingNoteRef.current;
    if (pending) {
      pendingNoteRef.current = null;
      onLogRef.current(pending.date, { ...pending.log, note: pending.value });
    }
  };

  useEffect(() => () => flushNote(), [date]);

  const latestLog = useMemo(() => ({ ...log, note: noteDraft }), [log, noteDraft]);

  const moodMeta = useMemo(() => MOODS.find((m) => m.id === log.mood) || null, [log.mood]);
  const filledTabs = useMemo(() => {
    let count = 0;
    if (log.mood || log.sticker) count += 1;
    if (hasWellnessLog(log)) count += 1;
    if (log.flow) count += 1;
    if (sym.length > 0) count += 1;
    if (noteDraft.trim()) count += 1;
    return count;
  }, [log, sym.length, noteDraft]);

  const bbtVal =
    typeof log.bbtTemp === 'number' && Number.isFinite(log.bbtTemp) ? log.bbtTemp : null;

  const summaryPills = useMemo(() => {
    const items = [];
    if (moodMeta) items.push({ key: 'mood', tab: 'mood', text: `Mood: ${moodMeta.label}` });
    if (log.sleepHours > 0) items.push({ key: 'sleep', tab: 'body', text: `Tidur ${log.sleepHours}j` });
    if (log.energy >= 1) items.push({ key: 'energy', tab: 'body', text: `Energi ${log.energy}/5` });
    if (bbtVal !== null) items.push({ key: 'bbt', tab: 'body', text: `${bbtVal.toFixed(1)} °C` });
    if (log.flow) items.push({ key: 'flow', tab: 'flow', text: `Darah: ${log.flow}` });
    if (sym.length > 0) {
      items.push({ key: 'sym', tab: 'symptom', text: sym.length === 1 ? sym[0] : `${sym.length} keluhan` });
    }
    if (noteDraft.trim()) items.push({ key: 'note', tab: 'note', text: 'Jurnal tertulis' });
    return items;
  }, [moodMeta, log.sleepHours, log.energy, bbtVal, log.flow, sym, noteDraft]);

  return (
    <View
      style={{
        borderRadius: 24,
        backgroundColor: C.card,
        borderWidth: 1,
        borderColor: C.line,
        padding: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <Heading>Catatan {fmt(date)}</Heading>
          <BText variant="caption1" weight={500} color={C.soft} style={{ marginTop: 2 }}>
            {filledTabs > 0
              ? `${filledTabs} dari 5 bagian sudah tercatat`
              : 'Ketuk salah satu bagian untuk mulai mencatat'}
          </BText>
        </View>
        {!!moodMeta && (
          <Pressable
            onPress={() => setPart('mood')}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: `${moodMeta.colors[0]}26`,
            }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: moodMeta.colors[0] }} />
            <BText variant="caption1" weight={700} color={C.ink}>
              {moodMeta.label}
            </BText>
          </Pressable>
        )}
      </View>

      {summaryPills.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
          {summaryPills.map((item) => {
            const activeTab = part === item.tab;
            return (
              <Pressable
                key={item.key}
                onPress={() => setPart(item.tab)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 999,
                  backgroundColor: activeTab ? C.lilac : C.paper,
                  borderWidth: 1,
                  borderColor: activeTab ? C.berry : C.line,
                }}
              >
                <BText variant="caption2" weight={600} color={activeTab ? C.berry : C.soft}>
                  {item.text}
                </BText>
              </Pressable>
            );
          })}
        </View>
      )}

      <Tabs
        value={part}
        onChange={setPart}
        items={[
          { id: 'mood', label: 'Mood', filled: !!(log.mood || log.sticker) },
          { id: 'body', label: 'Tubuh', filled: hasWellnessLog(log) },
          { id: 'flow', label: 'Darah', filled: !!log.flow },
          { id: 'symptom', label: 'Keluhan', filled: sym.length > 0 },
          { id: 'note', label: 'Jurnal', filled: !!noteDraft.trim() },
        ]}
      />

      <View style={{ minHeight: 96, paddingTop: part === 'mood' ? 0 : 12 }}>
        {part === 'mood' && (
          <>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 12 }}>
              {MOODS.map((m) => {
                const active = log.mood === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => {
                      flushNote();
                      onLog(date, { ...latestLog, mood: active ? null : m.id });
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: 68,
                      backgroundColor: active ? `${m.colors[0]}33` : 'transparent',
                      borderRadius: 20,
                      borderWidth: 2,
                      borderColor: active ? C.violet : 'transparent',
                      paddingVertical: 6,
                      gap: 4,
                    }}
                  >
                    <Pop on={active}>
                      <Face mood={m} on={active} />
                    </Pop>
                    <BText variant="footnote" color={active ? C.ink : C.soft}>
                      {m.label}
                    </BText>
                  </Pressable>
                );
              })}
            </View>
            {stickers.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <BText color={C.soft} style={{ marginBottom: 6 }}>Stiker hari ini</BText>
                <StickerPicker
                  ids={stickers}
                  value={log.sticker}
                  onPick={(sticker) => {
                    flushNote();
                    onLog(date, { ...latestLog, sticker });
                    onPickSticker?.(sticker || '');
                  }}
                />
              </View>
            )}
          </>
        )}

        {part === 'body' && (
          <View style={{ gap: 12 }}>
            <View
              style={{
                borderRadius: 16,
                backgroundColor: C.paper,
                borderWidth: 1,
                borderColor: C.line,
                padding: 12,
                gap: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="moon" size={15} color={C.soft} />
                  <BText variant="footnote" weight={700}>Durasi tidur</BText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Button
                    label="−"
                    size="sm"
                    disabled={(log.sleepHours ?? 0) <= SLEEP_MIN}
                    onPress={() => {
                      flushNote();
                      const next = normalizeSleepHours((log.sleepHours ?? 7) - 0.5);
                      const draft = { ...latestLog };
                      if (next === null || next === 0) delete draft.sleepHours;
                      else draft.sleepHours = next;
                      onLog(date, draft);
                    }}
                  />
                  <BText variant="footnote" weight={700} tabular style={{ minWidth: 52, textAlign: 'center' }}>
                    {log.sleepHours !== undefined ? `${log.sleepHours} jam` : '—'}
                  </BText>
                  <Button
                    label="+"
                    size="sm"
                    disabled={(log.sleepHours ?? 0) >= SLEEP_MAX}
                    onPress={() => {
                      flushNote();
                      const next = normalizeSleepHours((log.sleepHours ?? 6.5) + 0.5);
                      onLog(date, { ...latestLog, sleepHours: next ?? 7 });
                    }}
                  />
                </View>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {SLEEP_PRESETS.map((hrs) => {
                  const on = log.sleepHours === hrs;
                  return (
                    <Chip
                      key={hrs}
                      label={`${hrs}j`}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = { ...latestLog };
                        if (on) delete draft.sleepHours;
                        else draft.sleepHours = hrs;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </View>
            </View>

            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AppIcon name="zap" size={15} color={C.soft} />
                <BText variant="footnote" weight={700}>Energi hari ini (1–5)</BText>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {ENERGY_OPTIONS.map((opt) => {
                  const on = log.energy === opt.value;
                  return (
                    <Chip
                      key={opt.value}
                      label={`${opt.value} · ${opt.label}`}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = { ...latestLog };
                        if (on) delete draft.energy;
                        else draft.energy = opt.value;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </View>
            </View>

            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AppIcon name="activity" size={15} color={C.soft} />
                <BText variant="footnote" weight={700}>Tingkat nyeri / kram (0–5)</BText>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {PAIN_OPTIONS.map((opt) => {
                  const on = log.painLevel === opt.value;
                  return (
                    <Chip
                      key={opt.value}
                      label={`${opt.value} · ${opt.label}`}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = { ...latestLog };
                        if (on) delete draft.painLevel;
                        else draft.painLevel = opt.value;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </View>
            </View>

            <View style={{ borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, padding: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AppIcon name="thermometer" size={15} color={C.soft} />
                  <BText variant="footnote" weight={700}>Suhu basal (BBT)</BText>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Button
                    label="−"
                    size="sm"
                    disabled={bbtVal !== null && bbtVal <= BBT_MIN}
                    onPress={() => {
                      flushNote();
                      const next = normalizeBbtTemp((bbtVal ?? 36.6) - 0.1);
                      const draft = { ...latestLog };
                      if (next === null) delete draft.bbtTemp;
                      else draft.bbtTemp = next;
                      onLog(date, draft);
                    }}
                  />
                  <BText variant="footnote" weight={700} tabular style={{ minWidth: 60, textAlign: 'center' }}>
                    {bbtVal !== null ? `${bbtVal.toFixed(1)} °C` : '—'}
                  </BText>
                  <Button
                    label="+"
                    size="sm"
                    disabled={bbtVal !== null && bbtVal >= BBT_MAX}
                    onPress={() => {
                      flushNote();
                      const next = normalizeBbtTemp((bbtVal ?? 36.4) + 0.1);
                      onLog(date, { ...latestLog, bbtTemp: next ?? 36.5 });
                    }}
                  />
                  {bbtVal !== null && (
                    <Chip
                      label="Hapus"
                      on={false}
                      onPress={() => {
                        flushNote();
                        const draft = { ...latestLog };
                        delete draft.bbtTemp;
                        onLog(date, draft);
                      }}
                    />
                  )}
                </View>
              </View>
            </View>

            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AppIcon name="droplet" size={15} color={C.soft} />
                <BText variant="footnote" weight={700}>Cairan serviks</BText>
              </View>
              <View style={ { flexDirection: 'row', flexWrap: 'wrap', gap: 6 } }>
                {CERVICAL_MUCUS_OPTIONS.map((opt) => {
                  const on = log.cervicalMucus === opt;
                  return (
                    <Chip
                      key={opt}
                      label={opt}
                      on={on}
                      onPress={() => {
                        flushNote();
                        const draft = { ...latestLog };
                        if (on) delete draft.cervicalMucus;
                        else draft.cervicalMucus = opt;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </View>
            </View>

            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AppIcon name="shield" size={15} color={C.soft} />
                <BText variant="footnote" weight={700}>Obat & suplemen</BText>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {MED_PRESETS.map((med) => {
                  const currentMeds = Array.isArray(log.meds) ? log.meds : [];
                  const on = currentMeds.includes(med);
                  return (
                    <Chip
                      key={med}
                      label={med}
                      on={on}
                      fill={C.lilac}
                      onPress={() => {
                        flushNote();
                        const nextMeds = normalizeMeds(
                          on ? currentMeds.filter((x) => x !== med) : [...currentMeds, med],
                        );
                        const draft = { ...latestLog };
                        if (nextMeds.length === 0) delete draft.meds;
                        else draft.meds = nextMeds;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </View>
            </View>

            <View style={{ borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <AppIcon name="heart" size={15} color={C.soft} />
                <BText variant="footnote" weight={700}>Olahraga</BText>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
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
                        const draft = { ...latestLog };
                        if (!nextEx) delete draft.exercise;
                        else draft.exercise = nextEx;
                        onLog(date, draft);
                      }}
                    />
                  );
                })}
              </View>
            </View>
          </View>
        )}

        {part === 'flow' && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FLOW_LEVELS.map(({ id, desc, drops }) => {
              const on = log.flow === id;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    flushNote();
                    onLog(date, { ...latestLog, flow: on ? null : id });
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={{
                    flexGrow: 1,
                    minWidth: '46%',
                    borderRadius: 16,
                    padding: 12,
                    backgroundColor: on ? C.heroHaid : C.paper,
                    borderWidth: on ? 1.5 : 1,
                    borderColor: on ? C.berry : C.line,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {[0, 1, 2, 3].map((i) => (
                      <DropSvg key={i} filled={i < drops} />
                    ))}
                  </View>
                  <View>
                    <BText variant="footnote" weight={700} color={C.ink}>{id}</BText>
                    <BText variant="caption2" color={C.soft}>{desc}</BText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {part === 'symptom' && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
          </View>
        )}

        {part === 'note' && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {JOURNAL_PROMPTS.map((prompt) => {
                const included = noteDraft.toLowerCase().includes(prompt.toLowerCase());
                return (
                  <Pressable
                    key={prompt}
                    onPress={() => {
                      if (included) return;
                      const val = (noteDraft.trim() ? `${noteDraft.trim()}. ${prompt}` : prompt).slice(0, 500);
                      setNoteDraft(val);
                      pendingNoteRef.current = { date, log, value: val };
                      if (noteTimer.current) clearTimeout(noteTimer.current);
                      noteTimer.current = setTimeout(flushNote, 320);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 999,
                      backgroundColor: included ? C.lilac : C.paper,
                      borderWidth: 1,
                      borderColor: included ? C.berry : C.line,
                    }}
                  >
                    <BText variant="caption2" weight={600} color={included ? C.berry : C.soft}>
                      + {prompt}
                    </BText>
                  </Pressable>
                );
              })}
            </View>
            <View
              style={{
                borderRadius: 16,
                backgroundColor: C.paper,
                borderWidth: 1,
                borderColor: C.line,
                overflow: 'hidden',
              }}
            >
              <TextInput
                value={noteDraft}
                onChangeText={(val) => {
                  setNoteDraft(val);
                  pendingNoteRef.current = { date, log, value: val };
                  if (noteTimer.current) clearTimeout(noteTimer.current);
                  noteTimer.current = setTimeout(flushNote, 320);
                }}
                onBlur={flushNote}
                multiline
                maxLength={500}
                placeholder="Tulis catatan kecil untuk hari ini..."
                placeholderTextColor={C.soft}
                style={{
                  minHeight: 92,
                  paddingHorizontal: 12,
                  paddingTop: 12,
                  paddingBottom: 8,
                  fontSize: 14.5,
                  ...font(600),
                  color: C.ink,
                  textAlignVertical: 'top',
                }}
              />
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderTopWidth: 1,
                  borderTopColor: C.line,
                }}
              >
                <BText variant="caption2" color={C.soft}>
                  {noteDraft.trim() ? 'Tersimpan otomatis' : 'Tersimpan di perangkat'}
                </BText>
                <BText variant="caption2" color={C.soft} tabular>
                  {noteDraft.length}/500
                </BText>
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
});

const WATER_LAST_DRINK_KEY = 'tide_water_last_drink_at_v1';
const WATER_SNOOZE_UNTIL_KEY = 'tide_water_snooze_until_v1';

const GlassIcon = React.memo(function GlassIcon({ filled, accent }) {
  return (
    <Svg width={18} height={22} viewBox="0 0 18 22">
      <Path
        d="M2.2 2.5h13.6l-1.5 16.3a1.5 1.5 0 0 1-1.5 1.4H5.2a1.5 1.5 0 0 1-1.5-1.4L2.2 2.5Z"
        fill={filled ? `${accent}24` : 'transparent'}
        stroke={filled ? accent : C.line}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {filled && (
        <Path
          d="M3.6 8.2c1.6-.8 3.2.8 5.4 0s3.8-.6 5.4 0l-.9 10a1 1 0 0 1-1 .9H5.5a1 1 0 0 1-1-.9l-.9-10Z"
          fill={accent}
          opacity={0.82}
        />
      )}
    </Svg>
  );
});

const HydrationCard = React.memo(function HydrationCard({
  phase,
  today,
  logs,
  settings,
  onSetWater,
  onSettings,
}) {
  const goal = useMemo(() => getHydrationGoal(phase), [phase]);
  const waterSettings = useMemo(() => normalizeWaterSettings(settings), [settings]);
  const todayMl = clampWaterMl(logs?.[today]?.waterMl);
  const progress = useMemo(
    () => computeHydrationProgress(todayMl, goal.targetMl),
    [todayMl, goal.targetMl],
  );
  const recentDays = useMemo(
    () => buildRecentHydrationDays(logs, today, goal.targetMl, 7),
    [logs, today, goal.targetMl],
  );

  const [showReminder, setShowReminder] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastDrinkAt, setLastDrinkAt] = useState(0);
  const [snoozeUntil, setSnoozeUntil] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      AsyncStorage.getItem(WATER_LAST_DRINK_KEY).catch(() => null),
      AsyncStorage.getItem(WATER_SNOOZE_UNTIL_KEY).catch(() => null),
    ]).then(([lastRaw, snoozeRaw]) => {
      if (!active) return;
      const lastN = lastRaw ? Number(lastRaw) : 0;
      const snoozeN = snoozeRaw ? Number(snoozeRaw) : 0;
      if (Number.isFinite(lastN) && lastN > 0) setLastDrinkAt(lastN);
      if (Number.isFinite(snoozeN) && snoozeN > 0) setSnoozeUntil(snoozeN);
    });
    const timer = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const persistTs = (key, val) => {
    if (val > 0) AsyncStorage.setItem(key, String(val)).catch(() => {});
    else AsyncStorage.removeItem(key).catch(() => {});
  };

  const nowDate = new Date(nowMs);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const reminderStatus = useMemo(
    () =>
      getHydrationReminderStatus({
        settings: waterSettings,
        completed: progress.completed,
        nowMs,
        nowMinutes,
        lastDrinkAt,
        snoozeUntil,
      }),
    [waterSettings, progress.completed, nowMs, nowMinutes, lastDrinkAt, snoozeUntil],
  );

  const recordWater = (nextMl, countsAsDrink = true) => {
    if (!onSetWater) return;
    const clamped = clampWaterMl(nextMl);
    onSetWater(today, clamped);
    if (countsAsDrink && clamped > todayMl) {
      const ts = Date.now();
      setLastDrinkAt(ts);
      setSnoozeUntil(0);
      persistTs(WATER_LAST_DRINK_KEY, ts);
      persistTs(WATER_SNOOZE_UNTIL_KEY, 0);
    }
  };

  const handleSnooze = () => {
    const until = Date.now() + 30 * 60 * 1000;
    setSnoozeUntil(until);
    persistTs(WATER_SNOOZE_UNTIL_KEY, until);
  };

  const handleToggleReminder = (nextOn) => {
    if (!onSettings) return;
    onSettings({
      waterRemind: nextOn,
      waterIntervalHours: waterSettings.waterIntervalHours,
      waterStartHour: waterSettings.waterStartHour,
      waterEndHour: waterSettings.waterEndHour,
    });
    if (nextOn && !lastDrinkAt) {
      const ts = Date.now();
      setLastDrinkAt(ts);
      persistTs(WATER_LAST_DRINK_KEY, ts);
    }
  };

  const accent = progress.completed ? C.leaf : goal.accent;
  const ringSize = 74;
  const strokeW = 7;
  const radius = (ringSize - strokeW) / 2;
  const circ = 2 * Math.PI * radius;
  const dash = (progress.pct / 100) * circ;

  return (
    <View
      style={{
        borderRadius: 24,
        backgroundColor: C.card,
        borderWidth: 1,
        borderColor: C.line,
        padding: 16,
        gap: 12,
      }}
    >
      {/* Header row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <View
            style={{
              width: 34,
              height: 34,
              borderRadius: 12,
              backgroundColor: progress.completed ? C.mint : `${goal.accent}1E`,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="droplet" size={17} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <BText title variant="callout" weight={700}>Air minum</BText>
            <BText variant="caption1" weight={600} color={accent} tabular>
              {goal.phaseLabel} · {formatWaterMl(goal.targetMl)} ml
            </BText>
          </View>
        </View>

        <Pressable
          onPress={() => setShowReminder((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel="Atur pengingat air minum"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 12,
            minHeight: 36,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: waterSettings.waterRemind ? `${goal.accent}66` : C.line,
            backgroundColor: waterSettings.waterRemind ? `${goal.accent}1A` : C.paper,
          }}
        >
          <AppIcon
            name={waterSettings.waterRemind ? 'bell' : 'bell-off'}
            size={14}
            color={waterSettings.waterRemind ? goal.accent : C.soft}
          />
          <BText variant="caption1" weight={600} color={waterSettings.waterRemind ? goal.accent : C.soft}>
            {waterSettings.waterRemind ? reminderStatus.nextLabel : 'Pengingat'}
          </BText>
        </Pressable>
      </View>

      {/* Due reminder callout */}
      {reminderStatus.due && (
        <View
          accessibilityLiveRegion="polite"
          style={{
            paddingHorizontal: 12,
            paddingVertical: 12,
            borderRadius: 16,
            backgroundColor: `${goal.accent}14`,
            borderWidth: 1,
            borderColor: `${goal.accent}44`,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 170 }}>
            <AppIcon name="clock" size={15} color={goal.accent} />
            <BText variant="caption1" weight={600} color={C.ink} style={{ flex: 1 }}>
              Waktunya minum segelas air ({formatWaterMl(WATER_GLASS_ML)} ml)
            </BText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable
              onPress={handleSnooze}
              style={{
                minHeight: 32,
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: C.line,
                backgroundColor: C.card,
                justifyContent: 'center',
              }}
            >
              <BText variant="caption1" weight={600} color={C.soft}>Tunda</BText>
            </Pressable>
            <Pressable
              onPress={() => recordWater(todayMl + WATER_GLASS_ML)}
              style={{
                minHeight: 32,
                paddingHorizontal: 12,
                paddingVertical: 4,
                borderRadius: 8,
                backgroundColor: goal.accent,
                justifyContent: 'center',
              }}
            >
              <BText variant="caption1" weight={700} color="#FFFFFF">Sudah minum</BText>
            </Pressable>
          </View>
        </View>
      )}

      {/* Progress core */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center' }}>
          <Svg width={ringSize} height={ringSize} style={{ transform: [{ rotate: '-90deg' }] }}>
            <Circle
              cx={ringSize / 2}
              cy={ringSize / 2}
              r={radius}
              fill="none"
              stroke={`${goal.accent}24`}
              strokeWidth={strokeW}
            />
            {progress.pct > 0 && (
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke={accent}
                strokeWidth={strokeW}
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circ}`}
              />
            )}
          </Svg>
          <View style={{ position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>
            {progress.completed ? (
              <Pop on>
                <AppIcon name="check" size={22} color={C.leaf} />
              </Pop>
            ) : (
              <BText variant="callout" weight={800} color={C.ink} tabular>
                {progress.pct}%
              </BText>
            )}
          </View>
        </View>

        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, flexWrap: 'wrap' }}>
            <BText title variant="title3" weight={800} color={C.ink} tabular>
              {formatWaterMl(progress.currentMl)}
            </BText>
            <BText variant="footnote" weight={600} color={C.soft} tabular>
              / {formatWaterMl(progress.targetMl)} ml
            </BText>
          </View>
          <BText variant="caption1" weight={600} color={progress.completed ? C.leaf : C.soft} tabular>
            {progress.completed
              ? 'Target hari ini tercapai!'
              : `Kurang ${formatWaterMl(progress.remainingMl)} ml · ${progress.glassesDone}/${progress.glassesTotal} gelas`}
          </BText>
          <View style={{ marginTop: 4 }}>
            <GrowBar fraction={progress.currentMl / progress.targetMl} color={accent} height={7} />
          </View>
        </View>
      </View>

      {/* Single calm action row */}
      {onSetWater && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => recordWater(todayMl + WATER_GLASS_ML)}
            accessibilityLabel="Tambah 250 ml (1 gelas)"
            style={{
              flex: 1,
              minHeight: 40,
              borderRadius: 12,
              backgroundColor: progress.completed ? C.mint : goal.accent,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <AppIcon name="plus" size={15} color={progress.completed ? C.leaf : '#FFFFFF'} />
            <BText variant="footnote" weight={700} color={progress.completed ? C.leaf : '#FFFFFF'}>250 ml</BText>
          </Pressable>
          <Pressable
            onPress={() => recordWater(todayMl + WATER_GLASS_ML * 2)}
            accessibilityLabel="Tambah 500 ml (Botol)"
            style={{
              flex: 1,
              minHeight: 40,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              backgroundColor: C.paper,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <AppIcon name="plus" size={14} color={C.ink} />
            <BText variant="footnote" weight={600} color={C.ink}>500 ml</BText>
          </Pressable>
          <Pressable
            disabled={todayMl <= 0}
            onPress={() => recordWater(todayMl - WATER_GLASS_ML, false)}
            accessibilityLabel="Kurangi 250 ml"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: C.line,
              backgroundColor: C.paper,
              opacity: todayMl > 0 ? 1 : 0.45,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="minus" size={16} color={C.ink} />
          </Pressable>
          {todayMl > 0 && (
            <Pressable
              onPress={() => recordWater(0, false)}
              accessibilityLabel="Reset air minum hari ini"
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: C.line,
                backgroundColor: C.paper,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="rotate-ccw" size={15} color={C.soft} />
            </Pressable>
          )}
        </View>
      )}

      {/* Expandable reminder settings */}
      {showReminder && onSettings && (
        <View style={{ padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <BText variant="footnote" weight={700}>Pengingat berkala</BText>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {[true, false].map((val) => {
                const active = waterSettings.waterRemind === val;
                return (
                  <Pressable
                    key={String(val)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleToggleReminder(val)}
                    style={{
                      minHeight: 32,
                      paddingHorizontal: 12,
                      paddingVertical: 4,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: active ? (val ? goal.accent : C.stroke) : C.line,
                      backgroundColor: active ? (val ? `${goal.accent}1A` : C.card) : val ? C.card : 'transparent',
                      justifyContent: 'center',
                    }}
                  >
                    <BText variant="caption1" weight={600} color={active ? (val ? goal.accent : C.ink) : C.soft}>
                      {val ? 'Aktif' : 'Mati'}
                    </BText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <BText variant="caption1" weight={600} color={C.soft}>Interval:</BText>
            {WATER_INTERVAL_OPTIONS.map((hrs) => {
              const active = waterSettings.waterIntervalHours === hrs;
              return (
                <Pressable
                  key={hrs}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() =>
                    onSettings({
                      waterRemind: true,
                      waterIntervalHours: hrs,
                      waterStartHour: waterSettings.waterStartHour,
                      waterEndHour: waterSettings.waterEndHour,
                    })
                  }
                  style={{
                    minHeight: 30,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: active ? goal.accent : C.line,
                    backgroundColor: active ? `${goal.accent}1A` : C.card,
                    justifyContent: 'center',
                  }}
                >
                  <BText variant="caption1" weight={600} color={active ? goal.accent : C.soft}>
                    {hrs} jam
                  </BText>
                </Pressable>
              );
            })}
          </View>

          <View style={{ gap: 6 }}>
            <BText variant="caption1" weight={600} color={C.soft}>
              Jam mulai: {formatHourMinute(waterSettings.waterStartHour)}
            </BText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[6, 7, 8, 9, 10].map((h) => {
                const active = waterSettings.waterStartHour === h;
                return (
                  <Pressable
                    key={h}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSettings({ waterStartHour: h })}
                    style={{
                      minHeight: 28,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: active ? goal.accent : C.line,
                      backgroundColor: active ? `${goal.accent}1A` : C.card,
                      justifyContent: 'center',
                    }}
                  >
                    <BText variant="caption1" weight={600} color={active ? goal.accent : C.soft} tabular>
                      {formatHourMinute(h)}
                    </BText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <BText variant="caption1" weight={600} color={C.soft}>
              Jam selesai: {formatHourMinute(waterSettings.waterEndHour)}
            </BText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {[18, 19, 20, 21, 22, 23].map((h) => {
                const active = waterSettings.waterEndHour === h;
                return (
                  <Pressable
                    key={h}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSettings({ waterEndHour: h })}
                    style={{
                      minHeight: 28,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: active ? goal.accent : C.line,
                      backgroundColor: active ? `${goal.accent}1A` : C.card,
                      justifyContent: 'center',
                    }}
                  >
                    <BText variant="caption1" weight={600} color={active ? goal.accent : C.soft} tabular>
                      {formatHourMinute(h)}
                    </BText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <BText variant="caption1" color={C.soft}>
            {waterSettings.waterRemind
              ? `Aktif tiap ${waterSettings.waterIntervalHours} jam (${formatHourMinute(waterSettings.waterStartHour)}–${formatHourMinute(waterSettings.waterEndHour)}).`
              : 'Pengingat lembut muncul di Beranda selama Tide dibuka.'}
          </BText>
        </View>
      )}

      {/* Quiet footer with tip & expandable glasses + 7-day history */}
      <View
        style={{
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: C.line,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <BText variant="caption1" color={C.soft} style={{ flex: 1, lineHeight: 18 }}>
          {goal.tip}
        </BText>
        <Pressable
          onPress={() => setShowDetail((v) => !v)}
          accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}
        >
          <BText variant="caption1" weight={700} color={goal.accent}>
            {showDetail ? 'Tutup' : 'Detail & 7 hr'}
          </BText>
          <AppIcon name={showDetail ? 'chevron-up' : 'chevron-down'} size={14} color={goal.accent} />
        </Pressable>
      </View>

      {showDetail && (
        <View style={{ gap: 12 }}>
          <BText variant="caption1" color={C.soft} style={{ lineHeight: 18 }}>
            {goal.reason}
          </BText>

          {/* Interactive glass-by-glass picker */}
          <View
            accessibilityLabel="Pilih jumlah gelas air (250 ml per gelas)"
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              paddingHorizontal: 8,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: C.paper,
              borderWidth: 1,
              borderColor: C.line,
              gap: 2,
            }}
          >
            {Array.from({ length: progress.glassesTotal }, (_, i) => {
              const glassNum = i + 1;
              const filled = glassNum <= progress.glassesDone;
              const nextValue =
                filled && glassNum === progress.glassesDone
                  ? (glassNum - 1) * WATER_GLASS_ML
                  : glassNum * WATER_GLASS_ML;
              return (
                <Pressable
                  key={glassNum}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filled }}
                  accessibilityLabel={`Gelas ke-${glassNum} (${formatWaterMl(glassNum * WATER_GLASS_ML)} ml)`}
                  onPress={() => recordWater(nextValue, nextValue > todayMl)}
                  style={{
                    flex: 1,
                    minWidth: 26,
                    minHeight: 34,
                    borderRadius: 8,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <GlassIcon filled={filled} accent={accent} />
                </Pressable>
              );
            })}
          </View>

          {/* 7-day bar chart */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 6, paddingTop: 2 }}>
            {recentDays.map((item) => (
              <View key={item.date} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
                <View
                  style={{
                    width: '100%',
                    maxWidth: 28,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: `${goal.accent}1A`,
                    justifyContent: 'flex-end',
                    overflow: 'hidden',
                    borderWidth: item.isToday ? 1 : 0,
                    borderColor: goal.accent,
                  }}
                >
                  <View
                    style={{
                      width: '100%',
                      height: `${Math.max(item.ml > 0 ? 12 : 0, item.pct)}%`,
                      backgroundColor: item.pct >= 100 ? C.leaf : goal.accent,
                      borderRadius: 8,
                    }}
                  />
                </View>
                <BText variant="caption1" weight={item.isToday ? 700 : 500} color={item.isToday ? C.ink : C.soft}>
                  {item.label}
                </BText>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
});

export const Home = React.memo(function Home({
  data,
  today,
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
}) {
  const ring = 216;
  const s = useMemo(() => summary(data.periods, today, data.settings), [data.periods, today, data.settings]);
  const ringKinds = useMemo(() => {
    if (s.empty || !s.last) return [];
    const baseDay = toDay(s.last.start);
    return Array.from({ length: s.cycle }, (_, i) => dayKindWithStats(fromDay(baseDay + i), s, today));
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
      tip = daysToOv !== null && daysToOv > 0
        ? `Perkiraan ovulasi ${daysToOv} hari lagi. Catat BBT tiap pagi.`
        : 'Mulai catat suhu basal untuk mengenali puncak subur.';
    }
  }
  const [heroSheetOpen, setHeroSheetOpen] = useState(false);
  const todayLog = data.logs[today] || {};
  const sticker = todayLog.sticker;
  const heroBg = phaseHeroBg(s.phase);
  const todayMoodLabel = MOODS.find((m) => m.id === todayLog.mood)?.label || null;
  const todaySymptoms = Array.isArray(todayLog.symptoms) ? todayLog.symptoms : [];
  const todayWaterMl = typeof todayLog.waterMl === 'number' && todayLog.waterMl > 0 ? todayLog.waterMl : 0;
  const hasTodaySnapshot = Boolean(
    todayMoodLabel || todayLog.sleepHours > 0 || todayLog.energy >= 1 || todayWaterMl > 0 || todaySymptoms.length > 0 || todayLog.painLevel !== undefined,
  );

  return (
    <FadeIn style={{ gap: 12 }}>
      <View
        style={{
          borderRadius: 24,
          borderWidth: 1,
          borderColor: C.line,
          backgroundColor: heroBg,
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 20,
          alignItems: 'center',
          shadowColor: C.berry,
          shadowOpacity: 0.12,
          shadowRadius: 18,
          shadowOffset: { width: 0, height: 8 },
          elevation: 4,
        }}
      >
        <View
          style={{
            width: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: sticker ? 'space-between' : 'center',
            marginBottom: 8,
            minHeight: sticker ? 40 : 28,
          }}
        >
          <View style={{ paddingVertical: 4 }}>
            <BText variant="caption1" weight={700} color={C.soft} tabular>
              {s.empty ? PHASE_LABEL.empty : `${PHASE_LABEL[s.phase] || 'Siklus'} · Hari ke-${s.cycleDay}/${s.cycle}`}
            </BText>
          </View>
          {!!sticker && (
            <Pop on>
              <LiveSticker id={sticker} size={40} />
            </Pop>
          )}
        </View>

        {s.empty ? (
          <View style={{ marginVertical: 4 }}>
            <Mascot phase={s.phase} size={168} />
          </View>
        ) : (
          <CycleRing size={ring} current={Math.max(0, Math.min(s.cycleDay, s.cycle) - 1)} kinds={ringKinds}>
            <Mascot phase={s.phase} size={Math.round(ring * 0.64)} />
          </CycleRing>
        )}

        <BText title variant="title1" style={{ textAlign: 'center', marginTop: 12 }}>
          {title}
        </BText>
        <BText variant="callout" color={C.soft} style={{ textAlign: 'center', maxWidth: 280, marginTop: 4 }}>
          {tip}
        </BText>

        {!s.empty && (
          <View style={{ width: '100%', flexDirection: 'row', marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: C.line }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <BText variant="caption1" color={C.soft}>
                {ttc && daysToOv !== null && daysToOv >= 0 ? 'Ovulasi lagi' : s.daysLeft < 0 ? 'Telat' : 'Haid lagi'}
              </BText>
              <BText variant="callout" weight={800} tabular>
                {ttc && daysToOv !== null && daysToOv >= 0
                  ? (daysToOv === 0 ? 'Hari ini' : `${daysToOv} hr`)
                  : s.daysLeft > 0 ? `${s.daysLeft} hr` : s.daysLeft === 0 ? 'Hari ini' : `${-s.daysLeft} hr`}
              </BText>
            </View>
            <View style={{ flex: 1, alignItems: 'center', borderLeftWidth: 1, borderLeftColor: C.line }}>
              <BText variant="caption1" color={C.soft}>{ttc ? 'Masa subur' : 'Perkiraan'}</BText>
              <BText variant="callout" weight={800} tabular>
                {ttc && s.fertile ? `${fmt(s.fertile[0])}–${fmt(s.fertile[1]).split(' ')[0]}` : fmt(s.next)}
              </BText>
            </View>
            <View style={{ flex: 1, alignItems: 'center', borderLeftWidth: 1, borderLeftColor: C.line }}>
              <BText variant="caption1" color={C.soft}>Ovulasi</BText>
              <BText variant="callout" weight={800} tabular>{fmt(s.ovulation)}</BText>
            </View>
          </View>
        )}
      </View>

      {!!remind && (
        <Sketch fill={C.sun} pad={14}>
          <BText variant="callout" color={C.amberInk}>
            Pengingat: {s.daysLeft === 0 ? 'haid diperkirakan hari ini.' : `haid diperkirakan ${s.daysLeft} hari lagi.`} Siapkan pembalut.
          </BText>
        </Sketch>
      )}

      {s.empty ? (
        <>
          <Button
            label="Mulai catat haid"
            fill={C.berry}
            color="#FFFFFF"
            stroke={C.berryHover}
            size="lg"
            onPress={() => setHeroSheetOpen(true)}
          />
          <Modal
            visible={heroSheetOpen}
            transparent
            animationType="slide"
            onRequestClose={() => setHeroSheetOpen(false)}
          >
            <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(18, 15, 26, 0.45)' }}>
              <Pressable style={{ flex: 1 }} onPress={() => setHeroSheetOpen(false)} />
              <View
                style={{
                  backgroundColor: C.card,
                  borderTopLeftRadius: 24,
                  borderTopRightRadius: 24,
                  paddingHorizontal: 16,
                  paddingTop: 16,
                  paddingBottom: 32,
                  gap: 12,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <BText title variant="body" weight={700}>Mulai catat haid</BText>
                    <BText variant="footnote" color={C.soft} style={{ marginTop: 2 }}>
                      Pilih cara mulai mencatat siklusmu.
                    </BText>
                  </View>
                  <Pressable
                    onPress={() => setHeroSheetOpen(false)}
                    accessibilityRole="button"
                    accessibilityLabel="Tutup"
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 16,
                      backgroundColor: C.muted,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppIcon name="x" size={16} color={C.ink} />
                  </Pressable>
                </View>

                <View>
                  <BText variant="caption1" weight={600} color={C.soft} style={{ marginBottom: 6, marginLeft: 4 }}>
                    Pilih cara mulai
                  </BText>
                  <View
                    style={{
                      borderRadius: 20,
                      backgroundColor: C.paper,
                      borderWidth: 1,
                      borderColor: C.line,
                      overflow: 'hidden',
                    }}
                  >
                    <SheetOptionRow
                      icon="droplet"
                      label="Haid mulai hari ini"
                      value="Tandai hari ini"
                      onPress={() => {
                        setHeroSheetOpen(false);
                        onStart(today);
                      }}
                    />
                    <SheetOptionRow
                      icon="calendar"
                      label="Haid terakhir sudah lewat"
                      value="Pilih tanggalnya"
                      last={!(onLoadExample && !data.example)}
                      onPress={() => {
                        setHeroSheetOpen(false);
                        onPickDate();
                      }}
                    />
                    {onLoadExample && !data.example && (
                      <SheetOptionRow
                        icon="sparkles"
                        label="Coba dengan data contoh"
                        value="Simulasi"
                        last
                        onPress={() => {
                          setHeroSheetOpen(false);
                          onLoadExample();
                        }}
                      />
                    )}
                  </View>
                </View>
              </View>
            </View>
          </Modal>
        </>
      ) : s.ongoing ? (
        <Button label="Haid selesai hari ini" fill={C.card} color={C.ink} stroke={C.line} size="lg" onPress={() => onEnd(today)} />
      ) : (
        <Button label="Haid mulai hari ini" fill={C.berry} color="#FFFFFF" stroke={C.berryHover} size="lg" onPress={() => onStart(today)} />
      )}

      {!s.empty && hasTodaySnapshot && (
        <Sketch pad={14}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.line }}>
            <BText variant="footnote" weight={700}>Ringkasan hari ini</BText>
            <BText variant="caption1" color={C.soft} tabular>{fmt(today)}</BText>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 12 }}>
            <View style={{ width: '50%', paddingBottom: 12, paddingRight: 12 }}>
              <BText variant="caption1" color={C.soft}>Mood</BText>
              <BText variant="footnote" weight={700}>{todayMoodLabel || '—'}</BText>
            </View>
            <View style={{ width: '50%', paddingBottom: 12, paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: C.line }}>
              <BText variant="caption1" color={C.soft}>Tidur</BText>
              <BText variant="footnote" weight={700} tabular>{todayLog.sleepHours > 0 ? `${todayLog.sleepHours} jam` : '—'}</BText>
            </View>
            <View style={{ width: '50%', paddingTop: 12, paddingRight: 12, borderTopWidth: 1, borderTopColor: C.line }}>
              <BText variant="caption1" color={C.soft}>Energi</BText>
              <BText variant="footnote" weight={700} tabular>{todayLog.energy >= 1 ? `${todayLog.energy}/5` : '—'}</BText>
            </View>
            <View style={{ width: '50%', paddingTop: 12, paddingLeft: 12, borderTopWidth: 1, borderTopColor: C.line, borderLeftWidth: 1, borderLeftColor: C.line }}>
              <BText variant="caption1" color={C.soft}>Air minum</BText>
              <BText variant="footnote" weight={700} tabular>{todayWaterMl > 0 ? `${formatWaterMl(todayWaterMl)} ml` : '—'}</BText>
            </View>
          </View>
          {(todaySymptoms.length > 0 || todayLog.painLevel !== undefined) && (
            <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
              <BText variant="caption1" color={C.soft}>
                {todaySymptoms.length > 0 ? `Keluhan: ${todaySymptoms.join(', ')}` : ''}
                {todaySymptoms.length > 0 && todayLog.painLevel !== undefined ? ' · ' : ''}
                {todayLog.painLevel !== undefined ? `Nyeri: ${todayLog.painLevel}/5` : ''}
              </BText>
            </View>
          )}
        </Sketch>
      )}

      <DayLog date={today} log={data.logs[today]} data={data} gotIds={gotIds} onLog={onLog} onPickSticker={onPickSticker} />

      <HydrationCard
        phase={s.phase}
        today={today}
        logs={data.logs}
        settings={data.settings}
        onSetWater={onSetWater}
        onSettings={onSettings}
      />
    </FadeIn>
  );
});

const look = () => ({
  period: ['#FF94B5', C.ink],
  predicted: [C.blush, C.ink],
  fertile: [C.mint, C.leaf],
  ovulation: [C.sun, C.amberInk],
});

const Ring = ({ color }) => (
  <Svg pointerEvents="none" style={{ position: 'absolute' }} width={37} height={37} viewBox="0 0 40 40">
    <Path
      d="M22 3 C33 4 39 13 36 24 C33 35 22 39 13 35 C3 30 1 18 7 10 C12 3 20 2 28 5"
      fill="none"
      stroke={color}
      strokeWidth={2.3}
      strokeLinecap="round"
    />
  </Svg>
);

export const Calendar = React.memo(function Calendar({ data, today, initialDate, gotIds, onStart, onEnd, onRemove, onLog }) {
  const [ym, setYm] = useState(() => {
    const target = initialDate || today;
    const [yy, mm] = target.slice(0, 7).split('-').map(Number);
    return [yy, mm];
  });
  const [picked, setPicked] = useState(() => initialDate || today);
  const [filterMode, setFilterMode] = useState('all');
  const [y, m] = ym;

  useEffect(() => {
    if (!initialDate) return;
    setPicked(initialDate);
    const [yy, mm] = initialDate.slice(0, 7).split('-').map(Number);
    setYm([yy, mm]);
  }, [initialDate]);

  const move = (d) => {
    const x = new Date(Date.UTC(y, m - 1 + d, 1));
    setYm([x.getUTCFullYear(), x.getUTCMonth() + 1]);
  };

  const cells = useMemo(() => {
    const first = Date.UTC(y, m - 1, 1) / 864e5;
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lead = (new Date(first * 864e5).getUTCDay() + 6) % 7;
    const s = stats(data.periods, data.settings);
    const list = [
      ...Array(lead).fill(null),
      ...Array.from({ length: count }, (_, i) => {
        const d = fromDay(first + i);
        return { d, kind: dayKindWithStats(d, s, today) };
      }),
    ];
    while (list.length % 7) list.push(null);
    return list;
  }, [y, m, data.periods, data.settings, today]);

  const fertileInfo = useMemo(
    () => fertileWindowForMonth(data.periods, data.settings, y, m, today),
    [data.periods, data.settings, y, m, today],
  );

  const starts = data.periods.find((p) => p.start === picked);
  const future = toDay(picked) > toDay(today);

  return (
    <FadeIn style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton name="back" label="Bulan sebelumnya" onPress={() => move(-1)} />
        <BText title variant="title2">{BULAN[m - 1]} {y}</BText>
        <IconButton name="next" label="Bulan berikutnya" onPress={() => move(1)} />
      </View>

      <View
        style={{
          flexDirection: 'row',
          gap: 4,
          padding: 4,
          borderRadius: 16,
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
        }}
      >
        {[
          { id: 'all', label: 'Semua' },
          { id: 'fertile', label: 'Prediksi Subur' },
        ].map((opt) => {
          const active = filterMode === opt.id;
          return (
            <Pressable
              key={opt.id}
              onPress={() => setFilterMode(opt.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={{
                flex: 1,
                minHeight: 34,
                borderRadius: 12,
                backgroundColor: active ? C.card : 'transparent',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
              }}
            >
              {opt.id === 'fertile' && (
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: active ? C.berry : C.soft }} />
              )}
              <BText variant="footnote" weight={active ? 700 : 600} color={active ? C.ink : C.soft}>
                {opt.label}
              </BText>
            </Pressable>
          );
        })}
      </View>

      {filterMode === 'fertile' && (
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 12,
            borderRadius: 16,
            backgroundColor: C.muted,
            borderWidth: 1,
            borderColor: C.line,
          }}
        >
          <BText variant="footnote" weight={700} color={C.ink}>{fertileInfo.summaryLabel}</BText>
        </View>
      )}

      <Sketch pad={11}>
        <View style={{ flexDirection: 'row', marginBottom: 4 }}>
          {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
            <View key={d} style={{ flex: 1, alignItems: 'center' }}>
              <BText variant="footnote" color={C.soft}>{d}</BText>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((cell, i) => {
            if (!cell) return <View key={`empty-${i}`} style={{ width: '14.28%', height: 40 }} />;
            const { d, kind } = cell;
            const isFertileKind = kind === 'fertile' || kind === 'ovulation';
            const visibleKind = filterMode === 'fertile' ? (isFertileKind ? kind : null) : kind;
            const [bg, fg] = (visibleKind && look()[visibleKind]) || ['transparent', C.ink];
            const dimmed = filterMode === 'fertile' && !isFertileKind;
            return (
              <Pressable
                key={d}
                onPress={() => setPicked(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: d === picked }}
                style={{
                  width: '14.28%',
                  height: 40,
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  opacity: dimmed && d !== picked ? 0.3 : 1,
                }}
              >
                {bg !== 'transparent' && (
                  <Svg pointerEvents="none" style={{ position: 'absolute' }} width={34} height={32} viewBox="0 0 40 38">
                    <Path
                      d={
                        Number(d.slice(8)) % 2
                          ? 'M20 4 C30 3 37 10 36 19 C36 29 29 34 19 34 C9 35 3 28 4 19 C4 10 10 4 23 5'
                          : 'M18 4 C29 2 36 9 37 18 C37 27 31 35 20 34 C11 34 3 29 3 20 C3 11 9 6 21 4'
                      }
                      fill={bg}
                      stroke={visibleKind === 'predicted' ? C.berry : 'none'}
                      strokeWidth={1.35}
                      strokeDasharray={visibleKind === 'predicted' ? [4, 3] : undefined}
                    />
                  </Svg>
                )}
                {d === picked && <Ring color={C.berry} />}
                <BText
                  color={fg}
                  weight={d === picked || d === today || (filterMode === 'fertile' && isFertileKind) ? 700 : 500}
                  tabular
                  style={{ textDecorationLine: d === today ? 'underline' : 'none' }}
                >
                  {Number(d.slice(8))}
                </BText>
                {data.logs[d]?.sticker ? (
                  <View style={{ position: 'absolute', right: 0, bottom: -2 }}>
                    <Sticker id={data.logs[d].sticker} size={16} />
                  </View>
                ) : hasLog(data.logs[d]) ? (
                  <View style={{ position: 'absolute', bottom: 3, width: 5, height: 5, borderRadius: 4, backgroundColor: C.stroke }} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Sketch>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        {(filterMode === 'fertile'
          ? [
              ['Subur', C.mint, false],
              ['Ovulasi', C.sun, false],
            ]
          : [
              ['Haid', '#FF94B5', false],
              ['Prediksi', C.blush, true],
              ['Subur', C.mint, false],
              ['Ovulasi', C.sun, false],
            ]
        ).map(([t, c, dashed]) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 8,
                backgroundColor: c,
                borderWidth: 1.5,
                borderStyle: dashed ? 'dashed' : 'solid',
                borderColor: dashed ? C.berry : C.stroke,
              }}
            />
            <BText variant="subheadline" color={C.soft}>{t}</BText>
          </View>
        ))}
      </View>

      {future ? (
        <Sketch pad={22} style={{ alignItems: 'center' }}>
          <BText title variant="title3">{fmt(picked)} belum tiba</BText>
          <BText color={C.soft} style={{ textAlign: 'center', marginTop: 6 }}>
            Tanggal ini belum bisa dicatat. Pilih hari ini atau sebelumnya.
          </BText>
        </Sketch>
      ) : (
        <>
          <Sketch pad={14}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <BText title variant="title3" tabular>{fmt(picked)} {picked.slice(0, 4)}</BText>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {starts ? (
                  <Button label={`Hapus haid ${fmt(picked)}`} color={C.berry} size="sm" onPress={() => onRemove(picked)} />
                ) : (
                  <Button label="Mulai haid" fill={C.berry} color="#FFFFFF" size="sm" onPress={() => onStart(picked)} />
                )}
                <Button label="Selesai" fill={C.card} color={C.ink} size="sm" onPress={() => onEnd(picked)} />
              </View>
            </View>
          </Sketch>
          <DayLog date={picked} log={data.logs[picked]} data={data} gotIds={gotIds} onLog={onLog} />
        </>
      )}
    </FadeIn>
  );
});

export const History = React.memo(function History({ data }) {
  const { s, items, top } = useMemo(() => {
    const computed = stats(data.periods, data.settings);
    const reversed = [...computed.list].reverse();
    const tally = {};
    Object.values(data.logs || {}).forEach((l) =>
      (l?.symptoms || []).forEach((x) => {
        tally[x] = (tally[x] || 0) + 1;
      }),
    );
    const topList = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { s: computed, items: reversed, top: topList };
  }, [data.periods, data.settings, data.logs]);

  return (
    <View style={{ gap: GAP }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Sketch fill={C.card} style={{ flex: 1 }}>
          <BText title variant="title1" tabular>{s.cycle}</BText>
          <BText color={C.soft}>hari per siklus</BText>
        </Sketch>
        <Sketch fill={C.card} style={{ flex: 1 }}>
          <BText title variant="title1" tabular>{s.period}</BText>
          <BText color={C.soft}>hari lama haid</BText>
        </Sketch>
      </View>

      <BText variant="callout" color={C.soft}>
        {data.settings.manual
          ? 'Memakai angka yang kamu atur.'
          : s.samples
            ? `Rata-rata dari ${s.samples} siklus terakhir.`
            : 'Belum cukup data, memakai angka di tab Atur.'}
      </BText>

      {top.length > 0 && (
        <Sketch>
          <BText title variant="title3" style={{ marginBottom: 4 }}>Keluhan tersering</BText>
          {top.map(([name, n]) => (
            <View key={name} style={{ marginTop: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
                <BText>{name}</BText>
                <BText color={C.soft} tabular>{n} hari</BText>
              </View>
              <GrowBar fraction={n / top[0][1]} color={C.berry} />
            </View>
          ))}
        </Sketch>
      )}

      {items.length === 0 ? (
        <Sketch pad={22} style={{ alignItems: 'center' }}>
          <BText title variant="title3">Belum ada catatan haid</BText>
          <BText color={C.soft} style={{ textAlign: 'center', marginTop: 4 }}>
            Tandai hari pertama haid di Beranda atau Kalender agar riwayat muncul di sini.
          </BText>
        </Sketch>
      ) : (
        <View style={{ gap: 12 }}>
          {items.map((p, i) => {
            const newer = items[i - 1];
            const gap = newer ? toDay(newer.start) - toDay(p.start) : null;
            return (
              <Sketch key={p.start} pad={14} lift={2}>
                <BText variant="body" weight={800} tabular>
                  {fmt(p.start)} {p.start.slice(0, 4)} – {p.end ? fmt(p.end) : 'berlangsung'}
                </BText>
                <BText variant="callout" color={C.soft} tabular>
                  {gap !== null ? `Siklus ${gap} hari` : 'Siklus saat ini'}
                </BText>
              </Sketch>
            );
          })}
        </View>
      )}

      <BText variant="subheadline" color={C.soft}>
        Prediksi hanya perkiraan. Jangan dipakai sebagai kontrasepsi atau diagnosis.
      </BText>
    </View>
  );
});
