import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { API_URL } from './config';
import { BULAN } from './cycle';
import { db } from './firebase';

export const COMMUNITY_TOPICS = [
  { id: 'umum', label: 'Umum', tint: '#EEE6FF', ink: '#4A2B8A' },
  { id: 'siklus', label: 'Siklus', tint: '#FFE1EC', ink: '#A91F52' },
  { id: 'mood', label: 'Mood', tint: '#FFECAD', ink: '#7A4D00' },
  { id: 'tips', label: 'Tips', tint: '#D5F5E7', ink: '#0F6E55' },
  { id: 'cerita', label: 'Cerita', tint: '#DDEFFF', ink: '#1E5288' },
];

export const REPORT_REASONS = [
  { id: 'hoaks', label: 'Info keliru / hoaks' },
  { id: 'spam', label: 'Spam / promosi' },
  { id: 'tidak_pantas', label: 'Konten tidak pantas' },
  { id: 'pelecehan', label: 'Menyinggung / pelecehan' },
  { id: 'lainnya', label: 'Lainnya' },
];

export const TOPIC_MAP = COMMUNITY_TOPICS.reduce((acc, item) => {
  acc[item.id] = { label: item.label, tint: item.tint, ink: item.ink };
  return acc;
}, {});

const IMAGE_DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

function tsToMs(val) {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof val?.toMillis === 'function') return val.toMillis();
  return Date.now();
}

