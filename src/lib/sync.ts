import {toDay} from './cycle';
import {EMPTY, readBackup} from './backup';

// Validasi data dari Firestore atau cadangan sebelum digabung ke state lokal.
export function fromServer(remote: any) {
  const clean = remote && readBackup(JSON.stringify({...remote, app: 'tide'}));
  if (!clean) return null;
  return {...clean, updatedAt: remote.updatedAt || Date.now()};
}

// Saat masuk akun: gabungkan catatan lokal ke cloud tanpa menimpa riwayat yang sudah ada.
export function mergeOnLogin(local: any, remote: any, uid: string) {
  const safeLocal = local || EMPTY;
  const mine = !safeLocal.example && (!safeLocal.owner || safeLocal.owner === uid);
  if (!remote) return {...(mine ? safeLocal : EMPTY), owner: uid};
  if (!mine) return {...remote, owner: uid};
  const periods = [...(Array.isArray(remote.periods) ? remote.periods : [])];
  (safeLocal.periods || []).forEach((p: any) => {
    if (!periods.some((x: any) => Math.abs(toDay(x.start) - toDay(p.start)) < 10)) {
      periods.push(p);
    }
  });
  return {
    ...remote,
    periods,
    logs: {...(remote.logs || {}), ...(safeLocal.logs || {})},
    settings: {...(remote.settings || {}), ...(safeLocal.settings || {})},
    owner: uid,
  };
}
