// Sisi aplikasi untuk Konektor AI: dokumen users/{uid}/private/connector.
import {doc, getDoc, runTransaction, serverTimestamp, setDoc} from 'firebase/firestore';
import {db} from './firebase';
import type {ConnectorChange} from './connector';

const ref = (uid: string) => doc(db, 'users', uid, 'private', 'connector');

export async function loadConnectorInbox(uid: string) {
  const d = (await getDoc(ref(uid))).data() || {};
  const revoked: number = d.revokedAt?.toMillis?.() || 0;
  const links = Object.entries((d.links || {}) as Record<string, number>).filter(([, at]) => at > revoked);
  return {
    changes: (Array.isArray(d.changes) ? d.changes : []) as ConnectorChange[],
    links: Object.fromEntries(links) as Record<string, number>,
  };
}

/** Hapus perubahan yang sudah diterapkan tanpa membuang yang baru masuk. */
export async function ackConnectorChanges(uid: string, ids: string[]) {
  const done = new Set(ids);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref(uid));
    const changes = (snap.data()?.changes || []) as ConnectorChange[];
    tx.update(ref(uid), {changes: changes.filter((c) => !done.has(c.id))});
  });
}

/** Membuat semua token AI yang pernah diberikan tidak berlaku. */
export async function revokeConnector(uid: string) {
  await setDoc(ref(uid), {revokedAt: serverTimestamp(), links: {}}, {merge: true});
}
