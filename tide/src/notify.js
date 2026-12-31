import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const canNotify = true;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

// Menjadwalkan ulang satu pengingat jam 08.00, `days` hari sebelum perkiraan haid.
export async function scheduleReminder(nextDate, days) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!days || !nextDate) return true;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', { name: 'Pengingat', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;
  const [y, m, d] = nextDate.split('-').map(Number);
  const when = new Date(y, m - 1, d - days, 8, 0);
  if (when > new Date()) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Tide', body: 'Ada pengingat untukmu.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when, channelId: 'default' },
    });
  }
  return true;
}

// Notifikasi langsung (tanpa jadwal), hanya kalau izin sudah diberikan.
export async function notifyWater(title, body) {
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return false;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
  return true;
}
