import { toDay, fromDay, fmt, addStart, setEnd, type Period } from './cycle';
import type { AppSettings } from './backup';
import type { HealthLog } from './insights';
import { unlocked, unlockedBgEffects } from './achievements';
import { clampWaterMl } from './hydration';
import {
  normalizeBbtTemp,
  normalizeCervicalMucus,
  normalizeColorMode,
  normalizeEnergy,
  normalizeExercise,
  normalizeMeds,
  normalizePainLevel,
  normalizeSleepHours,
} from './wellness';

const MOOD = ['senang', 'biasa', 'sedih', 'kesal'];
const FLOW = ['Flek', 'Sedikit', 'Sedang', 'Banyak'];
const SYM = ['Kram', 'Sakit kepala', 'Kembung', 'Jerawat', 'Lelah', 'Nyeri payudara'];
const TABS = ['Beranda', 'Komunitas', 'Curhat', 'Kalender', 'Riwayat', 'Atur'];
const GOALS = ['pantau', 'hamil', 'sehat', 'hormon', 'promil', 'seimbang', 'kesehatan'];

export interface ToolData {
  periods: Period[];
  logs?: Record<string, HealthLog>;
  settings?: Partial<AppSettings>;
}

export interface ToolCall {
  id?: string;
  function?: {name?: string; arguments?: unknown};
}

export interface ProfilePatch {
  displayName?: string;
  cycleGoal?: string;
  bio?: string;
  bgEffect?: string;
  favoriteSticker?: string;
}

export interface PendingAction {
  id: string;
  type: 'hapus_haid' | 'reset_data';
  label: string;
  payload: {tanggal?: string; alasan?: string};
  status: 'pending';
}

export interface ToolResult<T extends ToolData = ToolData> {
  data: T & ToolData;
  ok: boolean;
  text: string;
  profilePatch?: ProfilePatch;
  navTab?: string;
  pendingAction?: PendingAction;
}

const validDate = (s: any, today: string): boolean =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  fromDay(toDay(s)) === s &&
  toDay(s) <= toDay(today);

