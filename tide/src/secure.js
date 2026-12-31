import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';

const KEY = 'tide_pin';
const LEGACY_KEY = 'bulanku_pin';

export async function getPin() {
  const cur = await SecureStore.getItemAsync(KEY);
  if (cur) return cur;
  const legacy = await SecureStore.getItemAsync(LEGACY_KEY);
  if (legacy) {
    await SecureStore.setItemAsync(KEY, legacy).catch(() => {});
  }
  return legacy;
}

export async function setPin(pin) {
  if (pin) return SecureStore.setItemAsync(KEY, pin);
  await SecureStore.deleteItemAsync(LEGACY_KEY).catch(() => {});
  return SecureStore.deleteItemAsync(KEY);
}

export const hasBiometric = async () => (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
export const askBiometric = async () => (await LocalAuthentication.authenticateAsync({ promptMessage: 'Buka Tide' })).success;
