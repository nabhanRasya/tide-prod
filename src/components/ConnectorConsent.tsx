// Halaman izin OAuth (/sambungkan): dibuka oleh aplikasi AI saat pengguna menyambungkan Tide.
import {useEffect, useState} from 'react';
import {loadCloud, type Cloud} from '../lib/cloud';
import {BText, Button, C} from './theme';

type Info = {clientName: string; redirectHost: string; canWrite: boolean};

export default function ConnectorConsent() {
  const request = new URLSearchParams(window.location.search).get('request') || '';
  const [info, setInfo] = useState<Info | null>(null);
  const [cloud, setCloud] = useState<Cloud | null>(null);
  const [user, setUser] = useState<Cloud['auth']['currentUser']>(null);
  const [allowWrite, setAllowWrite] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let unsub = () => {};
    fetch(`/oauth/request?request=${encodeURIComponent(request)}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error);
        setInfo(json);
      })
      .catch((e) => setError(e.message || 'Permintaan tidak valid.'));
    loadCloud()
      .then((c) => {
        setCloud(c);
        unsub = c.onAuthStateChanged(c.auth, setUser);
      })
      .catch(() => setError('Gagal memuat layanan masuk. Muat ulang halaman.'));
    return () => unsub();
  }, [request]);

  const signIn = async (provider: 'google' | 'apple') => {
    if (!cloud) return;
    setError('');
    try {
      await (provider === 'google' ? cloud.signInWithGoogle() : cloud.signInWithApple());
    } catch {
      setError('Gagal masuk. Pastikan jendela pop-up diizinkan.');
    }
  };

  const approve = async () => {
    if (!user) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/oauth/approve', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          request,
          refreshToken: user.refreshToken,
          allowWrite,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      window.location.assign(json.redirectTo);
    } catch (e) {
      setError((e as Error).message || 'Gagal memberi izin.');
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-3 p-5">
      <BText variant="body" weight={700} color={C.ink}>
        Sambungkan ke Tide
      </BText>
      {info && (
        <>
          <BText variant="footnote" color={C.ink} style={{lineHeight: 1.5}}>
            <b>{info.clientName}</b> meminta membaca ringkasan siklus dan catatan harianmu. Setelah
            diizinkan, kamu akan kembali ke <b>{info.redirectHost}</b>.
          </BText>
          <BText variant="caption1" color={C.soft} style={{lineHeight: 1.5}}>
            Data yang dibaca diproses oleh penyedia AI tersebut sesuai kebijakan mereka. Akses bisa
            diputus kapan saja di Pengaturan → Konektor AI. Jangan lanjutkan jika bukan kamu yang
            memulai.
          </BText>
          {info.canWrite && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={allowWrite} onChange={(e) => setAllowWrite(e.target.checked)} />
              <BText variant="caption1" color={C.ink}>
                Izinkan juga mencatat haid dan kondisi harian
              </BText>
            </label>
          )}
          {user ? (
            <>
              <BText variant="caption1" color={C.soft}>
                Masuk sebagai {user.email || user.displayName}
              </BText>
              <Button label={busy ? 'Menyambungkan…' : 'Izinkan'} disabled={busy} fill={C.ink} color={C.paper} onPress={() => void approve()} />
              <Button label="Ganti akun" size="sm" onPress={() => void cloud?.signOutAccount()} />
            </>
          ) : (
            <>
              <Button label="Masuk dengan Google" disabled={!cloud} onPress={() => void signIn('google')} />
              <Button label="Masuk dengan Apple" disabled={!cloud} onPress={() => void signIn('apple')} />
            </>
          )}
          <Button label="Batal" size="sm" onPress={() => window.location.assign('/')} />
        </>
      )}
      {!!error && (
        <BText variant="caption1" color={C.danger}>
          {error}
        </BText>
      )}
    </main>
  );
}
