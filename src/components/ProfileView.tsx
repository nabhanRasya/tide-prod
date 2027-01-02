import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Award, CalendarDays, Camera, Cloud, FileText, HeartPulse, MessageSquareText, PenLine, Share2, Smile, Target, User as UserIcon} from 'lucide-react';
import {unlocked} from '../lib/achievements';
import {formatRelativeTime, TOPIC_MAP} from '../lib/community';
import {hasLog, stats} from '../lib/cycle';
import {
  CYCLE_GOALS,
  compressAvatarFile,
  safeProfilePhotoUrl,
  type CycleGoal,
  type User,
  type UserProfile,
} from '../lib/firebase';
import {HEALTH_CONDITIONS, readHealth, writeHealth, type HealthProfile} from '../lib/health';
import {fetchUserActivity, type UserActivity} from '../lib/social';
import {formatAuthError, ProviderButton} from './AuthButtons';
import {FadeIn} from './motion';
import {inputStyle, PrimaryButton, Row, RowGroup, Sheet} from './Sheet';
import {LiveSticker, STICKER_IDS, StickerPicker} from './stickers';
import {CardSkeleton} from './skeleton';
import {C, Chip} from './theme';

type SheetId = 'photo' | 'name' | 'bio' | 'year' | 'sticker' | 'goal' | 'health' | 'activity' | 'account';

const hint: React.CSSProperties = {color: C.soft, fontSize: 13, lineHeight: 1.55, margin: '12px 0 0'};
const fieldLabel = 'flex flex-col gap-1.5 text-footnote font-semibold';
const secondary: React.CSSProperties = {
  minHeight: 46,
  width: '100%',
  borderRadius: 16,
  border: `1px solid ${C.line}`,
  backgroundColor: C.card,
  color: C.ink,
  fontSize: 14,
  fontWeight: 700,
};

