import { toDay, fromDay, summary } from './cycle';
import { getHydrationGoal } from './hydration';
import { unlocked } from './achievements';
import { isTtcGoal } from './wellness';

export const firstName = (data) => (data.settings.name || '').trim().split(/\s+/)[0] || '';

export function greetLine(hour = new Date().getHours()) {
  const q = hour >= 4 && hour < 11 ? 'Gimana tidurmu' : hour >= 11 && hour < 15 ? 'Sudah makan siang'
    : hour >= 15 && hour < 18 ? 'Gimana harimu' : 'Sudah siap istirahat';
  return `${q},`;
}

export function question(name, hour = new Date().getHours()) {
  const q = hour >= 4 && hour < 11 ? 'Gimana tidurmu' : hour >= 11 && hour < 15 ? 'Sudah makan siang'
    : hour >= 15 && hour < 18 ? 'Gimana harimu' : 'Sudah siap istirahat';
  return name ? `${q}, ${name}?` : `${q}?`;
}

// Saran cadangan dari catatan di perangkat: dipakai tanpa akun, tanpa izin, atau saat server mati.
const SYMPTOM = { Kram: 'Kompres hangat bisa bantu kramnya.', 'Sakit kepala': 'Minum air dan jauhkan layar sebentar.', Lelah: 'Capek itu wajar. Istirahat dulu, ya.', Kembung: 'Coba jalan santai sebentar.' };
const MOOD = { sedih: 'Tidak apa-apa sedih. Pelan-pelan saja.', kesal: 'Tarik napas dulu. Kesalmu boleh diceritakan.', senang: 'Senang dengarnya. Nikmati harimu!' };
const PHASE = {
  haid: 'Tubuhmu sedang bekerja. Lembutlah pada diri sendiri.', folikular: 'Energimu biasanya mulai naik. Cocok untuk mulai sesuatu.',
  subur: 'Kamu mungkin sedang berenergi. Manfaatkan dengan baik.', luteal: 'Kalau mood naik turun, itu bisa wajar. Beri dirimu jeda.',
  telat: 'Siklus bisa bergeser. Kalau sering telat, periksa ke dokter.', empty: 'Catat haidmu supaya saranku lebih pas.',
};
const PHASE_TTC = {
  haid: 'Mulai siklus baru—saat baik menyiapkan catatan BBT & cairan serviks bulan ini.',
  folikular: 'Menjelang masa subur. Rutin ukur BBT pagi & perhatikan cairan serviks.',
  subur: 'Masa subur tiba—peluang kehamilan sedang tinggi hari ini.',
  luteal: 'Pasca-ovulasi: jaga istirahat, asupan folat, dan pantau suhu BBT.',
  telat: 'Haid terlambat—bila perlu, lakukan tes kehamilan di pagi hari.',
  empty: 'Catat hari pertama haid untuk memetakan masa subur & ovulasi.',
};

export function localTip(data, today, extraGoal) {
  const log = (!data.example && data.logs[today]) || {};
  const ttc = isTtcGoal(data?.settings?.cycleGoal || extraGoal);
  const phase = summary(data.periods, today, data.settings).phase;
  if (ttc && (phase === 'subur' || phase === 'telat')) {
    return PHASE_TTC[phase];
  }
  return SYMPTOM[(log.symptoms || []).find((s) => SYMPTOM[s])] || MOOD[log.mood] || (ttc ? PHASE_TTC[phase] : PHASE[phase]);
}

// Ringkasan lengkap status aplikasi untuk AI Binar (tanpa kredensial sensitif).
export function profile(data, today, extra = {}) {
  if (!data) return '';
  const settings = data.settings || {};
  const out = [];

  if (data.example) {
    out.push('mode: data contoh');
  } else {
    const s = summary(data.periods, today, settings);
    if (s.empty) {
      out.push(`siklus belum dimulai (setelan default siklus ${s.cycle} hr, haid ${s.period} hr)`);
    } else {
      const periodDates = s.list.slice(-3).map((p) => `${p.start}${p.end ? `..${p.end}` : '..berlangsung'}`).join(', ');
      out.push(
        `hari ke-${s.cycleDay} dari siklus ${s.cycle} hr (haid ${s.period} hr), fase ${s.phase}${s.ongoing ? ' (sedang berlangsung)' : ''}, perkiraan haid berikutnya ${s.next}, ovulasi ${s.ovulation}, riwayat terakhir [${periodDates}]`,
      );
    }

    const goal = getHydrationGoal(s.empty ? 'empty' : s.phase);
    const todayWater = Number(data.logs?.[today]?.waterMl || 0);
    out.push(`hidrasi hari ini ${todayWater}/${goal.targetMl} ml`);

    for (let i = 0; i < 7; i++) {
      const d = fromDay(toDay(today) - i), l = data.logs?.[d];
      const bits = l ? [
        l.mood,
        l.flow && `darah ${l.flow}`,
        ...(l.symptoms || []),
        l.bbtTemp > 0 && `BBT ${l.bbtTemp}°C`,
        l.cervicalMucus && `cairan ${l.cervicalMucus}`,
        Array.isArray(l.meds) && l.meds.length > 0 && `obat ${l.meds.join('+')}`,
        l.exercise && `olahraga ${l.exercise}`,
        l.sleepHours > 0 && `tidur ${l.sleepHours} jam`,
        l.energy >= 1 && `energi ${l.energy}/5`,
        typeof l.painLevel === 'number' && l.painLevel > 0 && `nyeri ${l.painLevel}/5`,
        l.waterMl > 0 && `air ${l.waterMl} ml`,
        l.sticker && `stiker ${l.sticker}`,
      ].filter(Boolean) : [];
      if (bits.length) out.push(`${i ? d : 'hari ini'}: ${bits.join(', ')}`);
    }
  }

  const modeLabel = settings.colorMode === 'dark' ? 'gelap' : 'terang';
  const palette = settings.themePalette || 'lilac';
  const waterRem = settings.waterRemind ? `tiap ${settings.waterIntervalHours || 2} jam` : 'mati';
  const activeGoal = settings.cycleGoal || extra.cycleGoal;
  out.push(
    `pengaturan: mode ${modeLabel}, palet ${palette}, mode siklus ${settings.manual ? 'manual' : 'otomatis'} (${settings.cycle || 28}/${settings.period || 5} hr), pengingat haid H-${settings.remindDays || 0}, pengingat air ${waterRem}${activeGoal ? `, tujuan ${activeGoal}` : ''}`,
  );

  const unlockedCount = unlocked(data).length;
  const profBits = [
    activeGoal && `tujuan ${activeGoal}`,
    extra.bio && `bio "${String(extra.bio).slice(0, 60)}"`,
    `${unlockedCount} stiker terbuka`,
  ].filter(Boolean);
  if (profBits.length) out.push(`profil: ${profBits.join(', ')}`);

  return out.join('; ');
}
