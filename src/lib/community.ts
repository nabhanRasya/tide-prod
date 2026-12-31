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
  type Timestamp,
  writeBatch,
} from 'firebase/firestore';
import {BULAN} from './cycle';
import {db, handleFirestoreError, OperationType} from './firebase';

export type CommunityTopic = 'umum' | 'siklus' | 'mood' | 'tips' | 'cerita';
export type VoteValue = 1 | -1 | 0;
export type ReportReason = 'spam' | 'tidak_pantas' | 'hoaks' | 'pelecehan' | 'lainnya';

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  authorSticker?: string;
  content: string;
  topic: CommunityTopic;
  imageData?: string;
  anonymous: boolean;
  upCount: number;
  downCount: number;
  reportCount: number;
  replyCount: number;
  createdAtMs: number;
}

export interface CommunityReply {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  authorSticker?: string;
  content: string;
  anonymous: boolean;
  createdAtMs: number;
}

export interface CommunityAISource {
  url: string;
  title: string;
}

export interface CommunityAIResponse {
  mode: 'fact_check' | 'ask';
  verdict?: string;
  answer: string;
  sources: CommunityAISource[];
}

export const COMMUNITY_TOPICS: Array<{
  id: CommunityTopic;
  label: string;
  tint: string;
  ink: string;
}> = [
  {id: 'umum', label: 'Umum', tint: '#EEE6FF', ink: '#4A2B8A'},
  {id: 'siklus', label: 'Siklus', tint: '#FFE1EC', ink: '#A91F52'},
  {id: 'mood', label: 'Mood', tint: '#FFECAD', ink: '#7A4D00'},
  {id: 'tips', label: 'Tips', tint: '#D5F5E7', ink: '#0F6E55'},
  {id: 'cerita', label: 'Cerita', tint: '#DDEFFF', ink: '#1E5288'},
];

export const REPORT_REASONS: Array<{id: ReportReason; label: string}> = [
  {id: 'hoaks', label: 'Info keliru / hoaks'},
  {id: 'spam', label: 'Spam / promosi'},
  {id: 'tidak_pantas', label: 'Konten tidak pantas'},
  {id: 'pelecehan', label: 'Menyinggung / pelecehan'},
  {id: 'lainnya', label: 'Lainnya'},
];

export const TOPIC_MAP: Record<CommunityTopic, {label: string; tint: string; ink: string}> =
  COMMUNITY_TOPICS.reduce(
    (acc, item) => {
      acc[item.id] = {label: item.label, tint: item.tint, ink: item.ink};
      return acc;
    },
    {} as Record<CommunityTopic, {label: string; tint: string; ink: string}>,
  );

const IMAGE_DATA_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_DATA_CHARS = 340_000;

function tsToMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

