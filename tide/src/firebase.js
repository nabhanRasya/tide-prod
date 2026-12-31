import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { initializeApp, getApps } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { FIREBASE_CONFIG } from './config';
import {
  getNativeAuth,
  getNativeFirestore,
  getNativeServerTimestamp,
  HAS_NATIVE_FIREBASE,
} from './firebaseNative';
import { PROFILE_PHOTO_DATA_RE, safeProfilePhotoUrl } from './photo';

export { safeProfilePhotoUrl };

const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);

export const db = getFirestore(app, FIREBASE_CONFIG.firestoreDatabaseId);

function createAuth() {
  if (Platform.OS !== 'web' && typeof FirebaseAuth.initializeAuth === 'function') {
    try {
      const getRNPersistence = FirebaseAuth.getReactNativePersistence;
      if (typeof getRNPersistence === 'function') {
        return FirebaseAuth.initializeAuth(app, {
          persistence: getRNPersistence(AsyncStorage),
        });
      }
    } catch {
      // Fallback to getAuth if already initialized
    }
  }
  return FirebaseAuth.getAuth(app);
}

export const auth = createAuth();

// Free-tier (Spark plan) native-first Firestore helpers with JS SDK fallback.
function nativeDocRef(segments) {
  const ndb = getNativeFirestore();
  if (!ndb) return null;
  let ref = ndb;
  for (let i = 0; i < segments.length; i += 2) {
    ref = ref.collection(segments[i]).doc(segments[i + 1]);
  }
  return ref;
}

function snapExists(snap) {
  return typeof snap?.exists === 'function' ? snap.exists() : Boolean(snap?.exists);
}

function isNotFoundError(err) {
  const code = err?.code || '';
  return code === 'not-found' || code === 'firestore/not-found';
}

function fsTimestamp() {
  if (HAS_NATIVE_FIREBASE) {
    return getNativeServerTimestamp() || serverTimestamp();
  }
  return serverTimestamp();
}

async function fsGetDoc(segments) {
  if (HAS_NATIVE_FIREBASE) {
    const ref = nativeDocRef(segments);
    if (ref) return ref.get();
  }
  return getDoc(doc(db, ...segments));
}

async function fsGetDocFromServer(segments) {
  if (HAS_NATIVE_FIREBASE) {
    const ref = nativeDocRef(segments);
    if (ref) return ref.get({ source: 'server' });
  }
  return getDocFromServer(doc(db, ...segments));
}

async function fsSetDoc(segments, data) {
  if (HAS_NATIVE_FIREBASE) {
    const ref = nativeDocRef(segments);
    if (ref) return ref.set(data);
  }
  return setDoc(doc(db, ...segments), data);
}

async function fsUpdateDoc(segments, data) {
  if (HAS_NATIVE_FIREBASE) {
    const ref = nativeDocRef(segments);
    if (ref) return ref.update(data);
  }
  return updateDoc(doc(db, ...segments), data);
}

export const CYCLE_GOALS = [
  { id: 'pantau', label: 'Pantau rutin', desc: 'Tahu jadwal haid & fase bulanan' },
  { id: 'hamil', label: 'Program hamil (TTC)', desc: 'Fokus masa subur, ovulasi & suhu BBT' },
  { id: 'sehat', label: 'Jaga kesehatan', desc: 'Pahami pola mood, tidur & keluhan harian' },
  { id: 'hormon', label: 'Keseimbangan hormon', desc: 'Amati keteraturan siklus & gejala PMS' },
];

export const DEFAULT_PROFILE = {
  uid: 'local',
  displayName: '',
  bio: '',
  cycleGoal: 'pantau',
  themeMood: 'rose',
  bgEffect: 'classic',
  provider: 'other',
};

function detectProvider(user) {
  const pid = user?.providerData?.[0]?.providerId;
  if (pid === 'google.com') return 'google.com';
  if (pid === 'apple.com') return 'apple.com';
  return 'other';
}

