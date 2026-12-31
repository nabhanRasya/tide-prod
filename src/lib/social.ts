import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  type CommunityPost,
  type CommunityTopic,
  sanitizeImageData,
  TOPIC_MAP,
} from './community';
import {
  type CycleGoal,
  db,
  handleFirestoreError,
  OperationType,
  type ProfileBgEffect,
  type PublicProfile,
  safeProfilePhotoUrl,
  type ThemeMood,
} from './firebase';

export type FriendshipStatus = 'pending' | 'accepted';

export interface FriendshipRecord {
  id: string;
  users: [string, string];
  requesterId: string;
  recipientId: string;
  status: FriendshipStatus;
  requesterName: string;
  recipientName: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserReplyHistoryItem {
  id: string;
  postId: string;
  postAuthorName: string;
  postContent: string;
  postTopic: CommunityTopic;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  content: string;
  anonymous: boolean;
  createdAtMs: number;
}

export interface UserActivity {
  posts: CommunityPost[];
  replies: UserReplyHistoryItem[];
}

function tsToMs(val: unknown): number {
  if (!val) return Date.now();
  if (typeof val === 'number') return val;
  if (typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return Date.now();
}

function parsePublicProfile(uid: string, raw: Record<string, any>): PublicProfile {
  const goal: CycleGoal =
    raw.cycleGoal === 'seimbang' ||
    raw.cycleGoal === 'kesehatan' ||
    raw.cycleGoal === 'promil'
      ? raw.cycleGoal
      : 'pantau';
  const mood: ThemeMood =
    raw.themeMood === 'lilac' || raw.themeMood === 'sage' || raw.themeMood === 'sun'
      ? raw.themeMood
      : 'rose';
  const bg: ProfileBgEffect =
    raw.bgEffect === 'twinkle' ||
    raw.bgEffect === 'aurora' ||
    raw.bgEffect === 'blossom' ||
    raw.bgEffect === 'lunar' ||
    raw.bgEffect === 'prism'
      ? raw.bgEffect
      : 'classic';

  return {
    uid,
    displayName: String(raw.displayName || 'Sahabat Tide'),
    bio: String(raw.bio || ''),
    cycleGoal: goal,
    ...(typeof raw.favoriteSticker === 'string' && raw.favoriteSticker
      ? {favoriteSticker: raw.favoriteSticker}
      : {}),
    themeMood: mood,
    bgEffect: bg,
    ...(typeof raw.photoURL === 'string' && raw.photoURL
      ? {photoURL: safeProfilePhotoUrl(raw.photoURL)}
      : {}),
  };
}

export async function fetchPublicProfile(uid: string): Promise<PublicProfile | null> {
  if (!uid || !/^[a-zA-Z0-9_\-]+$/.test(uid)) return null;
  try {
    const snap = await getDoc(doc(db, 'public_profiles', uid));
    if (!snap.exists()) return null;
    return parsePublicProfile(uid, snap.data());
  } catch (err) {
    console.error('Failed to fetch public profile:', err);
    return null;
  }
}

export async function listPublicProfiles(maxCount = 24): Promise<PublicProfile[]> {
  try {
    const q = query(
      collection(db, 'public_profiles'),
      limit(Math.min(30, Math.max(1, maxCount))),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => parsePublicProfile(d.id, d.data()));
  } catch (err) {
    console.error('Failed to list public profiles:', err);
    return [];
  }
}

function parsePostDoc(id: string, raw: Record<string, any>): CommunityPost {
  const topic: CommunityTopic =
    raw.topic && TOPIC_MAP[raw.topic as CommunityTopic]
      ? (raw.topic as CommunityTopic)
      : 'umum';
  const imageData = sanitizeImageData(raw.imageData);
  return {
    id,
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
}

export async function fetchUserActivity(
  targetUid: string,
  includeAnonymous: boolean,
): Promise<UserActivity> {
  if (!targetUid || !/^[a-zA-Z0-9_\-]+$/.test(targetUid)) {
    return {posts: [], replies: []};
  }

  const [ownPostsSnap, recentPostsSnap] = await Promise.all([
    getDocs(query(collection(db, 'posts'), where('authorId', '==', targetUid), limit(50))),
    getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(35))),
  ]);

  const allUserPosts = ownPostsSnap.docs
    .map((d) => parsePostDoc(d.id, d.data()))
    .sort((a, b) => b.createdAtMs - a.createdAtMs);

  const visiblePosts = allUserPosts.filter((p) => includeAnonymous || !p.anonymous);

  // Deduplicate post metadata to scan for comments authored by targetUid
  const postLookup = new Map<string, CommunityPost>();
  allUserPosts.forEach((p) => postLookup.set(p.id, p));
  recentPostsSnap.docs.forEach((d) => {
    if (!postLookup.has(d.id)) {
      postLookup.set(d.id, parsePostDoc(d.id, d.data()));
    }
  });

  const postsToCheck = Array.from(postLookup.values()).filter((p) => p.replyCount > 0);
  const replyResults = await Promise.allSettled(
    postsToCheck.map(async (p) => {
      const rSnap = await getDocs(
        query(
          collection(db, 'posts', p.id, 'replies'),
          where('authorId', '==', targetUid),
          limit(20),
        ),
      );
      return rSnap.docs
        .map((rd): UserReplyHistoryItem => {
          const raw = rd.data();
          return {
            id: rd.id,
            postId: p.id,
            postAuthorName: p.anonymous ? 'Sahabat Tide' : p.authorName,
            postContent: p.content,
            postTopic: p.topic,
            authorId: String(raw.authorId || ''),
            authorName: String(raw.authorName || 'Sahabat Tide'),
            ...(typeof raw.authorPhoto === 'string' && raw.authorPhoto
              ? {authorPhoto: raw.authorPhoto}
              : {}),
            content: String(raw.content || ''),
            anonymous: Boolean(raw.anonymous),
            createdAtMs: tsToMs(raw.createdAt),
          };
        })
        .filter((r) => includeAnonymous || !r.anonymous);
    }),
  );

  const replies: UserReplyHistoryItem[] = [];
  replyResults.forEach((res) => {
    if (res.status === 'fulfilled') {
      replies.push(...res.value);
    }
  });
  replies.sort((a, b) => b.createdAtMs - a.createdAtMs);

  return {posts: visiblePosts, replies};
}

export function friendshipPairId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('_');
}