export const ProfileView = React.memo(function ProfileView({
  data,
  user,
  profile,
  syncState,
  onSaveProfile,
  onGoogleSignIn,
  onAppleSignIn,
  onSignOut,
  onBack,
  gotIds,
  onGoTab,
  onShareApp,
  onOpenMissions,
}: {
  data: any;
  user: User | null;
  profile: UserProfile;
  syncState: 'idle' | 'saving' | 'saved' | 'error';
  onSaveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onAppleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
  gotIds?: string[];
  onGoTab?: (t: 'Komunitas' | 'Riwayat') => void;
  onShareApp?: () => Promise<void>;
  onOpenMissions?: () => void;
}) {
  const [open, setOpen] = useState<SheetId | null>(null);
  const [draft, setDraft] = useState('');
  const [health, setHealth] = useState<HealthProfile>(readHealth);
  const [healthDraft, setHealthDraft] = useState<HealthProfile>(health);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const [activity, setActivity] = useState<UserActivity>({posts: [], replies: []});
  const [activityState, setActivityState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');

  const loadActivity = useCallback(async (uid: string) => {
    setActivityState('loading');
    try {
      setActivity(await fetchUserActivity(uid, true));
      setActivityState('done');
    } catch {
      setActivityState('error');
    }
  }, []);

  useEffect(() => {
    setActivity({posts: [], replies: []});
    setActivityState('idle');
  }, [user?.uid]);

  const show = (id: SheetId, value = '') => {
    setDraft(value);
    setError('');
    if (id === 'health') setHealthDraft(health);
    setOpen(id);
    if (id === 'activity' && user?.uid) void loadActivity(user.uid);
  };
  const close = () => setOpen(null);

  const save = async (patch: Partial<UserProfile>) => {
    setBusy(true);
    setError('');
    try {
      await onSaveProfile(patch);
      close();
    } catch {
      setError('Gagal menyimpan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const gotStickers = useMemo(() => gotIds ?? (unlocked(data) as string[]), [gotIds, data]);
  const favorite = profile.favoriteSticker || null;
  const stickerOptions = STICKER_IDS.filter((id) => gotStickers.includes(id) || id === favorite);

  const numbers = useMemo(() => {
    const s = stats(data.periods || [], data.settings || {});
    return [
      {label: 'Haid tercatat', value: (data.periods || []).length},
      {label: 'Rata-rata siklus', value: `${s.cycle} hr`},
      {label: 'Hari jurnal', value: Object.values(data.logs || {}).filter((l: any) => hasLog(l)).length},
    ];
  }, [data.periods, data.settings, data.logs]);

  const customPhoto = safeProfilePhotoUrl(profile.photoURL);
  const providerPhoto = safeProfilePhotoUrl(user?.photoURL || undefined);
  const photo = customPhoto || providerPhoto;
  const name = profile.displayName || '';
  const goal = CYCLE_GOALS.find((g) => g.id === (profile.cycleGoal || 'pantau'));
  const providerLabel = profile.provider === 'apple.com' ? 'Apple' : profile.provider === 'google.com' ? 'Google' : 'akun';
  const syncLabel =
    syncState === 'saving' ? 'Menyimpan…' : syncState === 'error' ? 'Gagal sinkron' : 'Tersinkron';

  const healthFilled = [
    health.heightCm,
    health.weightKg,
    health.conditions.length,
    health.allergies,
    health.medications,
  ].filter(Boolean).length;

  const submitName = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim().slice(0, 60);
    if (!clean) setError('Nama tidak boleh kosong.');
    else void save({displayName: clean});
  };

  const submitYear = (e: React.FormEvent) => {
    e.preventDefault();
    const year = Number(draft);
    const max = new Date().getFullYear() - 7;
    if (!Number.isInteger(year) || year < 1950 || year > max) setError(`Tahun lahir harus antara 1950 dan ${max}.`);
    else void save({birthYear: year});
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      await onSaveProfile({photoURL: await compressAvatarFile(file)});
      close();
    } catch (err: any) {
      setError(err?.message || 'Gagal mengunggah foto.');
    } finally {
      setBusy(false);
    }
  };

  const submitHealth = (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeHealth(healthDraft)) {
      setError('Data tidak bisa disimpan di perangkat ini.');
      return;
    }
    setHealth(readHealth());
    close();
  };

  const signIn = async (provider: 'google' | 'apple') => {
    setBusy(true);
    setError('');
    try {
      await (provider === 'google' ? onGoogleSignIn() : onAppleSignIn());
      close();
    } catch (err) {
      setError(formatAuthError(err, provider));
    } finally {
      setBusy(false);
    }
  };

  const errorLine = !!error && (
    <p role="alert" style={{...hint, color: C.danger, fontWeight: 600}}>
      {error}
    </p>
  );

  const activityItems = [
    ...activity.posts.map((p) => ({key: p.id, kind: 'Utas', topic: p.topic, text: p.content, at: p.createdAtMs})),
    ...activity.replies.map((r) => ({key: `${r.postId}_${r.id}`, kind: 'Komentar', topic: r.postTopic, text: r.content, at: r.createdAtMs})),
  ].sort((a, b) => b.at - a.at);

  return (
    <FadeIn className="mx-auto w-full max-w-[860px]">
      <div className="mb-5 hidden items-center justify-between md:flex">
        <h1 className="font-display m-0 text-title1 font-bold tracking-[-0.025em]" style={{color: C.ink}}>
          Profil
        </h1>
        <button type="button" onClick={onBack} className="bk-press rounded-xl px-3 py-2 text-footnote font-semibold" style={{border: `1px solid ${C.line}`, background: C.card, color: C.ink}}>
          Kembali
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="flex flex-col gap-3 md:sticky md:top-24">
          <header className="flex flex-col items-center rounded-3xl px-5 py-6 text-center" style={{backgroundColor: C.card, border: `1px solid ${C.line}`}}>
            <button type="button" onClick={() => show('photo')} aria-label="Ubah foto profil" className="bk-press relative rounded-full border-none bg-transparent p-0">
              {photo ? (
                <img src={photo} alt="" referrerPolicy="no-referrer" className="h-24 w-24 rounded-full object-cover" />
              ) : (
                <span className="font-display flex h-24 w-24 items-center justify-center rounded-full text-large-title font-bold" style={{backgroundColor: C.muted, color: C.ink}}>
                  {(name || 'T').slice(0, 1).toUpperCase()}
                </span>
              )}
              <span aria-hidden="true" className="absolute -right-0.5 -bottom-0.5 flex h-8 w-8 items-center justify-center rounded-full" style={{backgroundColor: C.berry, color: C.onBerry, border: `2px solid ${C.card}`}}>
                <Camera size={14} />
              </span>
              {favorite && (
                <span className="absolute -bottom-1 -left-2">
                  <LiveSticker id={favorite} size={30} />
                </span>
              )}
            </button>
            <h2 className="font-display mt-3 mb-0 max-w-full text-title2 font-bold break-words" style={{color: C.ink}}>
              {name || 'Sahabat Tide'}
            </h2>
            {profile.bio?.trim() && (
              <p className="mt-1 mb-0 max-w-full text-footnote break-words" style={{color: C.soft}}>
                {profile.bio}
              </p>
            )}
            <p className="mt-2 mb-0 max-w-full text-caption1 font-semibold break-words" style={{color: C.soft}}>
              {user ? `${user.email || providerLabel} · ${syncLabel}` : 'Tersimpan di perangkat ini'}
            </p>
          </header>

          <dl className="m-0 grid grid-cols-3 rounded-2xl py-3" style={{backgroundColor: C.card, border: `1px solid ${C.line}`}}>
            {numbers.map((n, i) => (
              <div key={n.label} className="flex flex-col-reverse px-2 text-center" style={{borderLeft: i ? `1px solid ${C.line}` : 'none'}}>
                <dt className="text-caption2" style={{color: C.soft}}>{n.label}</dt>
                <dd className="font-display m-0 text-title3 font-bold tabular-nums" style={{color: C.ink}}>{n.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col gap-5">
          <RowGroup title="Data diri">
            <Row Icon={UserIcon} label="Nama panggilan" value={name || 'Belum diisi'} onPress={() => show('name', name)} />
            <Row Icon={PenLine} label="Bio" value={profile.bio?.trim() || 'Belum diisi'} onPress={() => show('bio', profile.bio || '')} />
            <Row Icon={CalendarDays} label="Tahun lahir" value={profile.birthYear ? String(profile.birthYear) : 'Belum diisi'} onPress={() => show('year', profile.birthYear ? String(profile.birthYear) : '')} />
            {stickerOptions.length > 0 && <Row Icon={Smile} label="Stiker avatar" value={favorite ? 'Terpasang' : 'Tidak dipakai'} onPress={() => show('sticker')} />}
          </RowGroup>

          <RowGroup title="Kesehatan">
            <Row Icon={Target} label="Tujuan siklus" value={goal?.label} onPress={() => show('goal')} />
            <Row Icon={HeartPulse} label="Data kesehatan" value={healthFilled ? `${healthFilled} data terisi` : 'Tinggi, berat, kondisi, alergi, obat'} onPress={() => show('health')} />
            {onGoTab && <Row Icon={FileText} label="Laporan untuk dokter" value="Buka di Riwayat" onPress={() => onGoTab('Riwayat')} />}
          </RowGroup>

          <RowGroup title="Aktivitas">
            <Row Icon={MessageSquareText} label="Utas dan komentar" value="Kirimanmu di Komunitas" onPress={() => show('activity')} />
            {onOpenMissions && <Row Icon={Award} label="Misi dan stiker" value={`${gotStickers.length} dari ${STICKER_IDS.length} terbuka`} onPress={onOpenMissions} />}
          </RowGroup>

          <RowGroup title="Akun">
            <Row Icon={Cloud} label="Akun dan sinkronisasi" value={user ? `Masuk dengan ${providerLabel}` : 'Belum masuk'} onPress={() => show('account')} />
            {onShareApp && <Row Icon={Share2} label="Bagikan Tide" onPress={() => void onShareApp()} />}
          </RowGroup>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => void handlePhoto(e)} style={{display: 'none'}} />

      <Sheet open={open === 'photo'} onClose={close} title="Foto profil" description="JPG, PNG, atau WebP">
        <div className="flex flex-col gap-3">
          <PrimaryButton disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy ? 'Memproses…' : photo ? 'Ganti foto' : 'Unggah foto'}
          </PrimaryButton>
          {profile.photoURL?.startsWith('data:') && (
            <button type="button" disabled={busy} style={secondary} onClick={() => void save({photoURL: ''})}>
              {providerPhoto ? 'Pakai foto akun' : 'Hapus foto'}
            </button>
          )}
        </div>
        {errorLine}
      </Sheet>

      <Sheet open={open === 'name'} onClose={close} title="Nama panggilan">
        <form onSubmit={submitName} className="flex flex-col gap-3">
          <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={60} aria-label="Nama panggilan" style={inputStyle} />
          <PrimaryButton type="submit" disabled={busy}>Simpan</PrimaryButton>
        </form>
        {errorLine}
      </Sheet>

      <Sheet open={open === 'bio'} onClose={close} title="Bio">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void save({bio: draft.trim().slice(0, 160)});
          }}
          className="flex flex-col gap-3"
        >
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={160} rows={3} aria-label="Bio" style={{...inputStyle, resize: 'none'}} />
          <span className="text-right text-caption1 tabular-nums" style={{color: C.soft}}>{draft.length}/160</span>
          <PrimaryButton type="submit" disabled={busy}>Simpan</PrimaryButton>
        </form>
        {errorLine}
      </Sheet>

      <Sheet open={open === 'year'} onClose={close} title="Tahun lahir">
        <form onSubmit={submitYear} className="flex flex-col gap-3">
          <input value={draft} onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="2000" aria-label="Tahun lahir" style={inputStyle} />
          <PrimaryButton type="submit" disabled={busy}>Simpan</PrimaryButton>
        </form>
        {errorLine}
      </Sheet>

      <Sheet open={open === 'sticker'} onClose={close} title="Stiker avatar">
        <StickerPicker ids={stickerOptions} value={favorite} onPick={(id) => void save({favoriteSticker: id || ''})} />
        {errorLine}
      </Sheet>

      <Sheet open={open === 'goal'} onClose={close} title="Tujuan siklus">
        <div className="flex flex-wrap gap-2">
          {CYCLE_GOALS.map((g) => (
            <Chip key={g.id} label={g.label} on={goal?.id === g.id} onPress={() => void save({cycleGoal: g.id as CycleGoal})} />
          ))}
        </div>
        {errorLine}
      </Sheet>

      <Sheet open={open === 'health'} onClose={close} title="Data kesehatan" description="Hanya disimpan di perangkat ini">
        <form onSubmit={submitHealth} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ['Tinggi (cm)', 'heightCm'],
                ['Berat (kg)', 'weightKg'],
              ] as const
            ).map(([label, key]) => (
              <label key={key} className={fieldLabel} style={{color: C.soft}}>
                {label}
                <input inputMode="numeric" value={healthDraft[key]} onChange={(e) => setHealthDraft({...healthDraft, [key]: e.target.value.replace(/\D/g, '').slice(0, 3)})} style={inputStyle} />
              </label>
            ))}
          </div>
          <div>
            <span className="mb-2 block text-footnote font-semibold" style={{color: C.soft}}>Kondisi yang pernah didiagnosis</span>
            <div className="flex flex-wrap gap-2">
              {HEALTH_CONDITIONS.map((c) => {
                const on = healthDraft.conditions.includes(c);
                return (
                  <Chip key={c} label={c} on={on} onPress={() => setHealthDraft({...healthDraft, conditions: on ? healthDraft.conditions.filter((x) => x !== c) : [...healthDraft.conditions, c]})} />
                );
              })}
            </div>
          </div>
          {(
            [
              ['Alergi', 'allergies', 'Contoh: ibuprofen'],
              ['Obat rutin atau kontrasepsi', 'medications', 'Contoh: pil KB, tablet tambah darah'],
            ] as const
          ).map(([label, key, placeholder]) => (
            <label key={key} className={fieldLabel} style={{color: C.soft}}>
              {label}
              <input value={healthDraft[key]} maxLength={120} placeholder={placeholder} onChange={(e) => setHealthDraft({...healthDraft, [key]: e.target.value})} style={inputStyle} />
            </label>
          ))}
          <label className="flex items-start gap-3 rounded-2xl p-3" style={{backgroundColor: C.muted}}>
            <input type="checkbox" checked={healthDraft.shareWithBinar} onChange={(e) => setHealthDraft({...healthDraft, shareWithBinar: e.target.checked})} className="mt-1 h-4 w-4 shrink-0" style={{accentColor: C.berry}} />
            <span className="text-footnote" style={{color: C.ink}}>
              <strong>Izinkan Binar memakai data ini.</strong> Data dikirim ke layanan AI saat kamu mengobrol.
            </span>
          </label>
          <PrimaryButton type="submit">Simpan</PrimaryButton>
        </form>
        {errorLine}
      </Sheet>

      <Sheet open={open === 'activity'} onClose={close} title="Utas dan komentar">
        {!user ? (
          <>
            <p style={{...hint, margin: '0 0 16px'}}>Masuk dulu untuk melihat kirimanmu di Komunitas.</p>
            <PrimaryButton onClick={() => show('account')}>Masuk</PrimaryButton>
          </>
        ) : activityState === 'loading' ? (
          <CardSkeleton count={2} label="Memuat aktivitas" />
        ) : activityState === 'error' ? (
          <>
            <p role="alert" style={{...hint, margin: '0 0 16px'}}>Aktivitas belum bisa dimuat.</p>
            <PrimaryButton onClick={() => void loadActivity(user.uid)}>Coba lagi</PrimaryButton>
          </>
        ) : (
          <>
            {activityItems.length === 0 && <p style={{...hint, margin: '0 0 16px'}}>Belum ada utas atau komentar.</p>}
            <ul className="m-0 list-none p-0">
              {activityItems.map((item) => (
                <li key={item.key} className="py-3" style={{borderBottom: `1px solid ${C.line}`}}>
                  <span className="text-caption1 font-semibold" style={{color: C.soft}}>
                    {item.kind} · #{(TOPIC_MAP[item.topic] || TOPIC_MAP.umum).label} · {formatRelativeTime(item.at)}
                  </span>
                  <p className="mt-1 mb-0 text-footnote break-words whitespace-pre-wrap" style={{color: C.ink}}>{item.text}</p>
                </li>
              ))}
            </ul>
            {onGoTab && (
              <button type="button" className="mt-4" style={secondary} onClick={() => onGoTab('Komunitas')}>
                Buka Komunitas
              </button>
            )}
          </>
        )}
      </Sheet>

      <Sheet open={open === 'account'} onClose={close} title="Akun dan sinkronisasi">
        {user ? (
          <>
            <p style={{...hint, margin: '0 0 16px'}}>
              Masuk sebagai <strong style={{color: C.ink}}>{user.email || name}</strong>. Profil dan catatan siklus tersinkron antarperangkat.
            </p>
            <button
              type="button"
              style={{...secondary, color: C.danger}}
              onClick={() => {
                close();
                void onSignOut();
              }}
            >
              Keluar dari akun
            </button>
          </>
        ) : (
          <>
            <p style={{...hint, margin: '0 0 16px'}}>Masuk agar catatanmu tidak hilang saat ganti perangkat.</p>
            <div className="flex flex-col gap-3">
              <ProviderButton provider="google" busy={busy} onPress={() => void signIn('google')} />
              <ProviderButton provider="apple" busy={busy} onPress={() => void signIn('apple')} />
            </div>
          </>
        )}
        {errorLine}
      </Sheet>
    </FadeIn>
  );
});
