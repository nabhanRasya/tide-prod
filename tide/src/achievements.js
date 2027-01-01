import { toDay } from './cycle';
import { computeHydrationStats, hasWellnessLog } from './wellness';

// Satu misi membuka satu stiker. Semua dihitung dari catatan, jadi ikut tersimpan di cadangan dan sinkron.
export const GROUPS = ['Konsisten', 'Beruntun', 'Hidrasi', 'Siklus', 'Kenali diri'];
const LIST = [
  ['mulai', 0, 'Langkah pertama', 'Catat 1 hari', 'days', 1, 'hati'],
  ['tiga', 0, 'Tiga hari', 'Catat 3 hari', 'days', 3, 'bunga'],
  ['rajin', 0, 'Rajin', 'Catat 7 hari', 'days', 7, 'bintang'],
  ['duaminggu', 0, 'Makin akrab', 'Catat 14 hari', 'days', 14, 'teh'],
  ['sebulan', 0, 'Sebulan setia', 'Catat 30 hari', 'days', 30, 'mahkota'],
  ['duabulan', 0, 'Permata catatan', 'Catat 60 hari', 'days', 60, 'permata'],
  ['api', 1, 'Pagi cerah', '3 hari beruntun', 'streak', 3, 'matahari'],
  ['seminggu', 1, 'Seminggu penuh', '7 hari beruntun', 'streak', 7, 'pelangi'],
  ['meluncur', 1, 'Meluncur terus', '14 hari beruntun', 'streak', 14, 'roket'],
  ['air1', 2, 'Segar pertama', 'Capai target air 1 hari', 'waterGoalDays', 1, 'tetes'],
  ['air3', 2, 'Hidrasi rutin', 'Capai target air 3 hari beruntun', 'waterStreak', 3, 'botol'],
  ['air7', 2, 'Pekan segar', 'Capai target air 7 hari beruntun', 'waterStreak', 7, 'samudra'],
  ['haid', 3, 'Haid pertama', 'Catat 1 haid', 'periods', 1, 'kompres'],
  ['siklus', 3, 'Kenal siklus', 'Catat 3 haid', 'periods', 3, 'tidur'],
  ['ahli', 3, 'Ahli siklus', 'Catat 6 haid', 'periods', 6, 'stroberi'],
  ['tuntas', 3, 'Sampai tuntas', 'Tandai selesai 3 haid', 'ended', 3, 'cokelat'],
  ['volume', 3, 'Teliti', 'Catat volume darah 3 hari', 'flow', 3, 'daun'],
  ['rasa', 4, 'Peka rasa', 'Catat perasaan 5 hari', 'moods', 5, 'kucing'],
  ['warna', 4, 'Warna-warni hati', 'Pernah pilih 4 perasaan berbeda', 'kinds', 4, 'balon'],
  ['tubuh', 4, 'Dengar tubuh', 'Catat keluhan 5 hari', 'symptoms', 5, 'awan'],
  ['diary', 4, 'Penulis diary', 'Tulis catatan 5 hari', 'notes', 5, 'buku'],
  ['kolektor', 4, 'Kolektor stiker', 'Pakai 5 stiker berbeda', 'used', 5, 'donat'],
];

export function progress(data) {
  const logs = data.example ? {} : (data.logs || {});
  const periods = data.example ? [] : (data.periods || []);
  const days = [];
  const moodKinds = new Set();
  const usedStickers = new Set();
  let flow = 0;
  let moods = 0;
  let symptoms = 0;
  let notes = 0;

  for (const d in logs) {
    const l = logs[d];
    if (!l) continue;
    if (l.sticker) usedStickers.add(l.sticker);
    const hasMood = !!l.mood;
    const hasFlow = !!l.flow;
    const hasSymptoms = !!(l.symptoms && l.symptoms.length);
    const hasNote = !!(l.note && l.note.trim());
    const hasWellness = hasWellnessLog(l);
    if (hasFlow) flow += 1;
    if (hasMood) {
      moods += 1;
      moodKinds.add(l.mood);
    }
    if (hasSymptoms) symptoms += 1;
    if (hasNote) notes += 1;
    if (hasMood || hasFlow || hasSymptoms || l.note || hasWellness) {
      days.push(toDay(d));
    }
  }

  days.sort((a, b) => a - b);
  let streak = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i && days[i] - days[i - 1] === 1 ? run + 1 : 1;
    if (run > streak) streak = run;
  }

  let ended = 0;
  for (let i = 0; i < periods.length; i++) {
    if (periods[i] && periods[i].end) ended += 1;
  }

  const { waterGoalDays, waterStreak } = computeHydrationStats(data);

  return {
    days: days.length,
    streak,
    waterGoalDays,
    waterStreak,
    periods: periods.length,
    ended,
    flow,
    moods,
    kinds: moodKinds.size,
    symptoms,
    notes,
    used: usedStickers.size,
  };
}

export function missions(data) {
  const p = progress(data);
  return LIST.map(([id, group, name, how, key, target, art]) =>
    ({ id, group: GROUPS[group], name, how, target, art, value: Math.min(p[key], target), got: p[key] >= target }));
}

export const unlocked = (data) => missions(data).filter((m) => m.got).map((m) => m.art);

export const BG_EFFECTS = [
  {
    id: 'classic',
    name: 'Gradien Klasik',
    desc: 'Tampilan lembut bawaan Tide',
    how: 'Tersedia sejak awal',
    actionTab: null,
  },
  {
    id: 'twinkle',
    name: 'Taburan Bintang',
    desc: 'Bintang berkelip halus di atas profil',
    how: 'Selesaikan minimal 1 misi catatan',
    actionTab: 'Beranda',
  },
  {
    id: 'aurora',
    name: 'Cahaya Aurora',
    desc: 'Gelombang cahaya pastel lembut bergerak',
    how: 'Buat 1 utas pertama di Komunitas',
    actionTab: 'Komunitas',
  },
  {
    id: 'blossom',
    name: 'Kelopak Sakura',
    desc: 'Kelopak bunga pastel melayang lembut',
    how: 'Bagikan aplikasi Tide ke teman',
    actionTab: 'share_app',
  },
  {
    id: 'lunar',
    name: 'Orbit Bulan',
    desc: 'Cincin orbit & cahaya bulan bercahaya',
    how: 'Coba Curhat Binar, Cek Fakta AI, atau Analisis',
    actionTab: 'Curhat',
  },
  {
    id: 'prism',
    name: 'Pelangi Kristal',
    desc: 'Kilau cahaya prisma yang berkilauan',
    how: 'Buka 8+ stiker dari misi harian',
    actionTab: 'Beranda',
  },
];

export function profileBgMissions(data, stickerCountOverride) {
  const s = (data && data.settings) || {};
  const stickerCount =
    typeof stickerCountOverride === 'number'
      ? stickerCountOverride
      : unlocked(data || {}).length;
  const check = {
    classic: true,
    twinkle: stickerCount >= 1,
    aurora: Boolean(s.didPost),
    blossom: Boolean(s.didShareApp),
    lunar: Boolean(s.didAi),
    prism: Boolean(s.didShareCard) || stickerCount >= 8,
  };
  return BG_EFFECTS.map((item) => ({
    ...item,
    got: Boolean(check[item.id]),
  }));
}

export function unlockedBgEffects(data, stickerCountOverride) {
  return profileBgMissions(data, stickerCountOverride)
    .filter((item) => item.got)
    .map((item) => item.id);
}