export function subscribeFriendships(
  uid: string,
  onData: (list: FriendshipRecord[]) => void,
  onError?: (err: Error) => void,
): () => void {
  if (!uid) {
    onData([]);
    return () => {};
  }
  const q = query(
    collection(db, 'friendships'),
    where('users', 'array-contains', uid),
    limit(60),
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: FriendshipRecord[] = snap.docs
        .map((d) => {
          const raw = d.data();
          const users = Array.isArray(raw.users) ? raw.users.map(String) : [];
          if (users.length !== 2) return null;
          return {
            id: d.id,
            users: [users[0], users[1]] as [string, string],
            requesterId: String(raw.requesterId || ''),
            recipientId: String(raw.recipientId || ''),
            status: (raw.status === 'accepted' ? 'accepted' : 'pending') as FriendshipStatus,
            requesterName: String(raw.requesterName || 'Sahabat Tide'),
            recipientName: String(raw.recipientName || 'Sahabat Tide'),
            createdAtMs: tsToMs(raw.createdAt),
            updatedAtMs: tsToMs(raw.updatedAt),
          };
        })
        .filter((item): item is FriendshipRecord => item !== null)
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(items);
    },
    (err) => {
      console.error('Friendships listener error:', err);
      onError?.(err);
    },
  );
}

export async function sendFriendRequest(
  me: {uid: string; name: string},
  target: {uid: string; name: string},
): Promise<void> {
  if (!me.uid || !target.uid || me.uid === target.uid) return;
  const pairId = friendshipPairId(me.uid, target.uid);
  const users = [me.uid, target.uid].sort();
  const path = `friendships/${pairId}`;
  try {
    await setDoc(doc(db, 'friendships', pairId), {
      users,
      requesterId: me.uid,
      recipientId: target.uid,
      status: 'pending',
      requesterName: (me.name || 'Sahabat Tide').trim().slice(0, 60) || 'Sahabat Tide',
      recipientName: (target.name || 'Sahabat Tide').trim().slice(0, 60) || 'Sahabat Tide',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function acceptFriendRequest(pairId: string): Promise<void> {
  const path = `friendships/${pairId}`;
  try {
    await updateDoc(doc(db, 'friendships', pairId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function removeFriendship(pairId: string): Promise<void> {
  const path = `friendships/${pairId}`;
  try {
    await deleteDoc(doc(db, 'friendships', pairId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
