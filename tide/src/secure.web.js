import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'tide:pin';
const LEGACY_KEY = 'bulanku:pin';

export async function getPin() {
  const cur = await AsyncStorage.getItem(KEY);
  if (cur) return cur;
  return AsyncStorage.getItem(LEGACY_KEY);
}

export async function setPin(pin) {
  if (pin) return AsyncStorage.setItem(KEY, pin);
  await AsyncStorage.removeItem(LEGACY_KEY).catch(() => {});
  return AsyncStorage.removeItem(KEY);
}

export const hasBiometric = async () => false;
export const askBiometric = async () => false;