export async function signInWithGoogle() {
  if (Platform.OS !== 'web') {
    throw new Error('Masuk Google langsung tersedia di web. Di aplikasi HP, silakan masuk dengan Email & Kata Sandi.');
  }
  const provider = new FirebaseAuth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await FirebaseAuth.signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithApple() {
  if (Platform.OS !== 'web') {
    throw new Error('Masuk Apple langsung tersedia di web. Di aplikasi HP, silakan masuk dengan Email & Kata Sandi.');
  }
  const provider = new FirebaseAuth.OAuthProvider('apple.com');
  provider.addScope('email');
  provider.addScope('name');
  const cred = await FirebaseAuth.signInWithPopup(auth, provider);
  return cred.user;
}

export async function signInWithEmail(email, password) {
  const cleanEmail = email.trim();
  const nAuth = HAS_NATIVE_FIREBASE ? getNativeAuth() : null;
  if (nAuth) {
    const cred = await nAuth.signInWithEmailAndPassword(cleanEmail, password);
    // Keep JS SDK auth mirrored so communityLib/socialLib Firestore rules see request.auth.
    FirebaseAuth.signInWithEmailAndPassword(auth, cleanEmail, password).catch(() => {});
    return cred.user;
  }
  const cred = await FirebaseAuth.signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function signUpWithEmail(email, password, displayName = '') {
  const cleanEmail = email.trim();
  const cleanName = displayName.trim().slice(0, 60);
  const nAuth = HAS_NATIVE_FIREBASE ? getNativeAuth() : null;
  if (nAuth) {
    const cred = await nAuth.createUserWithEmailAndPassword(cleanEmail, password);
    if (cleanName && typeof cred.user?.updateProfile === 'function') {
      await cred.user.updateProfile({ displayName: cleanName }).catch(() => {});
    }
    FirebaseAuth.signInWithEmailAndPassword(auth, cleanEmail, password).catch(() => {});
    return cred.user;
  }
  const cred = await FirebaseAuth.createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (cleanName && typeof FirebaseAuth.updateProfile === 'function') {
    await FirebaseAuth.updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  return cred.user;
}

export async function signOutAccount() {
  const nAuth = HAS_NATIVE_FIREBASE ? getNativeAuth() : null;
  if (nAuth) {
    await Promise.allSettled([nAuth.signOut(), FirebaseAuth.signOut(auth)]);
    return;
  }
  await FirebaseAuth.signOut(auth);
}

export function onAuthStateChanged(authInstance, callback) {
  const nAuth = HAS_NATIVE_FIREBASE ? getNativeAuth() : null;
  if (nAuth && authInstance === auth) {
    return nAuth.onAuthStateChanged(callback);
  }
  return FirebaseAuth.onAuthStateChanged(authInstance || auth, callback);
}

let connectionTested = false;
export async function checkFirestoreConnection() {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await fsGetDocFromServer(['test', 'connection']);
  } catch (err) {
    if (String(err?.message || '').includes('offline')) {
      console.warn('Firestore offline:', err.message);
    }
  }
}

export function formatAuthError(err, provider = 'email') {
  const code = err?.code || '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Proses masuk dibatalkan.';
  }
  if (code === 'auth/invalid-email') return 'Format email tidak valid.';
  if (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
    return 'Email atau kata sandi belum cocok.';
  }
  if (code === 'auth/email-already-in-use') return 'Email ini sudah terdaftar. Coba masuk dengan akun tersebut.';
  if (code === 'auth/weak-password') return 'Kata sandi minimal 6 karakter.';
  if (code === 'auth/network-request-failed') return 'Koneksi internet bermasalah. Coba lagi sebentar.';
  if (code === 'auth/operation-not-allowed') {
    return `Masuk ${provider === 'google' ? 'Google' : provider === 'apple' ? 'Apple' : 'Email'} belum diaktifkan di Firebase Console.`;
  }
  return err?.message || 'Gagal masuk. Coba lagi sebentar.';
}

export function sanitizeProfilePatch(patch) {
  const out = {};
  if (typeof patch.displayName === 'string') {
    const clean = patch.displayName.trim().slice(0, 60);
    if (clean) out.displayName = clean;
  }
  if (typeof patch.bio === 'string') {
    out.bio = patch.bio.trim().slice(0, 160);
  }
  if (typeof patch.birthYear === 'number' && Number.isInteger(patch.birthYear)) {
    if (patch.birthYear >= 1950 && patch.birthYear <= 2020) {
      out.birthYear = patch.birthYear;
    }
  }
  if (['pantau', 'hamil', 'sehat', 'hormon', 'seimbang', 'kesehatan', 'promil'].includes(patch.cycleGoal)) {
    out.cycleGoal = patch.cycleGoal;
  }
  if (['rose', 'lilac', 'sage', 'sun'].includes(patch.themeMood)) {
    out.themeMood = patch.themeMood;
  }
  if (['classic', 'twinkle', 'aurora', 'blossom', 'lunar', 'prism'].includes(patch.bgEffect)) {
    out.bgEffect = patch.bgEffect;
  }
  if (typeof patch.favoriteSticker === 'string') {
    out.favoriteSticker = patch.favoriteSticker.slice(0, 32);
  }
  if (typeof patch.email === 'string') {
    out.email = patch.email.slice(0, 120);
  }
  if (typeof patch.photoURL === 'string') {
    const trimmed = patch.photoURL.trim();
    if (trimmed === '') {
      out.photoURL = '';
    } else {
      const safe = safeProfilePhotoUrl(trimmed);
      if (safe) out.photoURL = safe;
    }
  }
  if (['google.com', 'apple.com', 'other'].includes(patch.provider)) {
    out.provider = patch.provider;
  }
  return out;
}

export async function syncPublicProfile(profile) {
  if (!profile?.uid || profile.uid === 'local') return;
  const pubSegments = ['public_profiles', profile.uid];
  const safePhoto = profile.photoURL ? safeProfilePhotoUrl(profile.photoURL) : '';
  const updateFields = {
    displayName: (profile.displayName || 'Sahabat Tide').trim().slice(0, 60) || 'Sahabat Tide',
    bio: (profile.bio || '').trim().slice(0, 160),
    cycleGoal: profile.cycleGoal || 'pantau',
    themeMood: profile.themeMood || 'rose',
    bgEffect: profile.bgEffect || 'classic',
    favoriteSticker: (profile.favoriteSticker || '').slice(0, 32),
    photoURL: safePhoto,
    updatedAt: fsTimestamp(),
  };
  try {
    await fsUpdateDoc(pubSegments, updateFields);
  } catch (err) {
    if (isNotFoundError(err)) {
      await fsSetDoc(pubSegments, { uid: profile.uid, ...updateFields });
    } else {
      console.warn('Public profile sync error:', err);
    }
  }
}

export async function ensureUserProfile(user, fallbackName = '') {
  const userSegments = ['users', user.uid];
  const snap = await fsGetDoc(userSegments);
  if (snapExists(snap)) {
    const d = snap.data() || {};
    const resolved = {
      uid: user.uid,
      displayName: d.displayName || user.displayName || fallbackName || 'Sahabat',
      bio: d.bio || '',
      ...(typeof d.birthYear === 'number' ? { birthYear: d.birthYear } : {}),
      cycleGoal: d.cycleGoal || 'pantau',
      ...(d.favoriteSticker ? { favoriteSticker: d.favoriteSticker } : {}),
      themeMood: d.themeMood || 'rose',
      ...(d.bgEffect ? { bgEffect: d.bgEffect } : {}),
      ...(d.email ? { email: d.email } : user.email ? { email: user.email } : {}),
      ...(d.photoURL ? { photoURL: d.photoURL } : user.photoURL ? { photoURL: user.photoURL } : {}),
      provider: d.provider || detectProvider(user),
    };
    void syncPublicProfile(resolved);
    return resolved;
  }

  const profile = {
    uid: user.uid,
    displayName: (user.displayName || fallbackName || 'Sahabat').trim().slice(0, 60),
    bio: '',
    cycleGoal: 'pantau',
    themeMood: 'rose',
    bgEffect: 'classic',
    provider: detectProvider(user),
    ...(user.email ? { email: user.email.slice(0, 120) } : {}),
    ...(user.photoURL ? { photoURL: user.photoURL.slice(0, 500) } : {}),
  };

  await fsSetDoc(userSegments, {
    ...profile,
    createdAt: fsTimestamp(),
    updatedAt: fsTimestamp(),
  });
  void syncPublicProfile(profile);
  return profile;
}

export async function saveUserProfile(uid, patch) {
  const userSegments = ['users', uid];
  const safe = sanitizeProfilePatch(patch);
  await fsUpdateDoc(userSegments, {
    ...safe,
    updatedAt: fsTimestamp(),
  });

  const publicPatch = {};
  if (safe.displayName !== undefined) publicPatch.displayName = safe.displayName;
  if (safe.bio !== undefined) publicPatch.bio = safe.bio;
  if (safe.cycleGoal !== undefined) publicPatch.cycleGoal = safe.cycleGoal;
  if (safe.favoriteSticker !== undefined) publicPatch.favoriteSticker = safe.favoriteSticker;
  if (safe.themeMood !== undefined) publicPatch.themeMood = safe.themeMood;
  if (safe.bgEffect !== undefined) publicPatch.bgEffect = safe.bgEffect;
  if (safe.photoURL !== undefined) publicPatch.photoURL = safe.photoURL;

  if (Object.keys(publicPatch).length > 0) {
    const pubSegments = ['public_profiles', uid];
    try {
      await fsUpdateDoc(pubSegments, { ...publicPatch, updatedAt: fsTimestamp() });
    } catch (pubErr) {
      if (isNotFoundError(pubErr)) {
        const snap = await fsGetDoc(userSegments);
        if (snapExists(snap)) {
          await syncPublicProfile({ ...(snap.data() || {}), uid });
        }
      }
    }
  }
}

export function compactCyclePayload(uid, data) {
  const periods = Array.isArray(data?.periods)
    ? data.periods
        .slice(-60)
        .filter((p) => p && typeof p.start === 'string')
        .map((p) => ({
          start: p.start.slice(0, 10),
          ...(typeof p.end === 'string' && p.end ? { end: p.end.slice(0, 10) } : {}),
        }))
    : [];

  const rawLogs = data?.logs && typeof data.logs === 'object' ? data.logs : {};
  const logKeys = Object.keys(rawLogs).sort().slice(-365);
  const logs = {};
  for (const k of logKeys) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    const entry = rawLogs[k];
    if (!entry || typeof entry !== 'object') continue;
    const waterMl =
      typeof entry.waterMl === 'number' && Number.isFinite(entry.waterMl)
        ? Math.min(8000, Math.max(0, Math.round(entry.waterMl)))
        : 0;
    const sleepRaw =
      typeof entry.sleepHours === 'number' && Number.isFinite(entry.sleepHours)
        ? Math.min(16, Math.max(0, Math.round(entry.sleepHours * 2) / 2))
        : 0;
    const energy =
      Number.isInteger(entry.energy) && entry.energy >= 1 && entry.energy <= 5
        ? entry.energy
        : null;
    const painLevel =
      Number.isInteger(entry.painLevel) && entry.painLevel >= 0 && entry.painLevel <= 5
        ? entry.painLevel
        : null;
    const bbtRaw =
      typeof entry.bbtTemp === 'number' && Number.isFinite(entry.bbtTemp)
        ? Math.round(entry.bbtTemp * 10) / 10
        : null;
    const bbtTemp = bbtRaw !== null && bbtRaw >= 35 && bbtRaw <= 40.5 ? bbtRaw : null;
    logs[k] = {
      ...(entry.mood ? { mood: String(entry.mood).slice(0, 20) } : {}),
      ...(entry.flow ? { flow: String(entry.flow).slice(0, 20) } : {}),
      ...(Array.isArray(entry.symptoms)
        ? { symptoms: entry.symptoms.slice(0, 8).map((s) => String(s).slice(0, 32)) }
        : {}),
      ...(entry.sticker ? { sticker: String(entry.sticker).slice(0, 32) } : {}),
      ...(entry.note ? { note: String(entry.note).slice(0, 500) } : {}),
      ...(waterMl > 0 ? { waterMl } : {}),
      ...(sleepRaw > 0 ? { sleepHours: sleepRaw } : {}),
      ...(energy !== null ? { energy } : {}),
      ...(painLevel !== null ? { painLevel } : {}),
      ...(bbtTemp !== null ? { bbtTemp } : {}),
      ...(typeof entry.cervicalMucus === 'string' && entry.cervicalMucus
        ? { cervicalMucus: entry.cervicalMucus.slice(0, 24) }
        : {}),
      ...(Array.isArray(entry.meds) && entry.meds.length > 0
        ? { meds: entry.meds.slice(0, 8).map((m) => String(m).slice(0, 32)) }
        : {}),
      ...(typeof entry.exercise === 'string' && entry.exercise
        ? { exercise: entry.exercise.slice(0, 24) }
        : {}),
    };
  }

  const rawSettings = data?.settings && typeof data.settings === 'object' ? data.settings : {};
  const intervalRaw = Number(rawSettings.waterIntervalHours);
  const waterIntervalHours = [1, 2, 3, 4].includes(intervalRaw) ? intervalRaw : 2;
  const startRaw = Number(rawSettings.waterStartHour);
  const waterStartHour = Number.isInteger(startRaw) && startRaw >= 5 && startRaw <= 12 ? startRaw : 8;
  const endRaw = Number(rawSettings.waterEndHour);
  const waterEndHour =
    Number.isInteger(endRaw) && endRaw >= Math.max(waterStartHour + 2, 16) && endRaw <= 23
      ? endRaw
      : 21;
  const colorMode = rawSettings.colorMode === 'dark' ? 'dark' : 'light';
  const themePalette =
    rawSettings.themePalette === 'rose' ||
    rawSettings.themePalette === 'sage' ||
    rawSettings.themePalette === 'sun'
      ? rawSettings.themePalette
      : 'lilac';
  const cycleGoal = ['hamil', 'sehat', 'hormon', 'seimbang', 'kesehatan', 'promil'].includes(rawSettings.cycleGoal)
    ? rawSettings.cycleGoal
    : 'pantau';

  const settings = {
    cycle: Math.min(45, Math.max(20, Number(rawSettings.cycle) || 28)),
    period: Math.min(10, Math.max(2, Number(rawSettings.period) || 5)),
    manual: Boolean(rawSettings.manual),
    remindDays: Math.min(14, Math.max(0, Number(rawSettings.remindDays) || 0)),
    ...(rawSettings.waterRemind ? { waterRemind: true } : {}),
    ...(rawSettings.waterRemind || rawSettings.waterIntervalHours ? { waterIntervalHours } : {}),
    ...(rawSettings.waterStartHour ? { waterStartHour } : {}),
    ...(rawSettings.waterEndHour ? { waterEndHour } : {}),
    ...(colorMode === 'dark' ? { colorMode } : {}),
    ...(themePalette !== 'lilac' ? { themePalette } : {}),
    ...(cycleGoal !== 'pantau' ? { cycleGoal } : {}),
    ...(rawSettings.setupDone ? { setupDone: true } : {}),
    ...(typeof rawSettings.name === 'string' ? { name: rawSettings.name.slice(0, 60) } : {}),
    ...(rawSettings.didPost ? { didPost: true } : {}),
    ...(rawSettings.didShareApp ? { didShareApp: true } : {}),
    ...(rawSettings.didShareCard ? { didShareCard: true } : {}),
    ...(rawSettings.didAi ? { didAi: true } : {}),
  };

  return { ownerId: uid, periods, logs, settings };
}

