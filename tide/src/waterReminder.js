import AsyncStorage from '@react-native-async-storage/async-storage';
import { summary } from './cycle';
import {
  computeHydrationProgress,
  getHydrationGoal,
  getHydrationReminderStatus,
  normalizeWaterSettings,
  WATER_GLASS_ML,
} from './hydration';

const COOLDOWN_KEY = 'tide_water_last_notif_at_v1';

// Cek tiap menit; logikanya sama dengan pengingat air di versi web.
export function startWaterReminder(read, notify) {
  const check = async () => {
    const { data, today } = read();
    if (!data) return;
    const ws = normalizeWaterSettings(data.settings);
    if (!ws.waterRemind) return;
    const goal = getHydrationGoal(summary(data.periods, today, data.settings).phase);
    const progress = computeHydrationProgress(data.logs?.[today]?.waterMl, goal.targetMl);
    const stored = await Promise.all(
      ['tide_water_last_drink_at_v1', 'tide_water_snooze_until_v1', COOLDOWN_KEY].map((k) => AsyncStorage.getItem(k)),
    );
    const [lastDrinkAt, snoozeUntil, lastNotifAt] = stored.map((v) => Number(v) || 0);
    const now = new Date();
    const nowMs = now.getTime();
    const status = getHydrationReminderStatus({
      settings: ws,
      completed: progress.completed,
      nowMs,
      nowMinutes: now.getHours() * 60 + now.getMinutes(),
      lastDrinkAt,
      snoozeUntil,
    });
    if (status.due && nowMs - lastNotifAt >= ws.waterIntervalHours * 3600000) {
      const sent = await notify(
        'Waktunya minum air · Tide',
        `Target ${goal.phaseLabel}: tambah ${WATER_GLASS_ML} ml agar tubuh tetap segar.`,
      );
      if (sent) await AsyncStorage.setItem(COOLDOWN_KEY, String(nowMs));
    }
  };
  const timer = setInterval(() => check().catch(() => {}), 60000);
  return () => clearInterval(timer);
}