export function formatRelativeTime(ms: number): string {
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

export function sanitizeAvatarUrl(url?: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function sanitizeImageData(data?: unknown): string {
  if (typeof data !== 'string') return '';
  if (data.length < 20 || data.length > 350_000) return '';
  return IMAGE_DATA_RE.test(data) ? data : '';
}

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Pilih file gambar (JPG, PNG, atau WebP).');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran gambar maksimal 12 MB.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar gagal dibaca.'));
      el.src = objectUrl;
    });

    const maxSide = 900;
    const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const qualities = [0.82, 0.7, 0.58, 0.45];
    for (const q of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_IMAGE_DATA_CHARS && IMAGE_DATA_RE.test(dataUrl)) {
        return dataUrl;
      }
    }

    // Fallback smaller scale if still above limit
    canvas.width = Math.max(1, Math.round(width * 0.7));
    canvas.height = Math.max(1, Math.round(height * 0.7));
    const ctx2 = canvas.getContext('2d');
    if (ctx2) {
      ctx2.fillStyle = '#FFFFFF';
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
      ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
      const smaller = canvas.toDataURL('image/jpeg', 0.6);
      if (smaller.length <= MAX_IMAGE_DATA_CHARS && IMAGE_DATA_RE.test(smaller)) {
        return smaller;
      }
    }

    throw new Error('Gambar terlalu besar setelah dikompres. Coba gambar lain.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function subscribePosts(
  onData: (posts: CommunityPost[]) => void,
  onError: (err: Error) => void,
  maxCount = 40,
): () => void {
  const q = query(
    collection(db, 'posts'),
    orderBy('createdAt', 'desc'),
    limit(Math.min(60, Math.max(1, maxCount))),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CommunityPost[] = snap.docs.map((d) => {
        const raw = d.data();
        const topic: CommunityTopic =
          raw.topic && TOPIC_MAP[raw.topic as CommunityTopic]
            ? (raw.topic as CommunityTopic)
            : 'umum';
        const imageData = sanitizeImageData(raw.imageData);
        return {
          id: d.id,
          authorId: String(raw.authorId || ''),
          authorName: String(raw.authorName || 'Sahabat Tide'),
          ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto
            ? {authorPhoto: raw.authorPhoto}
            : {}),
          ...(typeof raw.authorSticker === 'string' && raw.authorSticker
            ? {authorSticker: raw.authorSticker}
            : {}),
          content: String(raw.content || ''),
          topic,
          ...(imageData ? {imageData} : {}),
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
      console.error('Community posts listener error:', err);
      onError(err);
    },
  );
}

export function subscribeReplies(
  postId: string,
  onData: (replies: CommunityReply[]) => void,
  onError: (err: Error) => void,
): () => void {
  const q = query(
    collection(db, 'posts', postId, 'replies'),
    orderBy('createdAt', 'asc'),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CommunityReply[] = snap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          authorId: String(raw.authorId || ''),
          authorName: String(raw.authorName || 'Sahabat Tide'),
          ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto
            ? {authorPhoto: raw.authorPhoto}
            : {}),
          ...(typeof raw.authorSticker === 'string' && raw.authorSticker
            ? {authorSticker: raw.authorSticker}
            : {}),
          content: String(raw.content || ''),
          anonymous: Boolean(raw.anonymous),
          createdAtMs: tsToMs(raw.createdAt),
        };
      });
      onData(items);
    },
    (err) => {
      console.error('Community replies listener error:', err);
      onError(err);
    },
  );
}

export async function fetchRepliesOnce(postId: string): Promise<CommunityReply[]> {
  const q = query(
    collection(db, 'posts', postId, 'replies'),
    orderBy('createdAt', 'asc'),
    limit(20),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const raw = d.data();
    return {
      id: d.id,
      authorId: String(raw.authorId || ''),
      authorName: String(raw.authorName || 'Sahabat Tide'),
      ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto
        ? {authorPhoto: raw.authorPhoto}
        : {}),
      ...(typeof raw.authorSticker === 'string' && raw.authorSticker
        ? {authorSticker: raw.authorSticker}
        : {}),
      content: String(raw.content || ''),
      anonymous: Boolean(raw.anonymous),
      createdAtMs: tsToMs(raw.createdAt),
    };
  });
}

