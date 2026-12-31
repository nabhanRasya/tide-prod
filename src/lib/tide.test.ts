import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addStart,
  dayKind,
  exampleData,
  fertileWindowForMonth,
  fromDay,
  setEnd,
  stats,
  summary,
  toDay,
  todayStr,
} from './cycle';
import { EMPTY, makeBackup, readBackup } from './backup';
import { missions, profileBgMissions, progress, unlocked, unlockedBgEffects } from './achievements';
import { runTool } from './tools';
import { firstName, localTip, profile, question } from './profil';
import { report, structuredDoctorSummary, warnings } from './insights';
import { mergeOnLogin } from './sync';
import { isChunkLoadError, loadWithRetry } from './lazyRetry';
import {
  buildGroqModelCandidates,
  cleanAssistantOutput,
  DEFAULT_GROQ_BASE_URL,
  normalizeGroqBaseUrl,
  shouldFallbackGroqModel,
} from './groqHelpers';
import {
  buildRecentHydrationDays,
  computeHydrationProgress,
  formatWaterMl,
  getHydrationGoal,
  getHydrationReminderStatus,
  normalizeWaterSettings,
} from './hydration';
import { STICKER_IDS } from './stickerIds';
import {
  computeHydrationStats,
  computeWellnessAverages,
  hasWellnessLog,
  isTtcGoal,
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
import {
  buildCycleCalendarEvents,
  buildCycleIcs,
  buildGoogleCalendarUrl,
} from './calendarSync';
import {
  buildClaudeMcpSnippet,
  buildGeminiManifest,
  buildOpenApiSpec,
  computeCycleSummary,
  handleMcpJsonRpc,
  sanitizeConnectorSnapshot,
} from './connector';

test('date helpers round-trip cleanly across UTC days', () => {
  const iso = '2026-03-15';
  const day = toDay(iso);
  assert.equal(fromDay(day), iso);
  assert.equal(fromDay(day + 5), '2026-03-20');
});

test('addStart, setEnd, stats, and summary compute cycle phases accurately', () => {
  const today = '2026-05-20';
  const p1Start = '2026-04-01';
  const p2Start = '2026-04-30';

  const r1 = addStart([], p1Start, today, EMPTY.settings);
  assert.ok(r1.periods && r1.periods.length === 1);
  assert.equal(r1.periods[0].end, null);

  const rEnd1 = setEnd(r1.periods, '2026-04-05', today);
  assert.ok(rEnd1.periods);
  assert.equal(rEnd1.periods[0].end, '2026-04-05');

  const rDup = addStart(rEnd1.periods, '2026-04-07', today, EMPTY.settings);
  assert.ok(rDup.error);

  const r2 = addStart(rEnd1.periods, p2Start, today, EMPTY.settings);
  assert.ok(r2.periods && r2.periods.length === 2);

  const s = stats(r2.periods, EMPTY.settings);
  assert.equal(s.cycle, 29);
  assert.equal(s.samples, 1);

  const sum = summary(r2.periods, today, EMPTY.settings);
  assert.equal(sum.cycleDay, 21);
  assert.equal(sum.phase, 'luteal');
  assert.equal(sum.next, '2026-05-29');

  assert.equal(dayKind('2026-04-03', r2.periods, today, EMPTY.settings), 'period');
  assert.equal(dayKind('2026-05-15', r2.periods, today, EMPTY.settings), 'ovulation');
});

test('addStart rejects future dates and setEnd rejects invalid duration', () => {
  const today = '2026-05-20';
  const future = addStart([], '2026-05-25', today, EMPTY.settings);
  assert.ok(future.error);

  const badEnd = setEnd([{ start: '2026-05-01', end: null }], '2026-05-18', today);
  assert.ok(badEnd.error);
});

test('backup serialization and strict validation preserves safe fields', () => {
  const t = toDay(todayStr());
  const d1 = fromDay(t - 12);
  const d2 = fromDay(t - 8);
  const sample = {
    example: false,
    periods: [{ start: d1, end: d2 }],
    logs: {
      [d1]: {
        mood: 'senang',
        flow: 'Sedang',
        symptoms: ['Kram', 'Lelah'],
        sticker: 'hati',
        note: 'Hari pertama',
      },
      'bad-date': { mood: 'senang' },
    },
    settings: {
      manual: true,
      cycle: 30,
      period: 6,
      remindDays: 3,
      name: 'Nadia',
      didPost: true,
      didAi: true,
    },
  };

  const json = makeBackup(sample);
  const parsed = readBackup(json);
  assert.ok(parsed);
  assert.equal(parsed.periods.length, 1);
  const parsedLogs = parsed.logs as Record<string, { mood?: string } | undefined>;
  assert.equal(parsedLogs[d1]?.mood, 'senang');
  assert.equal(parsedLogs['bad-date'], undefined);
  assert.equal(parsed.settings.name, 'Nadia');
  assert.equal(parsed.settings.didPost, true);
  assert.equal(parsed.settings.didAi, true);
  assert.equal(readBackup('{"app":"other","periods":[]}'), null);
});

test('achievements and profile background effects unlock properly', () => {
  const data = {
    example: false,
    periods: [{ start: '2026-05-01', end: '2026-05-05' }],
    logs: {
      '2026-05-01': { mood: 'senang', flow: 'Sedang', symptoms: ['Kram'], note: 'Mulai', sticker: 'hati' },
      '2026-05-02': { mood: 'biasa', flow: 'Sedikit' },
      '2026-05-03': { mood: 'sedih', flow: 'Flek' },
    },
    settings: { didPost: true, didAi: true },
  };

  const p = progress(data);
  assert.equal(p.days, 3);
  assert.equal(p.streak, 3);
  assert.equal(p.periods, 1);
  assert.equal(p.ended, 1);
  assert.equal(p.flow, 3);

  const u = unlocked(data);
  assert.ok(u.includes('hati'));
  assert.ok(u.includes('bunga'));
  assert.ok(u.includes('matahari'));
  assert.ok(u.includes('kompres'));
  assert.ok(u.includes('daun'));
  assert.equal(missions(data).length, 22);
  assert.equal(STICKER_IDS.length, 22);

  const bgs = unlockedBgEffects(data);
  assert.ok(bgs.includes('classic'));
  assert.ok(bgs.includes('twinkle'));
  assert.ok(bgs.includes('aurora'));
  assert.ok(bgs.includes('lunar'));
  assert.equal(profileBgMissions(data).length, 6);
});

test('runTool validates AI function calls and updates logs or periods', () => {
  const today = '2026-05-20';
  const base = { ...EMPTY, periods: [], logs: {}, settings: { ...EMPTY.settings } };

  const startRes = runTool(
    base,
    { function: { name: 'mulai_haid', arguments: JSON.stringify({ tanggal: '2026-05-18' }) } },
    today,
  );
  assert.equal(startRes.ok, true);
  assert.equal(startRes.data.periods.length, 1);

  const logRes = runTool(
    startRes.data,
    {
      function: {
        name: 'catat_harian',
        arguments: JSON.stringify({
          tanggal: '2026-05-18',
          perasaan: 'senang',
          volume: 'Sedang',
          keluhan: ['Kram', 'TidakAda'],
          catatan: 'Lumayan nyaman',
        }),
      },
    },
    today,
  );
  assert.equal(logRes.ok, true);
  assert.equal(logRes.data.logs['2026-05-18'].mood, 'senang');
  assert.deepEqual(logRes.data.logs['2026-05-18'].symptoms, ['Kram']);

  const badSticker = runTool(
    base,
    {
      function: {
        name: 'catat_harian',
        arguments: JSON.stringify({ tanggal: '2026-05-18', stiker: 'mahkota' }),
      },
    },
    today,
  );
  assert.equal(badSticker.ok, false);
});

test('profil and insights produce warnings, report text, and tips without throwing', () => {
  const today = '2026-05-20';
  const ex = { ...exampleData(today), settings: { ...EMPTY.settings, name: 'Sinta Ayu' } };
  assert.equal(firstName(ex), 'Sinta');
  assert.equal(question('Sinta', 8), 'Gimana tidurmu, Sinta?');
  assert.ok(localTip(ex, today).length > 5);

  const nonEx = {
    example: false,
    periods: [
      { start: '2026-03-01', end: '2026-03-10' },
      { start: '2026-03-19', end: '2026-03-23' },
    ],
    logs: { '2026-05-20': { mood: 'sedih', symptoms: ['Kram'] } },
    settings: { ...EMPTY.settings, name: 'Sinta' },
  };
  assert.ok(profile(nonEx, today).includes('hari ini: sedih, Kram'));
  const w = warnings(nonEx.periods);
  assert.equal(w.length, 2);
  const rep = report(nonEx, today);
  assert.ok(rep.includes('RINGKASAN HAID'));
  assert.ok(rep.includes('perasaan sedih'));
});

test('lazyRetry recovers from transient dynamic import fetch errors and triggers reload guard once exhausted', async () => {
  assert.equal(
    isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://example.com/Community.tsx')),
    true,
  );
  assert.equal(isChunkLoadError(new Error('Unexpected application bug')), false);

  let attempts = 0;
  const okResult = await loadWithRetry(
    async () => {
      attempts++;
      if (attempts < 3) {
        throw new TypeError('Failed to fetch dynamically imported module: /src/components/Community.tsx');
      }
      return { default: 'CommunityOk' };
    },
    { retries: 2, sleep: async () => {}, reload: () => false },
  );
  assert.equal(attempts, 3);
  assert.equal(okResult.default, 'CommunityOk');

  let nonChunkAttempts = 0;
  await assert.rejects(
    () =>
      loadWithRetry(
        async () => {
          nonChunkAttempts++;
          throw new Error('Syntax or runtime error');
        },
        { retries: 2, sleep: async () => {}, reload: () => false },
      ),
    /Syntax or runtime error/,
  );
  assert.equal(nonChunkAttempts, 1);

  let reloadTriggered = 0;
  await assert.rejects(
    () =>
      loadWithRetry(
        async () => {
          throw new TypeError('Failed to fetch dynamically imported module');
        },
        {
          retries: 1,
          sleep: async () => {},
          reload: () => {
            reloadTriggered++;
            return true;
          },
        },
      ),
    /Failed to fetch dynamically imported module/,
  );
  assert.equal(reloadTriggered, 1);
});

test('groqHelpers normalize base URLs and build resilient model fallbacks', () => {
  assert.equal(normalizeGroqBaseUrl(undefined), DEFAULT_GROQ_BASE_URL);
  assert.equal(normalizeGroqBaseUrl('"https://api.groq.com"'), DEFAULT_GROQ_BASE_URL);
  assert.equal(normalizeGroqBaseUrl('https://api.groq.com/openai/'), DEFAULT_GROQ_BASE_URL);
  assert.equal(
    normalizeGroqBaseUrl('https://api.groq.com/openai/v1/chat/completions'),
    DEFAULT_GROQ_BASE_URL,
  );

  const models = buildGroqModelCandidates(' "gpt-oss-120b" ');
  assert.equal(models[0], 'gpt-oss-120b');
  assert.equal(models[1], 'openai/gpt-oss-120b');
  assert.ok(models.includes('llama-3.3-70b-versatile'));
  assert.equal(shouldFallbackGroqModel(404, 'Not found'), true);
  assert.equal(shouldFallbackGroqModel(400, 'The model has been decommissioned'), true);
  assert.equal(shouldFallbackGroqModel(401, 'Unauthorized'), false);
});

test('hydration helpers adapt targets by cycle phase, compute reminders, and survive backup round-trip', () => {
  const luteal = getHydrationGoal('luteal');
  const folikular = getHydrationGoal('folikular');
  const haid = getHydrationGoal('haid');
  assert.equal(luteal.targetMl, 2500);
  assert.equal(luteal.glasses, 10);
  assert.equal(folikular.targetMl, 2000);
  assert.equal(haid.targetMl, 2250);
  assert.equal(getHydrationGoal('unknown').targetMl, 2000);

  const prog = computeHydrationProgress(1250, luteal.targetMl);
  assert.equal(prog.pct, 50);
  assert.equal(prog.remainingMl, 1250);
  assert.equal(prog.glassesDone, 5);
  assert.equal(prog.completed, false);
  assert.equal(formatWaterMl(2500), '2.500');

  const done = computeHydrationProgress(2500, luteal.targetMl);
  assert.equal(done.completed, true);
  assert.equal(done.pct, 100);

  const settings = normalizeWaterSettings({
    waterRemind: true,
    waterIntervalHours: 2,
    waterStartHour: 8,
    waterEndHour: 21,
  });
  const baseNow = new Date(2026, 4, 20, 12, 0).getTime();
  assert.equal(
    getHydrationReminderStatus({
      settings,
      completed: false,
      nowMs: baseNow,
      nowMinutes: 12 * 60,
      lastDrinkAt: baseNow - 3 * 3600 * 1000,
    }).due,
    true,
  );
  const notDue = getHydrationReminderStatus({
    settings,
    completed: false,
    nowMs: baseNow,
    nowMinutes: 12 * 60,
    lastDrinkAt: baseNow - 30 * 60 * 1000,
  });
  assert.equal(notDue.due, false);
  assert.equal(notDue.nextLabel, '13:30');

  assert.equal(
    getHydrationReminderStatus({
      settings,
      completed: true,
      nowMs: baseNow,
      nowMinutes: 12 * 60,
      lastDrinkAt: baseNow - 5 * 3600 * 1000,
    }).due,
    false,
  );

  const recent = buildRecentHydrationDays(
    {'2026-05-20': {waterMl: 1000}, '2026-05-19': {waterMl: 2500}},
    '2026-05-20',
    2500,
    7,
  );
  assert.equal(recent.length, 7);
  assert.equal(recent[6].isToday, true);
  assert.equal(recent[6].pct, 40);
  assert.equal(recent[5].pct, 100);

  const today = todayStr();
  const backupJson = makeBackup({
    periods: [],
    logs: {[today]: {waterMl: 1500}},
    settings: {...EMPTY.settings, waterRemind: true, waterIntervalHours: 3},
  });
  const restored = readBackup(backupJson);
  assert.ok(restored);
  assert.equal((restored.logs as Record<string, {waterMl?: number}>)[today]?.waterMl, 1500);
  assert.equal(restored.settings.waterRemind, true);
  assert.equal(restored.settings.waterIntervalHours, 3);
});

test('wellness normalizers, averages, and hydration streaks unlock tetes, botol, and samudra', () => {
  assert.equal(normalizeSleepHours(7.3), 7.5);
  assert.equal(normalizeSleepHours(20), 16);
  assert.equal(normalizeSleepHours(-2), null);
  assert.equal(normalizeSleepHours(null), null);
  assert.equal(normalizeEnergy(4), 4);
  assert.equal(normalizeEnergy(9), null);
  assert.equal(normalizePainLevel(0), 0);
  assert.equal(normalizePainLevel(5), 5);
  assert.equal(normalizePainLevel(6), null);
  assert.equal(normalizeColorMode('dark'), 'dark');
  assert.equal(normalizeColorMode('neon'), 'light');
  assert.equal(normalizeThemePalette('sage'), 'sage');
  assert.equal(normalizeThemePalette('rainbow'), 'lilac');

  assert.equal(hasWellnessLog({ sleepHours: 7 }), true);
  assert.equal(hasWellnessLog({ energy: 3 }), true);
  assert.equal(hasWellnessLog({ painLevel: 0 }), true);
  assert.equal(hasWellnessLog({ mood: 'senang' }), false);

  const days = Array.from({ length: 7 }, (_, i) => fromDay(toDay('2026-05-14') + i));
  const logs: Record<string, any> = {};
  for (const d of days) {
    logs[d] = { waterMl: 2500, sleepHours: 7.5, energy: 4, painLevel: 1 };
  }
  const data = {
    example: false,
    periods: [{ start: '2026-05-01', end: '2026-05-05' }],
    logs,
    settings: { ...EMPTY.settings },
  };
  const hs = computeHydrationStats(data);
  assert.equal(hs.waterGoalDays, 7);
  assert.equal(hs.waterStreak, 7);

  const u = unlocked(data);
  assert.ok(u.includes('tetes'));
  assert.ok(u.includes('botol'));
  assert.ok(u.includes('samudra'));

  const avg = computeWellnessAverages(logs, '2026-05-20', 7);
  assert.equal(avg.avgWaterMl, 2500);
  assert.equal(avg.avgSleep, 7.5);
  assert.equal(avg.avgEnergy, 4);
  assert.equal(avg.avgPain, 1);
  assert.equal(avg.sleepCount, 7);

  const p = progress(data);
  assert.equal(p.waterGoalDays, 7);
  assert.equal(p.waterStreak, 7);
  assert.equal(p.days, 7);

  const today = todayStr();
  const backupJson = makeBackup({
    periods: [],
    logs: { [today]: { sleepHours: 8, energy: 4, painLevel: 2, waterMl: 2000 } },
    settings: {
      ...EMPTY.settings,
      colorMode: 'dark',
      themePalette: 'rose',
      setupDone: true,
    },
  });
  const parsed = readBackup(backupJson);
  assert.ok(parsed);
  const parsedLog = (parsed.logs as Record<string, any>)[today];
  assert.equal(parsedLog.sleepHours, 8);
  assert.equal(parsedLog.energy, 4);
  assert.equal(parsedLog.painLevel, 2);
  assert.equal(parsed.settings.colorMode, 'dark');
  assert.equal(parsed.settings.themePalette, 'rose');
  assert.equal(parsed.settings.setupDone, true);

  const prof = profile(
    {
      example: false,
      periods: [{ start: '2026-05-01', end: '2026-05-05' }],
      logs: { '2026-05-20': { sleepHours: 7.5, energy: 4, painLevel: 1, waterMl: 1500 } },
      settings: { ...EMPTY.settings, name: 'Rina' },
    },
    '2026-05-20',
  );
  assert.ok(prof.includes('tidur'));
  assert.ok(prof.includes('energi'));
  assert.ok(prof.includes('nyeri'));
  assert.ok(prof.includes('air'));

  const rep = report(
    {
      example: false,
      periods: [{ start: '2026-05-01', end: '2026-05-05' }],
      logs: { '2026-05-20': { sleepHours: 7.5, energy: 4, painLevel: 1, waterMl: 1500 } },
      settings: { ...EMPTY.settings, name: 'Rina' },
    },
    '2026-05-20',
  );
  assert.ok(rep.includes('tidur'));
  assert.ok(rep.includes('energi'));
  assert.ok(rep.includes('nyeri'));
  assert.ok(rep.includes('air'));
});

test('fertileWindowForMonth computes fertile and ovulation days for month', () => {
  const emptyFw = fertileWindowForMonth([], EMPTY.settings, 2026, 5, '2026-05-10');
  assert.equal(emptyFw.fertileDays.length, 0);
  assert.ok(emptyFw.summaryLabel.includes('Catat haid'));

  const periods = [
    { start: '2026-03-01', end: '2026-03-05' },
    { start: '2026-03-29', end: '2026-04-02' },
    { start: '2026-04-26', end: '2026-04-30' },
  ];
  const fw = fertileWindowForMonth(periods, { ...EMPTY.settings, cycle: 28, manual: true }, 2026, 5, '2026-05-01');
  assert.ok(fw.fertileDays.length >= 4);
  assert.ok(fw.ovulationDays.length >= 1);
  assert.ok(fw.summaryLabel.includes('Prediksi subur:'));
  assert.ok(fw.summaryLabel.includes('Ovulasi'));
});

test('runTool handles wellness, hydration, atur_aplikasi, atur_profil, and confirmation-gated deletes', () => {
  const today = '2026-05-20';
  let data: any = {
    example: false,
    periods: [{ start: '2026-05-01', end: '2026-05-05' }],
    logs: {},
    settings: { ...EMPTY.settings },
  };

  // Daily wellness + incremental hydration
  const res1 = runTool(
    data,
    {
      id: 'c1',
      function: {
        name: 'catat_harian',
        arguments: JSON.stringify({
          tanggal: today,
          perasaan: 'senang',
          tidur_jam: 7.5,
          energi: 4,
          nyeri: 1,
          air_ml: 500,
          mode_air: 'tambah',
          catatan: 'Olahraga pagi',
        }),
      },
    },
    today,
  );
  assert.equal(res1.ok, true);
  assert.equal(res1.data.logs[today].sleepHours, 7.5);
  assert.equal(res1.data.logs[today].energy, 4);
  assert.equal(res1.data.logs[today].painLevel, 1);
  assert.equal(res1.data.logs[today].waterMl, 500);
  data = res1.data;

  // Incremental +250 ml then explicit set 1800 ml
  const res2 = runTool(
    data,
    {
      id: 'c2',
      function: {
        name: 'catat_harian',
        arguments: JSON.stringify({ tanggal: today, air_ml: 250, mode_air: 'tambah' }),
      },
    },
    today,
  );
  assert.equal(res2.data.logs[today].waterMl, 750);
  data = res2.data;

  const res3 = runTool(
    data,
    {
      id: 'c3',
      function: {
        name: 'catat_harian',
        arguments: JSON.stringify({ tanggal: today, air_ml: 1800, mode_air: 'set' }),
      },
    },
    today,
  );
  assert.equal(res3.data.logs[today].waterMl, 1800);
  data = res3.data;

  // atur_aplikasi updates settings, profilePatch, and navTab (palet_tema ignored)
  const resApp = runTool(
    data,
    {
      id: 'c4',
      function: {
        name: 'atur_aplikasi',
        arguments: JSON.stringify({
          nama: 'Nadia',
          mode_warna: 'dark',
          palet_tema: 'sage',
          panjang_siklus: 30,
          lama_haid: 6,
          pengingat_air: true,
          interval_air_jam: 2,
          buka_halaman: 'Kalender',
        }),
      },
    },
    today,
  ) as any;
  assert.equal(resApp.ok, true);
  assert.equal(resApp.data.settings.name, 'Nadia');
  assert.equal(resApp.data.settings.colorMode, 'dark');
  assert.equal(resApp.data.settings.themePalette, 'lilac');
  assert.equal(resApp.data.settings.cycle, 30);
  assert.equal(resApp.data.settings.period, 6);
  assert.equal(resApp.data.settings.waterRemind, true);
  assert.equal(resApp.data.settings.waterIntervalHours, 2);
  assert.deepEqual(resApp.profilePatch, { displayName: 'Nadia' });
  assert.equal(resApp.navTab, 'Kalender');
  data = resApp.data;

  // atur_profil updates bio & cycleGoal cleanly
  const resProf = runTool(
    data,
    {
      id: 'c5',
      function: {
        name: 'atur_profil',
        arguments: JSON.stringify({
          bio: 'Fokus tidur cukup bulan ini',
          tujuan_siklus: 'sehat',
        }),
      },
    },
    today,
  ) as any;
  assert.equal(resProf.ok, true);
  assert.deepEqual(resProf.profilePatch, {
    bio: 'Fokus tidur cukup bulan ini',
    cycleGoal: 'sehat',
  });

  // Destructive tools must return pendingAction WITHOUT mutating data
  const resDel = runTool(
    data,
    {
      id: 'c6',
      function: {
        name: 'hapus_haid',
        arguments: JSON.stringify({ tanggal: '2026-05-01' }),
      },
    },
    today,
  ) as any;
  assert.equal(resDel.ok, true);
  assert.equal(resDel.data.periods.length, 1);
  assert.equal(resDel.pendingAction?.type, 'hapus_haid');
  assert.equal(resDel.pendingAction?.status, 'pending');
  assert.equal(resDel.pendingAction?.payload?.tanggal, '2026-05-01');

  const resReset = runTool(
    data,
    {
      id: 'c7',
      function: {
        name: 'reset_data',
        arguments: JSON.stringify({ alasan: 'Mulai ulang' }),
      },
    },
    today,
  ) as any;
  assert.equal(resReset.ok, true);
  assert.equal(resReset.data.periods.length, 1);
  assert.equal(resReset.pendingAction?.type, 'reset_data');
  assert.equal(resReset.pendingAction?.status, 'pending');
});

test('connector engine builds valid OpenAPI, Gemini manifest, Claude MCP config, and dispatches JSON-RPC', async () => {
  const baseUrl = 'https://tide.example.com';
  const openApi = buildOpenApiSpec(baseUrl);
  assert.equal(openApi.openapi, '3.1.0');
  assert.equal(openApi.servers[0].url, baseUrl);
  assert.ok(openApi.paths['/api/connector/actions/get_cycle_summary']);
  assert.ok(openApi.paths['/api/connector/actions/log_daily_entry']);

  const gemini = buildGeminiManifest(baseUrl);
  assert.equal(gemini.openApiUrl, `${baseUrl}/api/connector/openapi.json`);
  assert.ok(gemini.functionDeclarations.length >= 6);

  const claudeCfg = buildClaudeMcpSnippet(baseUrl);
  assert.equal(claudeCfg.mcpServers.tide.url, `${baseUrl}/api/mcp`);

  const snap = sanitizeConnectorSnapshot({
    today: '2026-05-20',
    settings: { name: 'Nadia', cycle: 28, period: 5, pin: '1234' },
    periods: [{ start: '2026-05-01', end: '2026-05-05' }],
    logs: {
      '2026-05-20': { mood: 'senang', waterMl: 1200, invalidField: 'drop' },
      'bad-date': { mood: 'sedih' },
    },
  });
  assert.equal((snap.settings as any).pin, undefined);
  assert.equal(snap.logs['bad-date'], undefined);
  assert.equal(snap.logs['2026-05-20'].mood, 'senang');
  const sum = computeCycleSummary(snap);
  assert.equal(sum.predictedNextPeriod, '2026-05-29');

  const initRes = await handleMcpJsonRpc(
    { jsonrpc: '2.0', id: 1, method: 'initialize' },
    async () => ({ data: {} }),
  );
  assert.equal(initRes.status, 200);
  assert.equal((initRes.body?.result as any)?.serverInfo?.name, 'tide-connector');

  const listRes = await handleMcpJsonRpc(
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    async () => ({ data: {} }),
  );
  assert.ok(((listRes.body?.result as any)?.tools || []).length >= 6);

  const callRes = await handleMcpJsonRpc(
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_cycle_summary', arguments: {} } },
    async () => ({ data: sum }),
  );
  assert.equal((callRes.body?.result as any)?.isError, false);
  const text = (callRes.body?.result as any)?.content?.[0]?.text;
  assert.equal(JSON.parse(text).predictedNextPeriod, '2026-05-29');

  const badMethod = await handleMcpJsonRpc(
    { jsonrpc: '2.0', id: 4, method: 'unknown/op' },
    async () => ({ data: {} }),
  );
  assert.equal((badMethod.body?.error as any)?.code, -32601);
});

test('cleanAssistantOutput strips reasoning tags, raw tool JSON, and internal identifiers', () => {
  const messy = [
    '<think>User wants to log cramps today, calling catat_harian.</think>',
    '<tool_call>{"name":"catat_harian","arguments":{"tanggal":"2026-05-20"}}</tool_call>',
    '```json',
    '{"function":"cari_web","arguments":{"query":"nyeri haid"}}',
    '```',
    '{"tool_calls":[{"name":"atur_aplikasi"}]}',
    'Sudah aku catat kramnya ya. Gunakan kompres hangat dan cek `GROQ_API_KEY` atau `catat_harian`.',
  ].join('\n');

  const cleaned = cleanAssistantOutput(messy);
  assert.ok(!cleaned.includes('<think>'));
  assert.ok(!cleaned.includes('tool_call'));
  assert.ok(!cleaned.includes('catat_harian'));
  assert.ok(!cleaned.includes('GROQ_API_KEY'));
  assert.ok(!cleaned.includes('```'));
  assert.ok(cleaned.includes('Sudah aku catat kramnya ya.'));
  assert.ok(cleaned.includes('kompres hangat'));
  assert.equal(cleanAssistantOutput(''), '');
  assert.equal(cleanAssistantOutput('Aku dengar ceritamu, istirahat yang cukup ya.'), 'Aku dengar ceritamu, istirahat yang cukup ya.');
});

test('extended symptom tracking, TTC goal, calendarSync, structuredDoctorSummary, and backup work cleanly', () => {
  assert.equal(normalizeBbtTemp(36.74), 36.7);
  assert.equal(normalizeBbtTemp('36,85'), 36.9);
  assert.equal(normalizeBbtTemp(42), null);
  assert.equal(normalizeCervicalMucus('putih telur'), 'Putih telur');
  assert.equal(normalizeCervicalMucus('tidak ada'), null);
  assert.deepEqual(normalizeMeds(['Asam folat', 'asam folat', '  Vitamin D  ']), ['Asam folat', 'Vitamin D']);
  assert.equal(normalizeExercise('yoga'), 'Yoga');
  assert.equal(normalizeExercise('balet'), null);
  assert.equal(normalizeCycleGoal('hamil'), 'hamil');
  assert.equal(normalizeCycleGoal('random'), 'pantau');
  assert.equal(isTtcGoal('hamil'), true);
  assert.equal(isTtcGoal('pantau'), false);

  assert.equal(hasWellnessLog({ bbtTemp: 36.6 }), true);
  assert.equal(hasWellnessLog({ cervicalMucus: 'Krim' }), true);
  assert.equal(hasWellnessLog({ meds: ['Magnesium'] }), true);
  assert.equal(hasWellnessLog({ exercise: 'Jalan kaki' }), true);

  const today = '2026-05-20';
  const logs: Record<string, any> = {
    '2026-05-19': {
      mood: 'senang',
      bbtTemp: 36.5,
      cervicalMucus: 'Putih telur',
      meds: ['Asam folat'],
      exercise: 'Yoga',
    },
    '2026-05-20': {
      mood: 'biasa',
      bbtTemp: 36.7,
      cervicalMucus: 'Berair',
      meds: ['Asam folat', 'Vitamin D'],
      exercise: 'Jalan kaki',
      symptoms: ['Lelah'],
    },
  };
  const avg = computeWellnessAverages(logs, today, 7);
  assert.equal(avg.avgBbt, 36.6);
  assert.equal(avg.bbtCount, 2);

  const sample = {
    example: false,
    periods: [{ start: '2026-05-01', end: '2026-05-05' }],
    logs,
    settings: { ...EMPTY.settings, name: 'Tari', cycleGoal: 'hamil', cycle: 28, period: 5 },
  };
  const backupJson = makeBackup(sample);
  const parsed = readBackup(backupJson);
  assert.ok(parsed);
  assert.equal(parsed.settings.cycleGoal, 'hamil');
  const parsedToday = (parsed.logs as Record<string, any>)[today];
  assert.equal(parsedToday.bbtTemp, 36.7);
  assert.equal(parsedToday.cervicalMucus, 'Berair');
  assert.deepEqual(parsedToday.meds, ['Asam folat', 'Vitamin D']);
  assert.equal(parsedToday.exercise, 'Jalan kaki');

  const events = buildCycleCalendarEvents(sample.periods, sample.settings, today, 2);
  assert.ok(events.length >= 3);
  const nextPeriod = events.find((e) => e.kind === 'period');
  assert.ok(nextPeriod);
  assert.equal(nextPeriod.startDate, '2026-05-29');
  const ics = buildCycleIcs(sample.periods, sample.settings, today, 2);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20260529'));
  const gcalUrl = buildGoogleCalendarUrl(nextPeriod);
  assert.ok(gcalUrl.startsWith('https://calendar.google.com/calendar/render?'));
  assert.ok(gcalUrl.includes('20260529'));

  const doctor = structuredDoctorSummary(sample, today);
  assert.equal(doctor.patientName, 'Tari');
  assert.equal(doctor.recentPeriods.length, 1);
  assert.equal(doctor.periodCount6m, 1);
  assert.equal(doctor.wellness.avgBbt, 36.6);
  assert.equal(doctor.topMeds[0].name, 'Asam folat');
  assert.equal(doctor.topMeds[0].count, 2);
  assert.ok(Array.isArray(doctor.moodBreakdown));
  assert.ok(Array.isArray(doctor.flowBreakdown));
  assert.ok(report(sample, today, 'Apakah perlu cek hormon?').includes('Apakah perlu cek hormon?'));

  const toolRes = runTool(
    sample,
    {
      id: 'c_ext',
      function: {
        name: 'catat_harian',
        arguments: JSON.stringify({
          tanggal: today,
          suhu_bbt: 36.8,
          cairan_serviks: 'Putih telur',
          obat: ['Zat besi'],
          olahraga: 'Yoga',
        }),
      },
    },
    today,
  );
  assert.equal(toolRes.ok, true);
  assert.equal(toolRes.data.logs[today].bbtTemp, 36.8);
  assert.equal(toolRes.data.logs[today].cervicalMucus, 'Putih telur');
  assert.equal(toolRes.data.logs[today].exercise, 'Yoga');
  assert.ok(toolRes.data.logs[today].meds.includes('Zat besi'));

  const goalTool = runTool(
    sample,
    {
      id: 'c_goal',
      function: {
        name: 'atur_aplikasi',
        arguments: JSON.stringify({ tujuan_siklus: 'hormon' }),
      },
    },
    today,
  ) as any;
  assert.equal(goalTool.ok, true);
  assert.equal(goalTool.data.settings.cycleGoal, 'hormon');
  assert.equal(goalTool.profilePatch?.cycleGoal, 'hormon');
});

test('mergeOnLogin merges local guest entries into cloud state without duplicating nearby periods', () => {
  const remote = {
    owner: 'uid_a',
    example: false,
    periods: [{ start: '2026-05-01', end: '2026-05-05' }],
    logs: { '2026-05-01': { mood: 'biasa', waterMl: 1000 } },
    settings: { ...EMPTY.settings, name: 'Tari', cycleGoal: 'pantau' },
  };
  const localGuest = {
    example: false,
    periods: [
      { start: '2026-05-02', end: '2026-05-06' }, // within 10 days -> skip duplicate
      { start: '2026-06-01', end: '2026-06-05' }, // distinct period -> keep
    ],
    logs: {
      '2026-05-01': { mood: 'senang', waterMl: 1500 },
      '2026-06-01': { mood: 'tenang', bbtTemp: 36.6 },
    },
    settings: { ...EMPTY.settings, name: 'Tari', cycleGoal: 'hamil' },
  };
  const merged = mergeOnLogin(localGuest, remote, 'uid_a');
  assert.equal(merged.owner, 'uid_a');
  assert.equal(merged.periods.length, 2);
  assert.equal(merged.periods[0].start, '2026-05-01');
  assert.equal(merged.periods[1].start, '2026-06-01');
  assert.equal(merged.logs['2026-05-01'].waterMl, 1500);
  assert.equal(merged.logs['2026-06-01'].bbtTemp, 36.6);
  assert.equal(merged.settings.cycleGoal, 'hamil');

  // Different owner's local data must not leak into the newly signed-in account
  const otherUserLocal = { ...localGuest, owner: 'uid_other' };
  const isolated = mergeOnLogin(otherUserLocal, remote, 'uid_a');
  assert.equal(isolated.periods.length, 1);
  assert.equal(isolated.settings.cycleGoal, 'pantau');

  // Example data must not overwrite cloud data
  const exampleLocal = { ...localGuest, example: true };
  const safeFromExample = mergeOnLogin(exampleLocal, remote, 'uid_a');
  assert.equal(safeFromExample.periods.length, 1);
});






test('pengingat haid yang diatur lewat AI tidak hilang saat cadangan dipulihkan', () => {
  const restore = (remindDays: unknown) =>
    readBackup(JSON.stringify({app: 'tide', periods: [], logs: {}, settings: {remindDays}}))!.settings.remindDays;
  for (let d = 0; d <= 7; d++) assert.equal(restore(d), d);
  assert.equal(restore(30), 7);
  assert.equal(restore(-1), 0);
  assert.equal(restore('2'), 0);
  assert.equal(restore(undefined), 0);
});
