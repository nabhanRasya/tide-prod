import {PROFILE_PHOTO_DATA_RE} from './photo';
import {initializeApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {safeProfilePhotoUrl} from './photo';

export {safeProfilePhotoUrl};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaExceededError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /resource-exhausted|quota/i.test(msg);
}

// Defer connectivity check until auth is active so first paint makes zero wasted network calls.
let connectionTested = false;
export async function checkFirestoreConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export type CycleGoal =
  | 'pantau'
  | 'hamil'
  | 'sehat'
  | 'hormon'
  | 'seimbang'
  | 'kesehatan'
  | 'promil';
export type ThemeMood = 'rose' | 'lilac' | 'sage' | 'sun';
export type ProfileBgEffect = 'classic' | 'twinkle' | 'aurora' | 'blossom' | 'lunar' | 'prism';
export type ProviderKind = 'google.com' | 'apple.com' | 'other';

export interface UserProfile {
  uid: string;
  displayName: string;
  bio: string;
  birthYear?: number;
  cycleGoal: CycleGoal;
  favoriteSticker?: string;
  themeMood: ThemeMood;
  bgEffect?: ProfileBgEffect;
  email?: string;
  photoURL?: string;
  provider: ProviderKind;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  bio: string;
  cycleGoal: CycleGoal;
  favoriteSticker?: string;
  themeMood: ThemeMood;
  bgEffect?: ProfileBgEffect;
  photoURL?: string;
}

export const CYCLE_GOALS: Array<{id: CycleGoal; label: string; desc: string}> = [
  {id: 'pantau', label: 'Pantau rutin', desc: 'Tahu jadwal haid & fase bulanan'},
  {id: 'hamil', label: 'Program hamil (TTC)', desc: 'Fokus masa subur, ovulasi & suhu BBT'},
  {id: 'sehat', label: 'Jaga kesehatan', desc: 'Pahami pola mood, tidur & keluhan harian'},
  {id: 'hormon', label: 'Keseimbangan hormon', desc: 'Amati keteraturan siklus & gejala PMS'},
];

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt: 'select_account'});

const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');