export function formatRelativeTime(ms) {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 45) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} hr`;
  const d = new Date(ms);
  return `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)}`;
}

export function sanitizeAvatarUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function sanitizeImageData(data) {
  if (typeof data !== 'string') return '';
  if (data.length < 20 || data.length > 350_000) return '';
  return IMAGE_DATA_RE.test(data) ? data : '';
}

export function subscribePosts(onData, onError, maxCount = 40) {
  const q = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(Math.min(60, Math.max(1, maxCount))),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const raw = d.data();
        const topic = raw.topic && TOPIC_MAP[raw.topic] ? raw.topic : 'umum';
        const imageData = sanitizeImageData(raw.imageData);
        return {
          id: d.id,
          authorId: String(raw.authorId || ''),
          authorName: String(raw.authorName || 'Sahabat Tide'),
          ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto ? { authorPhoto: raw.authorPhoto } : {}),
          ...(typeof raw.authorSticker === 'string' && raw.authorSticker ? { authorSticker: raw.authorSticker } : {}),
          content: String(raw.content || ''),
          topic,
          ...(imageData ? { imageData } : {}),
          anonymous: Boolean(raw.anonymous),
          upCount: Math.max(0, Number(raw.upCount ?? raw.likeCount) || 0),
          downCount: Math.max(0, Number(raw.downCount) || 0),
          reportCount: Math.max(0, Number(raw.reportCount) || 0),
          replyCount: Math.max(0, Number(raw.replyCount) || 0),
          createdAtMs: tsToMs(raw.createdAt),
        };
      });
      onData(items);
    },
    (err) => {
      console.warn('Community posts listener error:', err);
      onError?.(err);
    },
  );
}

export function subscribeReplies(postId, onData, onError) {
  const q = query(
    collection(db, 'posts', postId, 'replies'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          authorId: String(raw.authorId || ''),
          authorName: String(raw.authorName || 'Sahabat Tide'),
          ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto ? { authorPhoto: raw.authorPhoto } : {}),
          ...(typeof raw.authorSticker === 'string' && raw.authorSticker ? { authorSticker: raw.authorSticker } : {}),
          content: String(raw.content || ''),
          anonymous: Boolean(raw.anonymous),
          createdAtMs: tsToMs(raw.createdAt),
        };
      });
      onData(items);
    },
    (err) => {
      console.warn('Community replies listener error:', err);
      onError?.(err);
    },
  );
}

export async function fetchRepliesOnce(postId) {
  const q = query(collection(db, 'posts', postId, 'replies'), orderBy('createdAt', 'asc'), limit(20));
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      authorId: String(raw.authorId || ''),
      authorName: String(raw.authorName || 'Sahabat Tide'),
      ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto ? { authorPhoto: raw.authorPhoto } : {}),
      ...(typeof raw.authorSticker === 'string' && raw.authorSticker ? { authorSticker: raw.authorSticker } : {}),
      content: String(raw.content || ''),
      anonymous: Boolean(raw.anonymous),
      createdAtMs: tsToMs(raw.createdAt),
    };
  });
}

export async function createPost(input) {
  const cleanContent = String(input.content || '').trim().slice(0, 500);
  if (!cleanContent) throw new Error('Isi postingan tidak boleh kosong.');
  const ref = doc(collection(db, 'posts'));
  const displayName = input.anonymous ? 'Sahabat Tide' : (String(input.authorName || '').trim() || 'Sahabat Tide').slice(0, 60);
  const safePhoto = input.anonymous ? '' : sanitizeAvatarUrl(input.authorPhoto);
  const safeImage = sanitizeImageData(input.imageData);
  const payload = {
    authorId: input.authorId,
    authorName: displayName,
    content: cleanContent,
    topic: input.topic || 'umum',
    anonymous: Boolean(input.anonymous),
    upCount: 0,
    downCount: 0,
    reportCount: 0,
    replyCount: 0,
    createdAt: serverTimestamp(),
  };
  if (safePhoto) payload.authorPhoto = safePhoto.slice(0, 500);
  if (!input.anonymous && input.authorSticker) payload.authorSticker = String(input.authorSticker).slice(0, 32);
  if (safeImage) payload.imageData = safeImage;
  await setDoc(ref, payload);
  return ref.id;
}

export async function deletePost(postId) {
  await deleteDoc(doc(db, 'posts', postId));
}

export async function fetchUserVotes(postIds, userId) {
  const votes = new Map();
  if (!userId || !postIds.length) return votes;
  const results = await Promise.allSettled(postIds.map((pid) => getDoc(doc(db, 'posts', pid, 'votes', userId))));
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled' && res.value.exists()) {
      const val = res.value.data()?.value;
      if (val === 1 || val === -1) votes.set(postIds[idx], val);
    }
  });
  return votes;
}

export async function castPostVote(postId, userId, prevVote, nextVote) {
  if (prevVote === nextVote) return;
  const postRef = doc(db, 'posts', postId);
  const voteRef = doc(db, 'posts', postId, 'votes', userId);
  const batch = writeBatch(db);
  const upDelta = (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0);
  const downDelta = (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0);
  if (nextVote === 0) {
    batch.delete(voteRef);
  } else {
    batch.set(voteRef, { userId, value: nextVote, updatedAt: serverTimestamp() });
  }
  batch.update(postRef, {
    upCount: increment(upDelta),
    downCount: increment(downDelta),
  });
  await batch.commit();
}

export async function fetchUserReportedPostIds(postIds, userId) {
  const reported = new Set();
  if (!userId || !postIds.length) return reported;
  const results = await Promise.allSettled(postIds.map((pid) => getDoc(doc(db, 'posts', pid, 'reports', userId))));
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled' && res.value.exists()) reported.add(postIds[idx]);
  });
  return reported;
}

export async function reportPost(postId, userId, reason, note = '') {
  const postRef = doc(db, 'posts', postId);
  const reportRef = doc(db, 'posts', postId, 'reports', userId);
  const batch = writeBatch(db);
  batch.set(reportRef, {
    userId,
    reason,
    note: String(note || '').trim().slice(0, 200),
    createdAt: serverTimestamp(),
  });
  batch.update(postRef, { reportCount: increment(1) });
  await batch.commit();
}

export async function createReply(postId, input) {
  const cleanContent = String(input.content || '').trim().slice(0, 300);
  if (!cleanContent) throw new Error('Balasan tidak boleh kosong.');
  const postRef = doc(db, 'posts', postId);
  const replyRef = doc(collection(db, 'posts', postId, 'replies'));
  const displayName = input.anonymous ? 'Sahabat Tide' : (String(input.authorName || '').trim() || 'Sahabat Tide').slice(0, 60);
  const safePhoto = input.anonymous ? '' : sanitizeAvatarUrl(input.authorPhoto);
  const payload = {
    authorId: input.authorId,
    authorName: displayName,
    content: cleanContent,
    anonymous: Boolean(input.anonymous),
    createdAt: serverTimestamp(),
  };
  if (safePhoto) payload.authorPhoto = safePhoto.slice(0, 500);
  const sticker = input.anonymous ? '' : String(input.authorSticker || '').slice(0, 32);
  const commit = (data) => {
    const batch = writeBatch(db);
    batch.set(replyRef, data);
    batch.update(postRef, { replyCount: increment(1) });
    return batch.commit();
  };
  try {
    await commit(sticker ? { ...payload, authorSticker: sticker } : payload);
  } catch (err) {
    if (!sticker || err?.code !== 'permission-denied') throw err;
    await commit(payload);
  }
}

export async function deleteReply(postId, replyId) {
  const postRef = doc(db, 'posts', postId);
  const replyRef = doc(db, 'posts', postId, 'replies', replyId);
  const batch = writeBatch(db);
  batch.delete(replyRef);
  batch.update(postRef, { replyCount: increment(-1) });
  await batch.commit();
}

export async function askCommunityAI(params) {
  const res = await fetch(`${API_URL}/api/community-ai`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error || 'AI gagal memeriksa utas. Coba lagi sebentar.');
  }
  return {
    mode: params.mode,
    verdict: typeof body.verdict === 'string' ? body.verdict : undefined,
    answer: String(body.answer || ''),
    sources: Array.isArray(body.sources) ? body.sources : [],
  };
}