export async function createPost(input: {
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  authorSticker?: string;
  content: string;
  topic: CommunityTopic;
  imageData?: string;
  anonymous: boolean;
}): Promise<string> {
  const cleanContent = input.content.trim().slice(0, 500);
  if (!cleanContent) throw new Error('Isi postingan tidak boleh kosong.');
  const ref = doc(collection(db, 'posts'));
  const displayName = input.anonymous
    ? 'Sahabat Tide'
    : (input.authorName.trim() || 'Sahabat Tide').slice(0, 60);
  const safePhoto = input.anonymous ? '' : sanitizeAvatarUrl(input.authorPhoto);
  const safeImage = sanitizeImageData(input.imageData);
  const payload: Record<string, unknown> = {
    authorId: input.authorId,
    authorName: displayName,
    content: cleanContent,
    topic: input.topic,
    anonymous: input.anonymous,
    upCount: 0,
    downCount: 0,
    reportCount: 0,
    replyCount: 0,
    createdAt: serverTimestamp(),
  };
  if (safePhoto) payload.authorPhoto = safePhoto.slice(0, 500);
  if (!input.anonymous && input.authorSticker) {
    payload.authorSticker = input.authorSticker.slice(0, 32);
  }
  if (safeImage) payload.imageData = safeImage;

  try {
    await setDoc(ref, payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${ref.id}`);
  }
}

export async function deletePost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchUserVotes(
  postIds: string[],
  userId: string,
): Promise<Map<string, 1 | -1>> {
  const votes = new Map<string, 1 | -1>();
  if (!userId || !postIds.length) return votes;
  const results = await Promise.allSettled(
    postIds.map((pid) => getDoc(doc(db, 'posts', pid, 'votes', userId))),
  );
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled' && res.value.exists()) {
      const val = res.value.data()?.value;
      if (val === 1 || val === -1) {
        votes.set(postIds[idx], val);
      }
    }
  });
  return votes;
}

export async function castPostVote(
  postId: string,
  userId: string,
  prevVote: VoteValue,
  nextVote: VoteValue,
): Promise<void> {
  if (prevVote === nextVote) return;
  const postRef = doc(db, 'posts', postId);
  const voteRef = doc(db, 'posts', postId, 'votes', userId);
  const batch = writeBatch(db);

  const upDelta = (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0);
  const downDelta = (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0);

  if (nextVote === 0) {
    batch.delete(voteRef);
  } else {
    batch.set(voteRef, {
      userId,
      value: nextVote,
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(postRef, {
    upCount: increment(upDelta),
    downCount: increment(downDelta),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `posts/${postId}/votes/${userId}`);
  }
}

export async function fetchUserReportedPostIds(
  postIds: string[],
  userId: string,
): Promise<Set<string>> {
  const reported = new Set<string>();
  if (!userId || !postIds.length) return reported;
  const results = await Promise.allSettled(
    postIds.map((pid) => getDoc(doc(db, 'posts', pid, 'reports', userId))),
  );
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled' && res.value.exists()) {
      reported.add(postIds[idx]);
    }
  });
  return reported;
}

export async function reportPost(
  postId: string,
  userId: string,
  reason: ReportReason,
  note = '',
): Promise<void> {
  const postRef = doc(db, 'posts', postId);
  const reportRef = doc(db, 'posts', postId, 'reports', userId);
  const batch = writeBatch(db);
  batch.set(reportRef, {
    userId,
    reason,
    note: note.trim().slice(0, 200),
    createdAt: serverTimestamp(),
  });
  batch.update(postRef, {
    reportCount: increment(1),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/reports/${userId}`);
  }
}

export async function createReply(
  postId: string,
  input: {
    authorId: string;
    authorName: string;
    authorPhoto?: string;
    authorSticker?: string;
    content: string;
    anonymous: boolean;
  },
): Promise<void> {
  const cleanContent = input.content.trim().slice(0, 300);
  if (!cleanContent) throw new Error('Balasan tidak boleh kosong.');
  const postRef = doc(db, 'posts', postId);
  const replyRef = doc(collection(db, 'posts', postId, 'replies'));
  const displayName = input.anonymous
    ? 'Sahabat Tide'
    : (input.authorName.trim() || 'Sahabat Tide').slice(0, 60);
  const safePhoto = input.anonymous ? '' : sanitizeAvatarUrl(input.authorPhoto);
  const payload: Record<string, unknown> = {
    authorId: input.authorId,
    authorName: displayName,
    content: cleanContent,
    anonymous: input.anonymous,
    createdAt: serverTimestamp(),
  };
  if (safePhoto) payload.authorPhoto = safePhoto.slice(0, 500);
  const sticker = input.anonymous ? '' : (input.authorSticker || '').slice(0, 32);

  const commit = (data: Record<string, unknown>) => {
    const batch = writeBatch(db);
    batch.set(replyRef, data);
    batch.update(postRef, {replyCount: increment(1)});
    return batch.commit();
  };
  try {
    try {
      await commit(sticker ? {...payload, authorSticker: sticker} : payload);
    } catch (err) {
      // Aturan Firestore lama belum mengenal authorSticker: kirim tanpa stiker.
      if (!sticker || (err as {code?: string}).code !== 'permission-denied') throw err;
      await commit(payload);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${postId}/replies/${replyRef.id}`);
  }
}

export async function deleteReply(postId: string, replyId: string): Promise<void> {
  const postRef = doc(db, 'posts', postId);
  const replyRef = doc(db, 'posts', postId, 'replies', replyId);
  const batch = writeBatch(db);
  batch.delete(replyRef);
  batch.update(postRef, {replyCount: increment(-1)});
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${postId}/replies/${replyId}`);
  }
}

export async function askCommunityAI(params: {
  mode: 'fact_check' | 'ask';
  postContent: string;
  topic: CommunityTopic;
  authorName: string;
  replies?: Array<{authorName: string; content: string}>;
  imageData?: string;
  question?: string;
}): Promise<CommunityAIResponse> {
  const res = await fetch('/api/community-ai', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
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