const knownCloudStateUids = new Set();

export function buildCycleSignature(data) {
  const payload = compactCyclePayload('sig', data);
  return JSON.stringify([payload.periods, payload.logs, payload.settings]);
}

export async function loadCloudCycleState(uid) {
  const stateSegments = ['users', uid, 'data', 'state'];
  const snap = await fsGetDoc(stateSegments);
  if (!snapExists(snap)) {
    knownCloudStateUids.delete(uid);
    return null;
  }
  knownCloudStateUids.add(uid);
  const d = snap.data() || {};
  return {
    periods: Array.isArray(d.periods) ? d.periods : [],
    logs: d.logs && typeof d.logs === 'object' ? d.logs : {},
    settings: d.settings && typeof d.settings === 'object' ? d.settings : {},
    example: false,
    updatedAt: Date.now(),
  };
}

export async function saveCloudCycleState(uid, data) {
  const stateSegments = ['users', uid, 'data', 'state'];
  const payload = compactCyclePayload(uid, data);
  if (knownCloudStateUids.has(uid)) {
    try {
      await fsUpdateDoc(stateSegments, {
        periods: payload.periods,
        logs: payload.logs,
        settings: payload.settings,
        updatedAt: fsTimestamp(),
      });
      return;
    } catch (err) {
      if (!isNotFoundError(err)) throw err;
      knownCloudStateUids.delete(uid);
    }
  }
  await fsSetDoc(stateSegments, {
    ...payload,
    updatedAt: fsTimestamp(),
  });
  knownCloudStateUids.add(uid);
}

