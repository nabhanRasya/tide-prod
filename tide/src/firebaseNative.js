import { Platform } from 'react-native';
import { FIREBASE_CONFIG } from './config';

/**
 * Free-tier (Spark plan) React Native Firebase bridge.
 * Uses ONLY free services: @react-native-firebase/app, auth, and firestore.
 * Paid/Blaze-only services (Functions, Storage, Extensions) are intentionally excluded.
 * Falls back gracefully when running in Expo Go or Web where native modules aren't linked.
 */
let rnApp = null;
let rnAuth = null;
let rnFirestore = null;

if (Platform.OS !== 'web') {
  try {
    rnApp = require('@react-native-firebase/app').default;
    rnAuth = require('@react-native-firebase/auth').default;
    rnFirestore = require('@react-native-firebase/firestore').default;
  } catch {
    rnApp = null;
    rnAuth = null;
    rnFirestore = null;
  }
}

export const HAS_NATIVE_FIREBASE = Boolean(rnApp && rnAuth && rnFirestore);
export const FREE_FIREBASE_SERVICES = ['app', 'auth', 'firestore'];
export const TARGET_DATABASE_ID = FIREBASE_CONFIG.firestoreDatabaseId || '(default)';

export function getNativeAuth() {
  return HAS_NATIVE_FIREBASE ? rnAuth() : null;
}

export function getNativeFirestore() {
  if (!HAS_NATIVE_FIREBASE) return null;
  try {
    if (typeof rnApp.app === 'function') {
      return rnFirestore(rnApp.app(), TARGET_DATABASE_ID);
    }
    return rnFirestore();
  } catch {
    return rnFirestore();
  }
}

export function getNativeServerTimestamp() {
  if (!HAS_NATIVE_FIREBASE) return null;
  try {
    return rnFirestore.FieldValue.serverTimestamp();
  } catch {
    return null;
  }
}

export function nativeFirebaseStatus() {
  return {
    available: HAS_NATIVE_FIREBASE,
    services: FREE_FIREBASE_SERVICES,
    databaseId: TARGET_DATABASE_ID,
  };
}