// Argumen dari AI dianggap belum tentu benar: semua diperiksa sebelum disimpan.
export function runTool<T extends ToolData>(data: T, call: ToolCall | null | undefined, today: string): ToolResult<T> {
  const fail = (why: string) => ({ data, ok: false, text: `Gagal: ${why}` });
  // Bentuk argumen dari AI tidak bisa dipercaya, jadi sengaja `any` dan diperiksa satu per satu.
  let a: any;
  try {
    a = typeof call?.function?.arguments === 'string'
      ? JSON.parse(call.function.arguments)
      : call?.function?.arguments;
  } catch {
    return fail('pesan belum bisa diproses. Coba ulangi dengan kalimat lebih jelas.');
  }
  if (!a || typeof a !== 'object') return fail('belum ada informasi yang bisa disimpan.');

  const name = call?.function?.name;

  if (name === 'mulai_haid' || name === 'selesai_haid') {
    if (!validDate(a.tanggal, today)) return fail('tanggal tidak valid.');
    const r = (name === 'mulai_haid' ? addStart : setEnd)(data.periods, a.tanggal, today, data.settings);
    if (r.error) return fail(r.error);
    return {
      data: { ...data, periods: r.periods! },
      ok: true,
      text: `Haid ${name === 'mulai_haid' ? 'mulai' : 'selesai'} ${fmt(a.tanggal)}`,
    };
  }

  if (name === 'catat_harian') {
    if (!validDate(a.tanggal, today)) return fail('tanggal tidak valid.');
    const old: HealthLog = data.logs?.[a.tanggal] || {};
    const log: HealthLog = { ...old };
    const saved: string[] = [];

    if (MOOD.includes(a.perasaan)) {
      log.mood = a.perasaan;
      saved.push(a.perasaan);
    }
    if (FLOW.includes(a.volume)) {
      log.flow = a.volume;
      saved.push(`darah ${a.volume.toLowerCase()}`);
    }
    const sym = Array.isArray(a.keluhan) ? a.keluhan.filter((x: string) => SYM.includes(x)) : [];
    if (sym.length) {
      log.symptoms = [...new Set([...(old.symptoms || []), ...sym])];
      saved.push(...sym);
    }
    if (a.suhu_bbt !== undefined && a.suhu_bbt !== null) {
      const bbt = normalizeBbtTemp(a.suhu_bbt);
      if (bbt !== null) {
        log.bbtTemp = bbt;
        saved.push(`BBT ${bbt}°C`);
      }
    }
    if (a.cairan_serviks !== undefined && a.cairan_serviks !== null) {
      const cm = normalizeCervicalMucus(a.cairan_serviks);
      if (cm !== null) {
        log.cervicalMucus = cm;
        saved.push(`cairan ${cm.toLowerCase()}`);
      }
    }
    if (Array.isArray(a.obat) && a.obat.length > 0) {
      const meds = normalizeMeds([...(old.meds || []), ...a.obat]);
      if (meds.length > 0) {
        log.meds = meds;
        saved.push(...normalizeMeds(a.obat));
      }
    }
    if (a.olahraga !== undefined && a.olahraga !== null) {
      const ex = normalizeExercise(a.olahraga);
      if (ex !== null) {
        log.exercise = ex;
        saved.push(`olahraga ${ex.toLowerCase()}`);
      }
    }
    if (a.tidur_jam !== undefined && a.tidur_jam !== null) {
      const sh = normalizeSleepHours(a.tidur_jam);
      if (sh !== null) {
        log.sleepHours = sh;
        saved.push(`tidur ${sh} jam`);
      }
    }
    if (a.energi !== undefined && a.energi !== null) {
      const en = normalizeEnergy(a.energi);
      if (en !== null) {
        log.energy = en;
        saved.push(`energi ${en}/5`);
      }
    }
    if (a.nyeri !== undefined && a.nyeri !== null) {
      const pn = normalizePainLevel(a.nyeri);
      if (pn !== null) {
        log.painLevel = pn;
        saved.push(`nyeri ${pn}/5`);
      }
    }
    if (a.air_ml !== undefined && a.air_ml !== null && Number.isFinite(Number(a.air_ml))) {
      const rawMl = Math.round(Number(a.air_ml));
      if (rawMl > 0 || a.mode_air === 'set') {
        const nextMl = a.mode_air === 'set'
          ? clampWaterMl(rawMl)
          : clampWaterMl(Number(old.waterMl || 0) + Math.max(0, rawMl));
        if (nextMl > 0) log.waterMl = nextMl;
        else delete log.waterMl;
        saved.push(
          a.mode_air === 'set'
            ? `air ${nextMl} ml`
            : `air +${Math.max(0, rawMl)} ml (${nextMl} ml)`,
        );
      }
    }

    const wantsSticker = typeof a.stiker === 'string' && a.stiker;
    const locked = wantsSticker && !unlocked(data).includes(a.stiker);
    if (wantsSticker && !locked) {
      log.sticker = a.stiker;
      saved.push(`stiker ${a.stiker}`);
    }
    if (typeof a.catatan === 'string' && a.catatan.trim()) {
      log.note = [old.note, a.catatan.trim()].filter(Boolean).join('\n').slice(0, 500);
      saved.push('catatan');
    }
    if (!saved.length) {
      return fail(locked ? 'stiker itu belum terbuka. Selesaikan misinya dulu.' : 'tidak ada yang bisa disimpan.');
    }
    return {
      data: { ...data, logs: { ...(data.logs || {}), [a.tanggal]: log } },
      ok: true,
      text: `${fmt(a.tanggal)}: ${saved.join(', ')}${locked ? ' (stiker belum terbuka)' : ''}`,
    };
  }

  if (name === 'atur_aplikasi') {
    const nextSettings: Partial<AppSettings> = { ...(data.settings || {}) };
    const changed: string[] = [];
    let profilePatch: ProfilePatch | null = null;
    let navTab: string | null = null;

    if (typeof a.nama === 'string' && a.nama.trim()) {
      const cleanName = a.nama.replace(/\s+/g, ' ').trim().slice(0, 30);
      if (cleanName) {
        nextSettings.name = cleanName;
        profilePatch = { ...(profilePatch || {}), displayName: cleanName };
        changed.push(`nama ${cleanName}`);
      }
    }
    if (a.mode_warna === 'light' || a.mode_warna === 'dark') {
      nextSettings.colorMode = normalizeColorMode(a.mode_warna);
      changed.push(`mode ${nextSettings.colorMode === 'dark' ? 'gelap' : 'terang'}`);
    }
    if (a.mode_manual !== undefined && typeof a.mode_manual === 'boolean') {
      nextSettings.manual = a.mode_manual;
      changed.push(`siklus ${a.mode_manual ? 'manual' : 'otomatis'}`);
    }
    if (a.panjang_siklus !== undefined && Number.isFinite(Number(a.panjang_siklus))) {
      const cyc = Math.min(45, Math.max(20, Math.round(Number(a.panjang_siklus))));
      nextSettings.cycle = cyc;
      changed.push(`siklus ${cyc} hari`);
    }
    if (a.lama_haid !== undefined && Number.isFinite(Number(a.lama_haid))) {
      const per = Math.min(10, Math.max(2, Math.round(Number(a.lama_haid))));
      nextSettings.period = per;
      changed.push(`haid ${per} hari`);
    }
    if (typeof a.tujuan_siklus === 'string' && GOALS.includes(a.tujuan_siklus)) {
      nextSettings.cycleGoal = a.tujuan_siklus;
      profilePatch = { ...(profilePatch || {}), cycleGoal: a.tujuan_siklus };
      changed.push(`tujuan ${a.tujuan_siklus}`);
    }
    if (a.pengingat_haid_hari !== undefined && Number.isFinite(Number(a.pengingat_haid_hari))) {
      const rem = Math.min(7, Math.max(0, Math.round(Number(a.pengingat_haid_hari))));
      nextSettings.remindDays = rem;
      changed.push(rem === 0 ? 'pengingat haid mati' : `pengingat haid H-${rem}`);
    }
    if (typeof a.pengingat_air === 'boolean') {
      nextSettings.waterRemind = a.pengingat_air;
      changed.push(a.pengingat_air ? 'pengingat air aktif' : 'pengingat air mati');
    }
    if (a.interval_air_jam !== undefined && Number.isFinite(Number(a.interval_air_jam))) {
      const hrs = Math.min(4, Math.max(1, Math.round(Number(a.interval_air_jam))));
      nextSettings.waterRemind = true;
      nextSettings.waterIntervalHours = hrs;
      changed.push(`interval air ${hrs} jam`);
    }
    if (typeof a.buka_halaman === 'string' && TABS.includes(a.buka_halaman)) {
      navTab = a.buka_halaman;
      changed.push(`buka ${a.buka_halaman}`);
    }

    if (!changed.length) return fail('tidak ada pengaturan yang diubah.');
    return {
      data: { ...data, settings: nextSettings },
      ok: true,
      text: `Pengaturan: ${changed.join(', ')}`,
      ...(profilePatch ? { profilePatch } : {}),
      ...(navTab ? { navTab } : {}),
    };
  }

  if (name === 'atur_profil') {
    const patch: ProfilePatch = {};
    const changed: string[] = [];
    if (typeof a.bio === 'string') {
      patch.bio = a.bio.replace(/\s+/g, ' ').trim().slice(0, 160);
      changed.push('bio');
    }
    if (typeof a.tujuan_siklus === 'string' && GOALS.includes(a.tujuan_siklus)) {
      patch.cycleGoal = a.tujuan_siklus;
      changed.push(`tujuan ${a.tujuan_siklus}`);
    }
    if (typeof a.efek_latar === 'string' && a.efek_latar) {
      const unlockedBgs = unlockedBgEffects(data);
      if (unlockedBgs.includes(a.efek_latar)) {
        patch.bgEffect = a.efek_latar;
        changed.push(`latar ${a.efek_latar}`);
      }
    }
    if (typeof a.stiker_favorit === 'string' && a.stiker_favorit) {
      if (unlocked(data).includes(a.stiker_favorit)) {
        patch.favoriteSticker = a.stiker_favorit;
        changed.push(`stiker ${a.stiker_favorit}`);
      }
    }
    if (!changed.length) return fail('tidak ada info profil yang valid untuk diperbarui.');
    return {
      data,
      ok: true,
      text: `Profil: ${changed.join(', ')}`,
      profilePatch: patch,
    };
  }

  if (name === 'hapus_haid') {
    if (!validDate(a.tanggal, today)) return fail('tanggal haid tidak valid.');
    const exists = (data.periods || []).some((p) => p.start === a.tanggal);
    if (!exists) return fail(`tidak ditemukan catatan haid mulai ${fmt(a.tanggal)}.`);
    const actionId = call!.id || `hapus-${a.tanggal}-${Date.now()}`;
    return {
      data,
      ok: true,
      text: `Menunggu konfirmasi hapus haid mulai ${fmt(a.tanggal)}.`,
      pendingAction: {
        id: actionId,
        type: 'hapus_haid' as const,
        label: `Hapus catatan haid mulai ${fmt(a.tanggal)} ${a.tanggal.slice(0, 4)}?`,
        payload: { tanggal: a.tanggal },
        status: 'pending' as const,
      },
    };
  }

  if (name === 'reset_data') {
    const actionId = call!.id || `reset-${Date.now()}`;
    return {
      data,
      ok: true,
      text: 'Menunggu konfirmasi reset semua data.',
      pendingAction: {
        id: actionId,
        type: 'reset_data' as const,
        label: 'Hapus seluruh data siklus & jurnal di perangkat ini?',
        payload: { alasan: typeof a.alasan === 'string' ? a.alasan.slice(0, 120) : '' },
        status: 'pending' as const,
      },
    };
  }

  return fail('perintah ini belum didukung.');
}