function detectProvider(user: User): ProviderKind {
  const pid = user.providerData?.[0]?.providerId;
  if (pid === 'google.com') return 'google.com';
  if (pid === 'apple.com') return 'apple.com';
  return 'other';
}

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInWithApple(): Promise<User> {
  const cred = await signInWithPopup(auth, appleProvider);
  return cred.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export {onAuthStateChanged};
export type {User};


export async function compressAvatarFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran foto maksimal 12 MB.');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Foto gagal dibaca.'));
      el.src = objectUrl;
    });
    const w = img.naturalWidth || img.width || 1;
    const h = img.naturalHeight || img.height || 1;
    const side = Math.min(w, h);
    const sx = Math.max(0, Math.floor((w - side) / 2));
    const sy = Math.max(0, Math.floor((h - side) / 2));

    for (const target of [224, 160, 128]) {
      const canvas = document.createElement('canvas');
      canvas.width = target;
      canvas.height = target;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, target, target);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);

      for (const q of [0.82, 0.7, 0.56, 0.42]) {
        const dataUrl = canvas.toDataURL('image/jpeg', q);
        if (dataUrl.length <= 58_000 && PROFILE_PHOTO_DATA_RE.test(dataUrl)) {
          return dataUrl;
        }
      }
    }
    throw new Error('Ukuran foto terlalu besar. Coba pilih foto lain.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function sanitizeProfilePatch(patch: Partial<UserProfile>): Partial<UserProfile> {
  const out: Partial<UserProfile> = {};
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
  if (
    patch.cycleGoal === 'pantau' ||
    patch.cycleGoal === 'hamil' ||
    patch.cycleGoal === 'sehat' ||
    patch.cycleGoal === 'hormon' ||
    patch.cycleGoal === 'seimbang' ||
    patch.cycleGoal === 'kesehatan' ||
    patch.cycleGoal === 'promil'
  ) {
    out.cycleGoal = patch.cycleGoal;
  }
  if (
    patch.themeMood === 'rose' ||
    patch.themeMood === 'lilac' ||
    patch.themeMood === 'sage' ||
    patch.themeMood === 'sun'
  ) {
    out.themeMood = patch.themeMood;
  }
  if (
    patch.bgEffect === 'classic' ||
    patch.bgEffect === 'twinkle' ||
    patch.bgEffect === 'aurora' ||
    patch.bgEffect === 'blossom' ||
    patch.bgEffect === 'lunar' ||
    patch.bgEffect === 'prism'
  ) {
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
  if (
    patch.provider === 'google.com' ||
    patch.provider === 'apple.com' ||
    patch.provider === 'other'
  ) {
    out.provider = patch.provider;
  }
  return out;
}

export async function syncPublicProfile(profile: UserProfile): Promise<void> {
  if (!profile?.uid || profile.uid === 'local') return;
  const pubRef = doc(db, 'public_profiles', profile.uid);
  const safePhoto = profile.photoURL ? safeProfilePhotoUrl(profile.photoURL) : '';
  const updateFields: Record<string, unknown> = {
    displayName: (profile.displayName || 'Sahabat Tide').trim().slice(0, 60) || 'Sahabat Tide',
    bio: (profile.bio || '').trim().slice(0, 160),
    cycleGoal: profile.cycleGoal || 'pantau',
    themeMood: profile.themeMood || 'rose',
    bgEffect: profile.bgEffect || 'classic',
    favoriteSticker: (profile.favoriteSticker || '').slice(0, 32),
    photoURL: safePhoto,
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(pubRef, updateFields);
  } catch (err: any) {
    if (err?.code === 'not-found') {
      await setDoc(pubRef, {
        uid: profile.uid,
        ...updateFields,
      });
    } else {
      console.error('Failed to sync public profile:', err);
    }
  }
}

export async function ensureUserProfile(user: User, fallbackName = ''): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data() as UserProfile;
      const resolved: UserProfile = {
        uid: user.uid,
        displayName: d.displayName || user.displayName || fallbackName || 'Sahabat',
        bio: d.bio || '',
        ...(typeof d.birthYear === 'number' ? {birthYear: d.birthYear} : {}),
        cycleGoal: d.cycleGoal || 'pantau',
        ...(d.favoriteSticker ? {favoriteSticker: d.favoriteSticker} : {}),
        themeMood: d.themeMood || 'rose',
        ...(d.bgEffect ? {bgEffect: d.bgEffect} : {}),
        ...(d.email ? {email: d.email} : user.email ? {email: user.email} : {}),
        ...(d.photoURL ? {photoURL: d.photoURL} : user.photoURL ? {photoURL: user.photoURL} : {}),
        provider: d.provider || detectProvider(user),
      };
      void syncPublicProfile(resolved);
      return resolved;
    }

    const profile: UserProfile = {
      uid: user.uid,
      displayName: (user.displayName || fallbackName || 'Sahabat').trim().slice(0, 60),
      bio: '',
      cycleGoal: 'pantau',
      themeMood: 'rose',
      provider: detectProvider(user),
      ...(user.email ? {email: user.email.slice(0, 120)} : {}),
      ...(user.photoURL ? {photoURL: user.photoURL.slice(0, 500)} : {}),
    };

    await setDoc(ref, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    void syncPublicProfile(profile);
    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserProfile(
  uid: string,
  patch: Partial<UserProfile>,
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const safe = sanitizeProfilePatch(patch);
  try {
    await updateDoc(ref, {
      ...safe,
      updatedAt: serverTimestamp(),
    });
    const publicPatch: Record<string, unknown> = {};
    if (safe.displayName !== undefined) publicPatch.displayName = safe.displayName;
    if (safe.bio !== undefined) publicPatch.bio = safe.bio;
    if (safe.cycleGoal !== undefined) publicPatch.cycleGoal = safe.cycleGoal;
    if (safe.favoriteSticker !== undefined) publicPatch.favoriteSticker = safe.favoriteSticker;
    if (safe.themeMood !== undefined) publicPatch.themeMood = safe.themeMood;
    if (safe.bgEffect !== undefined) publicPatch.bgEffect = safe.bgEffect;
    if (safe.photoURL !== undefined) publicPatch.photoURL = safe.photoURL;

    if (Object.keys(publicPatch).length > 0) {
      const pubRef = doc(db, 'public_profiles', uid);
      try {
        await updateDoc(pubRef, {...publicPatch, updatedAt: serverTimestamp()});
      } catch (pubErr: any) {
        if (pubErr?.code === 'not-found') {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            const full = snap.data() as UserProfile;
            await syncPublicProfile({...full, uid});
          }
        } else {
          console.error('Failed to update public profile:', pubErr);
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function compactCyclePayload(uid: string, data: any) {
  const periods = Array.isArray(data?.periods)
    ? data.periods
        .slice(-60)
        .filter((p: any) => p && typeof p.start === 'string')
        .map((p: any) => ({
          start: p.start.slice(0, 10),
          ...(typeof p.end === 'string' && p.end ? {end: p.end.slice(0, 10)} : {}),
        }))
    : [];

  const rawLogs = data?.logs && typeof data.logs === 'object' ? data.logs : {};
  const logKeys = Object.keys(rawLogs).sort().slice(-365);
  const logs: Record<string, any> = {};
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
      ...(entry.mood ? {mood: String(entry.mood).slice(0, 20)} : {}),
      ...(entry.flow ? {flow: String(entry.flow).slice(0, 20)} : {}),
      ...(Array.isArray(entry.symptoms)
        ? {symptoms: entry.symptoms.slice(0, 8).map((s: any) => String(s).slice(0, 32))}
        : {}),
      ...(entry.sticker ? {sticker: String(entry.sticker).slice(0, 32)} : {}),
      ...(entry.note ? {note: String(entry.note).slice(0, 500)} : {}),
      ...(waterMl > 0 ? {waterMl} : {}),
      ...(sleepRaw > 0 ? {sleepHours: sleepRaw} : {}),
      ...(energy !== null ? {energy} : {}),
      ...(painLevel !== null ? {painLevel} : {}),
      ...(bbtTemp !== null ? {bbtTemp} : {}),
      ...(typeof entry.cervicalMucus === 'string' && entry.cervicalMucus
        ? {cervicalMucus: entry.cervicalMucus.slice(0, 24)}
        : {}),
      ...(Array.isArray(entry.meds) && entry.meds.length > 0
        ? {meds: entry.meds.slice(0, 8).map((m: any) => String(m).slice(0, 32))}
        : {}),
      ...(typeof entry.exercise === 'string' && entry.exercise
        ? {exercise: entry.exercise.slice(0, 24)}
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
  const cycleGoal =
    rawSettings.cycleGoal === 'hamil' ||
    rawSettings.cycleGoal === 'sehat' ||
    rawSettings.cycleGoal === 'hormon' ||
    rawSettings.cycleGoal === 'seimbang' ||
    rawSettings.cycleGoal === 'kesehatan' ||
    rawSettings.cycleGoal === 'promil'
      ? rawSettings.cycleGoal
      : 'pantau';

  const settings: Record<string, any> = {
    cycle: Math.min(45, Math.max(20, Number(rawSettings.cycle) || 28)),
    period: Math.min(10, Math.max(2, Number(rawSettings.period) || 5)),
    manual: Boolean(rawSettings.manual),
    remindDays: Math.min(14, Math.max(0, Number(rawSettings.remindDays) || 0)),
    ...(rawSettings.waterRemind ? {waterRemind: true} : {}),
    ...(rawSettings.waterRemind || rawSettings.waterIntervalHours ? {waterIntervalHours} : {}),
    ...(rawSettings.waterStartHour ? {waterStartHour} : {}),
    ...(rawSettings.waterEndHour ? {waterEndHour} : {}),
    ...(colorMode === 'dark' ? {colorMode} : {}),
    ...(themePalette !== 'lilac' ? {themePalette} : {}),
    ...(cycleGoal !== 'pantau' ? {cycleGoal} : {}),
    ...(rawSettings.setupDone ? {setupDone: true} : {}),
    ...(typeof rawSettings.name === 'string' ? {name: rawSettings.name.slice(0, 60)} : {}),
    ...(rawSettings.didPost ? {didPost: true} : {}),
    ...(rawSettings.didShareApp ? {didShareApp: true} : {}),
    ...(rawSettings.didShareCard ? {didShareCard: true} : {}),
    ...(rawSettings.didAi ? {didAi: true} : {}),
  };

  return {ownerId: uid, periods, logs, settings};
}

const knownCloudStateUids = new Set<string>();

export function buildCycleSignature(data: any): string {
  const payload = compactCyclePayload('sig', data);
  return JSON.stringify([payload.periods, payload.logs, payload.settings]);
}

export async function loadCloudCycleState(uid: string): Promise<any | null> {
  const path = `users/${uid}/data/state`;
  const ref = doc(db, 'users', uid, 'data', 'state');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      knownCloudStateUids.delete(uid);
      return null;
    }
    knownCloudStateUids.add(uid);
    const d = snap.data();
    return {
      periods: Array.isArray(d.periods) ? d.periods : [],
      logs: d.logs && typeof d.logs === 'object' ? d.logs : {},
      settings: d.settings && typeof d.settings === 'object' ? d.settings : {},
      example: false,
      updatedAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudCycleState(uid: string, data: any): Promise<void> {
  const path = `users/${uid}/data/state`;
  const ref = doc(db, 'users', uid, 'data', 'state');
  const payload = compactCyclePayload(uid, data);
  try {
    if (knownCloudStateUids.has(uid)) {
      try {
        await updateDoc(ref, {
          periods: payload.periods,
          logs: payload.logs,
          settings: payload.settings,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err: any) {
        if (err?.code !== 'not-found') throw err;
        knownCloudStateUids.delete(uid);
      }
    }
    await setDoc(ref, {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    knownCloudStateUids.add(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