// ---- Konektor AI: users/{uid}/private/connector ----
const inboxSegments = (uid) => ['users', uid, 'private', 'connector'];

export async function loadConnectorInbox(uid) {
  const snap = await fsGetDoc(inboxSegments(uid));
  const d = (snapExists(snap) && snap.data()) || {};
  const revoked = d.revokedAt?.toMillis?.() || 0;
  return {
    changes: Array.isArray(d.changes) ? d.changes : [],
    links: Object.fromEntries(Object.entries(d.links || {}).filter(([, at]) => at > revoked)),
  };
}

export async function ackConnectorChanges(uid, ids) {
  const done = new Set(ids);
  const native = nativeDocRef(inboxSegments(uid));
  const ref = native || doc(db, ...inboxSegments(uid));
  const work = async (tx) => {
    const snap = await tx.get(ref);
    const changes = (snapExists(snap) && snap.data().changes) || [];
    tx.update(ref, { changes: changes.filter((c) => !done.has(c.id)) });
  };
  await (native ? getNativeFirestore().runTransaction(work) : runTransaction(db, work));
}

export async function revokeConnector(uid) {
  const fields = { revokedAt: fsTimestamp(), links: {} };
  const snap = await fsGetDoc(inboxSegments(uid));
  await (snapExists(snap) ? fsUpdateDoc : fsSetDoc)(inboxSegments(uid), fields);
}

export { PROFILE_PHOTO_DATA_RE };
