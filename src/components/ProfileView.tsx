import {Award, Camera, Check, Cloud, Info, Lock, MessageCircle, MessageSquareText, Palette, Pencil, RefreshCw, Share2, Smartphone, Target, Trash2, X} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BG_EFFECTS, profileBgMissions, unlocked} from '../lib/achievements';
import {formatRelativeTime, TOPIC_MAP} from '../lib/community';
import {hasLog, stats} from '../lib/cycle';
import {
  CYCLE_GOALS,
  compressAvatarFile,
  safeProfilePhotoUrl,
  type CycleGoal,
  type ProfileBgEffect,
  type ThemeMood,
  type User,
  type UserProfile,
} from '../lib/firebase';
import {fetchUserActivity, type UserActivity} from '../lib/social';
import {formatAuthError, ProviderButton} from './AuthButtons';
import {NumberTicker} from './magicui';
import {ProfileBgEffectLayer} from './ProfileBgEffectLayer';
import {CARD_THEMES} from '../lib/profileThemes';
import {LiveSticker, STICKER_IDS, StickerPicker} from './stickers';
import {CardSkeleton} from './skeleton';
import {BText, Button, C, Chip, Glyph, RoughLine, Sketch, Tabs} from './theme';

type InlineEditor = 'avatar' | 'name' | 'bio' | 'goal' | 'year' | 'sticker' | 'bg' | 'mode' | null;

export const ProfileView = React.memo(function ProfileView({
  data,
  today,
  user,
  profile,
  syncState,
  onSaveProfile,
  onGoogleSignIn,
  onAppleSignIn,
  onSignOut,
  onBack,
  tab,
  onTab,
  gotIds,
  initialEditBg,
  onGoTab,
  onShareApp,
  onOpenMissions,
}: {
  tab: 'profil' | 'aktivitas' | 'akun';
  onTab: (t: 'profil' | 'aktivitas' | 'akun') => void;
  data: any;
  today: string;
  user: User | null;
  profile: UserProfile;
  syncState: 'idle' | 'saving' | 'saved' | 'error';
  onSaveProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onAppleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
  gotIds?: string[];
  initialEditBg?: boolean;
  onGoTab?: (t: 'Beranda' | 'Komunitas' | 'Curhat') => void;
  onShareApp?: () => Promise<void>;
  onOpenMissions?: () => void;
}) {
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [birthYear, setBirthYear] = useState(profile.birthYear ? String(profile.birthYear) : '');
  const [cycleGoal, setCycleGoal] = useState<CycleGoal>(profile.cycleGoal || 'pantau');
  const [themeMood, setThemeMood] = useState<ThemeMood>(profile.themeMood || 'rose');
  const [bgEffect, setBgEffect] = useState<ProfileBgEffect>(profile.bgEffect || 'classic');
  const [favoriteSticker, setFavoriteSticker] = useState<string | null>(
    profile.favoriteSticker || null,
  );
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [authBusy, setAuthBusy] = useState<'google' | 'apple' | null>(null);
  const [authMsg, setAuthMsg] = useState('');

  // Edit mode toggle: hidden until user clicks the compact "Edit profil" button
  const [editMode, setEditMode] = useState(Boolean(initialEditBg));
  const [activeEditor, setActiveEditor] = useState<InlineEditor>(initialEditBg ? 'bg' : null);
  const [inlineName, setInlineName] = useState('');
  const [inlineBio, setInlineBio] = useState('');
  const [inlineYear, setInlineYear] = useState('');
  const [inlineBusy, setInlineBusy] = useState(false);
  const [heroMsg, setHeroMsg] = useState<{text: string; ok: boolean} | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Thread & reply history state
  const [activity, setActivity] = useState<UserActivity>({posts: [], replies: []});
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityLoadedFor, setActivityLoadedFor] = useState<string | null>(null);
  const [activityFilter, setActivityFilter] = useState<'semua' | 'utas' | 'komentar'>('semua');

  useEffect(() => {
    setDisplayName(profile.displayName || '');
    setBio(profile.bio || '');
    setBirthYear(profile.birthYear ? String(profile.birthYear) : '');
    setCycleGoal(profile.cycleGoal || 'pantau');
    setThemeMood(profile.themeMood || 'rose');
    setBgEffect(profile.bgEffect || 'classic');
    setFavoriteSticker(profile.favoriteSticker || null);
  }, [
    profile.displayName,
    profile.bio,
    profile.birthYear,
    profile.cycleGoal,
    profile.themeMood,
    profile.bgEffect,
    profile.favoriteSticker,
  ]);

  useEffect(() => {
    if (initialEditBg) {
      setEditMode(true);
      setActiveEditor('bg');
    }
  }, [initialEditBg]);

  useEffect(() => {
    if (!heroMsg) return;
    const t = window.setTimeout(() => setHeroMsg(null), 3600);
    return () => window.clearTimeout(t);
  }, [heroMsg]);

  const loadOwnActivity = useCallback(
    async (uid: string) => {
      setActivityLoading(true);
      try {
        const res = await fetchUserActivity(uid, true);
        setActivity(res);
        setActivityLoadedFor(uid);
      } catch {
        setActivity({posts: [], replies: []});
      } finally {
        setActivityLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!user?.uid) {
      setActivity({posts: [], replies: []});
      setActivityLoadedFor(null);
      return;
    }
    if (tab === 'aktivitas' && activityLoadedFor !== user.uid && !activityLoading) {
      void loadOwnActivity(user.uid);
    }
  }, [tab, user?.uid, activityLoadedFor, activityLoading, loadOwnActivity]);

  const theme = CARD_THEMES[themeMood] || CARD_THEMES.rose;
  const gotStickers = useMemo(() => gotIds ?? (unlocked(data) as string[]), [gotIds, data]);
  const bgOptions = useMemo(
    () => profileBgMissions(data, gotStickers.length),
    [data, gotStickers.length],
  );
  const unlockedBgSet = useMemo(
    () => new Set(bgOptions.filter((b) => b.got).map((b) => b.id)),
    [bgOptions],
  );
  const effectiveBgEffect: ProfileBgEffect = unlockedBgSet.has(bgEffect) ? bgEffect : 'classic';
  const currentBgLabel =
    BG_EFFECTS.find((b) => b.id === effectiveBgEffect)?.name || 'Gradien Klasik';

  const stickerOptions = useMemo(
    () => STICKER_IDS.filter((id) => gotStickers.includes(id) || id === favoriteSticker),
    [gotStickers, favoriteSticker],
  );

  const summaryStats = useMemo(() => {
    const s = stats(data.periods || [], data.settings || {});
    const logDays = Object.values(data.logs || {}).filter((l: any) => hasLog(l)).length;
    return {
      cycle: s.cycle,
      periodLen: s.period,
      periods: Array.isArray(data.periods) ? data.periods.length : 0,
      logDays,
      stickers: gotStickers.length,
    };
  }, [data.periods, data.settings, data.logs, gotStickers.length]);

  const customPhoto = safeProfilePhotoUrl(profile.photoURL);
  const providerPhoto = safeProfilePhotoUrl(user?.photoURL || undefined);
  const photo = customPhoto || providerPhoto;
  const hasCustomDataPhoto = Boolean(profile.photoURL && profile.photoURL.startsWith('data:'));

  const initial = (displayName || profile.displayName || 'T').slice(0, 1).toUpperCase();
  const providerLabel =
    profile.provider === 'google.com'
      ? 'Google'
      : profile.provider === 'apple.com'
        ? 'Apple'
        : user
          ? 'Akun'
          : 'Lokal';
  const currentGoalLabel =
    CYCLE_GOALS.find((g) => g.id === cycleGoal)?.label || 'Pantau rutin';

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = displayName.trim().slice(0, 60);
    if (!cleanName) {
      setSaveMsg('Nama panggilan tidak boleh kosong.');
      return;
    }
    const parsedYear = birthYear.trim() ? Number(birthYear.trim()) : undefined;
    if (
      parsedYear !== undefined &&
      (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2020)
    ) {
      setSaveMsg('Tahun lahir harus di antara 1950 dan 2020.');
      return;
    }

    setSaving(true);
    setSaveMsg('');
    try {
      await onSaveProfile({
        displayName: cleanName,
        bio: bio.trim().slice(0, 160),
        ...(parsedYear !== undefined ? {birthYear: parsedYear} : {}),
        cycleGoal,
        themeMood,
        bgEffect: effectiveBgEffect,
        favoriteSticker: favoriteSticker || '',
      });
      setSaveMsg('Profil berhasil disimpan.');
    } catch {
      setSaveMsg('Gagal menyimpan profil. Coba lagi.');
    } finally {
      setSaving(false);
    }
  };

  const handleAuth = async (provider: 'google' | 'apple') => {
    setAuthBusy(provider);
    setAuthMsg('');
    try {
      if (provider === 'google') await onGoogleSignIn();
      else await onAppleSignIn();
    } catch (err) {
      setAuthMsg(formatAuthError(err, provider));
    } finally {
      setAuthBusy(null);
    }
  };

  const handleThemeQuick = (next: ThemeMood) => {
    setThemeMood(next);
    void onSaveProfile({themeMood: next});
  };

  const openNameEditor = () => {
    setInlineName(displayName || profile.displayName || '');
    setHeroMsg(null);
    setActiveEditor('name');
  };

  const saveInlineName = async () => {
    const clean = inlineName.trim().slice(0, 60);
    if (!clean) {
      setHeroMsg({text: 'Nama tidak boleh kosong.', ok: false});
      return;
    }
    setInlineBusy(true);
    try {
      setDisplayName(clean);
      await onSaveProfile({displayName: clean});
      setActiveEditor(null);
      setHeroMsg({text: 'Nama berhasil diperbarui.', ok: true});
    } catch {
      setHeroMsg({text: 'Gagal menyimpan nama. Coba lagi.', ok: false});
    } finally {
      setInlineBusy(false);
    }
  };

  const openBioEditor = () => {
    setInlineBio(bio);
    setHeroMsg(null);
    setActiveEditor('bio');
  };

  const saveInlineBio = async () => {
    const clean = inlineBio.trim().slice(0, 160);
    setInlineBusy(true);
    try {
      setBio(clean);
      await onSaveProfile({bio: clean});
      setActiveEditor(null);
      setHeroMsg({text: 'Bio diperbarui.', ok: true});
    } catch {
      setHeroMsg({text: 'Gagal menyimpan bio. Coba lagi.', ok: false});
    } finally {
      setInlineBusy(false);
    }
  };

  const openYearEditor = () => {
    setInlineYear(birthYear);
    setHeroMsg(null);
    setActiveEditor((prev) => (prev === 'year' ? null : 'year'));
  };

  const saveInlineYear = async () => {
    const trimmed = inlineYear.trim();
    if (!trimmed) {
      setActiveEditor(null);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1950 || parsed > 2020) {
      setHeroMsg({text: 'Tahun lahir harus antara 1950–2020.', ok: false});
      return;
    }
    setInlineBusy(true);
    try {
      setBirthYear(String(parsed));
      await onSaveProfile({birthYear: parsed});
      setActiveEditor(null);
      setHeroMsg({text: 'Tahun lahir diperbarui.', ok: true});
    } catch {
      setHeroMsg({text: 'Gagal menyimpan tahun lahir.', ok: false});
    } finally {
      setInlineBusy(false);
    }
  };

  const handleAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setInlineBusy(true);
    setHeroMsg(null);
    try {
      const compressed = await compressAvatarFile(file);
      await onSaveProfile({photoURL: compressed});
      setActiveEditor(null);
      setHeroMsg({text: 'Foto profil diperbarui.', ok: true});
    } catch (err: any) {
      setHeroMsg({text: err?.message || 'Gagal mengunggah foto.', ok: false});
    } finally {
      setInlineBusy(false);
    }
  };

  const handleRemovePhoto = async () => {
    setInlineBusy(true);
    setHeroMsg(null);
    try {
      await onSaveProfile({photoURL: ''});
      setActiveEditor(null);
      setHeroMsg({
        text: providerPhoto ? 'Kembali memakai foto akun.' : 'Foto kustom dihapus.',
        ok: true,
      });
    } catch {
      setHeroMsg({text: 'Gagal menghapus foto.', ok: false});
    } finally {
      setInlineBusy(false);
    }
  };

  const handleQuickGoal = async (nextGoal: CycleGoal) => {
    setCycleGoal(nextGoal);
    setActiveEditor(null);
    try {
      await onSaveProfile({cycleGoal: nextGoal});
      setHeroMsg({text: 'Fokus utama diperbarui.', ok: true});
    } catch {
      setHeroMsg({text: 'Gagal menyimpan fokus.', ok: false});
    }
  };

  const handleQuickSticker = async (id: string | null) => {
    setFavoriteSticker(id);
    setActiveEditor(null);
    try {
      await onSaveProfile({favoriteSticker: id || ''});
      setHeroMsg({text: id ? 'Stiker favorit dipasang!' : 'Stiker dilepas.', ok: true});
    } catch {
      setHeroMsg({text: 'Gagal menyimpan stiker.', ok: false});
    }
  };

  const handleQuickBgEffect = async (id: ProfileBgEffect) => {
    if (!unlockedBgSet.has(id)) return;
    setBgEffect(id);
    try {
      await onSaveProfile({bgEffect: id});
      const label = BG_EFFECTS.find((b) => b.id === id)?.name || 'Latar';
      setHeroMsg({text: `Efek latar "${label}" dipasang!`, ok: true});
    } catch {
      setHeroMsg({text: 'Gagal mengganti latar profil.', ok: false});
    }
  };

  const handleMissionShortcut = (actionTab: string | null) => {
    if (!actionTab) return;
    if (actionTab === 'share_app') {
      void onShareApp?.();
      return;
    }
    if (actionTab === 'Beranda' || actionTab === 'Komunitas' || actionTab === 'Curhat') {
      onGoTab?.(actionTab);
    }
  };

  const toggleEditMode = () => {
    setEditMode((prev) => {
      const next = !prev;
      if (!next) {
        setActiveEditor((cur) => (cur === 'mode' ? 'mode' : null));
      }
      return next;
    });
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* Desktop & Tablet header */}
      <div className="hidden items-end justify-between gap-4 md:flex lg:gap-6">
        <div>
          <BText title size={24} weight={700} className="text-[22px] lg:text-[28px]" style={{display: 'block'}}>
            Profilku
          </BText>
          <BText size={13.5} color={C.soft} className="text-[13px] lg:text-[14.5px]">
            {editMode
              ? 'Mode edit aktif. Ketuk foto, nama, bio, atau efek latar di kartu profil.'
              : 'Identitas, efek latar spesial, dan ringkasan siklus.'}
          </BText>
        </div>
        <Button label="Kembali ke Beranda" size="sm" fill={C.card} onPress={onBack} />
      </div>

      {/* Hidden avatar file picker */}
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void handleAvatarFile(e)}
        style={{display: 'none'}}
      />

      {/* Centered Editorial Hero Profile Banner */}
      <div
        className="relative overflow-hidden rounded-[24px] px-5 pt-4 pb-6 shadow-sm sm:px-8"
        style={{
          background: `linear-gradient(135deg, ${theme.bgTop} 0%, ${theme.bgMid} 62%, ${theme.bgBottom} 100%)`,
        }}
      >
        <ProfileBgEffectLayer effect={effectiveBgEffect} />

        {/* Subtle contrast scrim for legibility across all special effects */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(25,12,35,0.16) 0%, rgba(25,12,35,0.06) 52%, rgba(25,12,35,0.22) 100%)',
          }}
        />

        {/* Top-left Edit Profil button */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={toggleEditMode}
            aria-pressed={editMode}
            className="bk-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 whitespace-nowrap"
            style={{
              backgroundColor: editMode ? '#FFFDFB' : 'rgba(255,253,251,0.18)',
              border: editMode
                ? '1px solid #FFFDFB'
                : '1px solid rgba(255,253,251,0.44)',
              color: editMode ? C.ink : '#FFFDFB',
              fontSize: 12.5,
              fontWeight: 600,
              lineHeight: 1.2,
            }}
          >
            {editMode ? <Check size={13} strokeWidth={2.6} /> : <Pencil size={12.5} />}
            <span>{editMode ? 'Selesai' : 'Edit profil'}</span>
          </button>
        </div>

        {/* Centered Avatar + Centered Name directly aligned below photo */}
        <div className="relative z-10 mt-3 flex flex-col items-center text-center">
          <div className="relative">
            {editMode ? (
              <button
                type="button"
                onClick={() => setActiveEditor((prev) => (prev === 'avatar' ? null : 'avatar'))}
                aria-label="Ubah foto profil"
                title="Ketuk untuk ubah foto profil"
                className="bk-press relative block rounded-full border-0 bg-transparent p-0"
                style={{
                  width: 96,
                  height: 96,
                  boxShadow: '0 0 0 4px rgba(255,253,251,0.22), 0 8px 20px rgba(28,14,42,0.22)',
                }}
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={displayName || 'Foto profil'}
                    referrerPolicy="no-referrer"
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 99,
                      objectFit: 'cover',
                      border: '3px solid rgba(255,253,251,0.95)',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 99,
                      backgroundColor: theme.moon,
                      border: '3px solid rgba(255,253,251,0.95)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <BText title size={40} color={theme.inkDark}>
                      {initial}
                    </BText>
                  </div>
                )}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: -2,
                    bottom: -2,
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    backgroundColor: '#FFFDFB',
                    color: C.ink,
                    border: '1px solid rgba(53,35,79,0.16)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.16)',
                  }}
                >
                  <Camera size={14} />
                </span>
              </button>
            ) : (
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 99,
                  boxShadow: '0 0 0 4px rgba(255,253,251,0.2), 0 8px 20px rgba(28,14,42,0.2)',
                }}
              >
                {photo ? (
                  <img
                    src={photo}
                    alt={displayName || 'Foto profil'}
                    referrerPolicy="no-referrer"
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 99,
                      objectFit: 'cover',
                      border: '3px solid rgba(255,253,251,0.95)',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: 99,
                      backgroundColor: theme.moon,
                      border: '3px solid rgba(255,253,251,0.95)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <BText title size={40} color={theme.inkDark}>
                      {initial}
                    </BText>
                  </div>
                )}
              </div>
            )}

            {favoriteSticker &&
              (editMode ? (
                <button
                  type="button"
                  onClick={() =>
                    setActiveEditor((prev) => (prev === 'sticker' ? null : 'sticker'))
                  }
                  aria-label="Ubah stiker favorit"
                  title="Ketuk untuk ganti stiker"
                  className="bk-press border-0 bg-transparent p-0"
                  style={{position: 'absolute', left: -8, bottom: -5}}
                >
                  <LiveSticker id={favoriteSticker} size={32} />
                </button>
              ) : (
                <div style={{position: 'absolute', left: -8, bottom: -5}}>
                  <LiveSticker id={favoriteSticker} size={32} />
                </div>
              ))}
          </div>

          {/* Centered Display Name right under the center of the profile photo */}
          <div className="mt-3 flex w-full max-w-md flex-col items-center">
            {editMode && activeEditor === 'name' ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <input
                  autoFocus
                  value={inlineName}
                  onChange={(e) => setInlineName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void saveInlineName();
                    } else if (e.key === 'Escape') {
                      setActiveEditor(null);
                    }
                  }}
                  maxLength={60}
                  placeholder="Nama panggilan..."
                  aria-label="Edit nama panggilan"
                  style={{
                    minWidth: 180,
                    maxWidth: 240,
                    minHeight: 40,
                    padding: '6px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,253,251,0.9)',
                    backgroundColor: 'rgba(255,253,251,0.95)',
                    color: C.ink,
                    fontSize: 16,
                    fontWeight: 700,
                    textAlign: 'center',
                  }}
                />
                <button
                  type="button"
                  disabled={inlineBusy}
                  onClick={() => void saveInlineName()}
                  aria-label="Simpan nama"
                  className="bk-press"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    border: 'none',
                    backgroundColor: '#FFFDFB',
                    color: C.leaf,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Check size={16} strokeWidth={2.6} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveEditor(null)}
                  aria-label="Batal ubah nama"
                  className="bk-press"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    border: '1px solid rgba(255,253,251,0.55)',
                    backgroundColor: 'rgba(255,253,251,0.2)',
                    color: '#FFFDFB',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            ) : editMode ? (
              <button
                type="button"
                onClick={openNameEditor}
                title="Ketuk untuk ubah nama"
                className="bk-press inline-flex items-center justify-center gap-2 rounded-xl border-0 bg-transparent px-2.5 py-1 text-center"
                style={{color: '#FFFDFB'}}
              >
                <BText
                  title
                  size={28}
                  weight={700}
                  color="#FFFDFB"
                  style={{textShadow: '0 2px 10px rgba(24,10,36,0.22)'}}
                >
                  {displayName || 'Sahabat Tide'}
                </BText>
                <Pencil size={14} color="rgba(255,253,251,0.9)" />
              </button>
            ) : (
              <BText
                title
                size={28}
                weight={700}
                color="#FFFDFB"
                style={{
                  textAlign: 'center',
                  textShadow: '0 2px 10px rgba(24,10,36,0.22)',
                }}
              >
                {displayName || 'Sahabat Tide'}
              </BText>
            )}

            {/* Centered Bio / Afirmasi */}
            {editMode && activeEditor === 'bio' ? (
              <div className="mt-2.5 w-full max-w-md space-y-2">
                <textarea
                  autoFocus
                  value={inlineBio}
                  onChange={(e) => setInlineBio(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setActiveEditor(null);
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      void saveInlineBio();
                    }
                  }}
                  maxLength={160}
                  rows={2}
                  placeholder="Tulis kalimat pendek yang bikin tenang bulan ini..."
                  aria-label="Edit bio atau afirmasi"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(255,253,251,0.9)',
                    backgroundColor: 'rgba(255,253,251,0.95)',
                    color: C.ink,
                    fontSize: 14.5,
                    lineHeight: 1.48,
                    textAlign: 'center',
                    resize: 'vertical',
                  }}
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={inlineBusy}
                    onClick={() => void saveInlineBio()}
                    className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border-0 px-3.5 py-1.5"
                    style={{
                      backgroundColor: '#FFFDFB',
                      color: C.ink,
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    <Check size={14} />
                    Simpan bio
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEditor(null)}
                    className="bk-press min-h-[34px] rounded-xl px-3.5 py-1.5"
                    style={{
                      backgroundColor: 'rgba(255,253,251,0.2)',
                      border: '1px solid rgba(255,253,251,0.45)',
                      color: '#FFFDFB',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    Batal
                  </button>
                  <BText size={12} color="rgba(255,253,251,0.85)" tabular>
                    {inlineBio.length}/160
                  </BText>
                </div>
              </div>
            ) : editMode ? (
              <button
                type="button"
                onClick={openBioEditor}
                title="Ketuk untuk ubah bio atau afirmasi"
                className="bk-press mt-1 inline-flex max-w-md items-start justify-center gap-1.5 rounded-xl border-0 bg-transparent px-2.5 py-1 text-center"
              >
                <BText size={14.5} color="rgba(255,253,251,0.95)" style={{lineHeight: 1.48}}>
                  {bio.trim() || 'Pelan-pelan mengenal ritme tubuh dan merawat diri lebih lembut.'}
                </BText>
                <Pencil
                  size={12.5}
                  color="rgba(255,253,251,0.86)"
                  style={{marginTop: 4, flexShrink: 0}}
                />
              </button>
            ) : (
              <BText
                size={14.5}
                color="rgba(255,253,251,0.93)"
                style={{display: 'block', marginTop: 4, lineHeight: 1.48, maxWidth: 460}}
              >
                {bio.trim() || 'Pelan-pelan mengenal ritme tubuh dan merawat diri lebih lembut.'}
              </BText>
            )}

            {user?.email && (
              <BText
                size={12.5}
                color="rgba(255,253,251,0.82)"
                style={{display: 'block', marginTop: 4}}
              >
                {user.email}
              </BText>
            )}

            {/* Centered clean unboxed metadata (view mode) vs Edit controls (edit mode) */}
            {!editMode ? (
              <>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[13px] font-semibold text-[#FFF7E8]/90">
                  <span>{currentGoalLabel}</span>
                  {birthYear && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Lahir {birthYear}</span>
                    </>
                  )}
                </div>

              </>
            ) : (
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveEditor((prev) => (prev === 'avatar' ? null : 'avatar'))}
                  className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5"
                  style={{
                    backgroundColor:
                      activeEditor === 'avatar'
                        ? 'rgba(255,253,251,0.34)'
                        : 'rgba(255,253,251,0.18)',
                    border: '1px solid rgba(255,253,251,0.45)',
                    color: '#FFFDFB',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  <Camera size={13} />
                  Foto
                </button>

                <button
                  type="button"
                  onClick={() => setActiveEditor((prev) => (prev === 'goal' ? null : 'goal'))}
                  className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5"
                  style={{
                    backgroundColor:
                      activeEditor === 'goal'
                        ? 'rgba(255,253,251,0.34)'
                        : 'rgba(255,253,251,0.18)',
                    border: '1px solid rgba(255,253,251,0.45)',
                    color: '#FFFDFB',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  <Target size={13} />
                  {currentGoalLabel}
                </button>

                <button
                  type="button"
                  onClick={openYearEditor}
                  className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5"
                  style={{
                    backgroundColor:
                      activeEditor === 'year'
                        ? 'rgba(255,253,251,0.34)'
                        : 'rgba(255,253,251,0.18)',
                    border: '1px solid rgba(255,253,251,0.45)',
                    color: '#FFFDFB',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {birthYear ? `Lahir ${birthYear}` : '+ Tahun lahir'}
                </button>

                {stickerOptions.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveEditor((prev) => (prev === 'sticker' ? null : 'sticker'))
                    }
                    className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5"
                    style={{
                      backgroundColor:
                        activeEditor === 'sticker'
                          ? 'rgba(255,253,251,0.34)'
                          : 'rgba(255,253,251,0.18)',
                      border: '1px solid rgba(255,253,251,0.45)',
                      color: '#FFFDFB',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <Palette size={13} />
                    {favoriteSticker ? 'Stiker' : '+ Stiker'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveEditor((prev) => (prev === 'bg' ? null : 'bg'))}
                  className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1.5"
                  style={{
                    backgroundColor:
                      activeEditor === 'bg' ? '#FFFDFB' : 'rgba(255,253,251,0.2)',
                    border: '1px solid rgba(255,253,251,0.52)',
                    color: activeEditor === 'bg' ? C.ink : '#FFFDFB',
                    fontSize: 12.5,
                    fontWeight: 700,
                  }}
                >
                  <Palette size={13} />
                  Efek latar
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Bottom-left Mode perangkat button */}
        <div className="relative z-10 mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveEditor((prev) => (prev === 'mode' ? null : 'mode'))}
            title={
              user
                ? `Tersinkron lewat ${providerLabel}`
                : 'Ketuk untuk lihat arti Mode perangkat ini'
            }
            className="bk-press inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 whitespace-nowrap"
            style={{
              backgroundColor:
                activeEditor === 'mode'
                  ? 'rgba(255,253,251,0.28)'
                  : 'rgba(255,253,251,0.14)',
              border: '1px solid rgba(255,253,251,0.28)',
              color: 'rgba(255,247,232,0.92)',
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.2,
            }}
          >
            {user ? (
              <Cloud size={12.5} color="rgba(255,247,232,0.92)" />
            ) : (
              <Info size={12.5} color="rgba(255,247,232,0.9)" />
            )}
            <span>
              {user
                ? `${providerLabel}${syncState === 'saving' ? ' · Menyimpan…' : ' · Tersinkron'}`
                : 'Mode perangkat ini'}
            </span>
          </button>
        </div>

        {/* Inline contextual drawer inside the Hero banner */}
        {activeEditor &&
          activeEditor !== 'name' &&
          activeEditor !== 'bio' &&
          (editMode || activeEditor === 'mode') && (
            <div
              className="relative z-10 mt-4 rounded-[16px] p-4"
              style={{
                backgroundColor: 'rgba(255,253,251,0.97)',
                border: `1px solid ${C.line}`,
                color: C.ink,
              }}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <BText size={14.5} weight={700}>
                  {activeEditor === 'avatar'
                    ? 'Foto profil & tampilan'
                    : activeEditor === 'goal'
                      ? 'Pilih fokus utama siklus'
                      : activeEditor === 'year'
                        ? 'Ubah tahun lahir'
                        : activeEditor === 'sticker'
                          ? 'Pilih stiker favorit di profil'
                          : activeEditor === 'bg'
                            ? `Efek latar spesial (${unlockedBgSet.size}/${bgOptions.length} terbuka)`
                            : user
                              ? `Sinkronisasi akun (${providerLabel})`
                              : 'Apa arti "Mode perangkat ini"?'}
                </BText>
                <button
                  type="button"
                  onClick={() => setActiveEditor(null)}
                  aria-label="Tutup editor"
                  className="bk-press rounded-lg border-0 bg-transparent p-1.5"
                  style={{color: C.soft}}
                >
                  <X size={16} />
                </button>
              </div>

              {activeEditor === 'avatar' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button
                    size="sm"
                    label={inlineBusy ? 'Memproses…' : photo ? 'Ganti foto' : 'Unggah foto'}
                    fill={C.berry}
                    color="#FFFFFF"
                    stroke={C.berryHover}
                    disabled={inlineBusy}
                    onPress={() => avatarInputRef.current?.click()}
                  />
                  {hasCustomDataPhoto && (
                    <button
                      type="button"
                      disabled={inlineBusy}
                      onClick={() => void handleRemovePhoto()}
                      className="bk-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2"
                      style={{
                        backgroundColor: C.muted,
                        border: `1px solid ${C.line}`,
                        color: C.ink,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      <Trash2 size={14} />
                      {providerPhoto ? 'Pakai foto akun' : 'Hapus foto'}
                    </button>
                  )}
                  {stickerOptions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveEditor('sticker')}
                      className="bk-press inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-2"
                      style={{
                        backgroundColor: C.muted,
                        border: `1px solid ${C.line}`,
                        color: C.ink,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      <Palette size={14} />
                      Atur stiker avatar
                    </button>
                  )}
                  <BText size={13} color={C.soft} style={{display: 'block', width: '100%'}}>
                    Format JPG, PNG, atau WebP. Foto otomatis dipotong kotak agar ringan.
                  </BText>
                </div>
              )}

              {activeEditor === 'goal' && (
                <div className="flex flex-wrap gap-2">
                  {CYCLE_GOALS.map((g) => (
                    <Chip
                      key={g.id}
                      label={g.label}
                      on={cycleGoal === g.id}
                      onPress={() => void handleQuickGoal(g.id)}
                    />
                  ))}
                </div>
              )}

              {activeEditor === 'year' && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    autoFocus
                    value={inlineYear}
                    onChange={(e) => setInlineYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void saveInlineYear();
                      } else if (e.key === 'Escape') {
                        setActiveEditor(null);
                      }
                    }}
                    inputMode="numeric"
                    placeholder="Contoh: 2000"
                    aria-label="Tahun lahir"
                    style={{
                      width: 140,
                      minHeight: 40,
                      padding: '8px 12px',
                      backgroundColor: C.muted,
                      border: `1px solid ${C.line}`,
                      borderRadius: 12,
                      fontSize: 14.5,
                      color: C.ink,
                    }}
                  />
                  <Button
                    size="sm"
                    label={inlineBusy ? 'Menyimpan…' : 'Simpan'}
                    fill={C.berry}
                    color="#FFFFFF"
                    stroke={C.berryHover}
                    disabled={inlineBusy}
                    onPress={() => void saveInlineYear()}
                  />
                  <BText size={13} color={C.soft}>
                    Rentang 1950–2020
                  </BText>
                </div>
              )}

              {activeEditor === 'sticker' && (
                <StickerPicker
                  ids={stickerOptions}
                  value={favoriteSticker}
                  onPick={(id) => void handleQuickSticker(id)}
                />
              )}

              {activeEditor === 'bg' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {bgOptions.map((item) => {
                      const active = effectiveBgEffect === item.id;
                      return (
                        <div
                          key={item.id}
                          style={{
                            borderRadius: 14,
                            border: active
                              ? `2px solid ${C.berry}`
                              : `1px solid ${item.got ? C.line : '#E4E2E9'}`,
                            backgroundColor: item.got ? C.card : C.muted,
                            padding: 10,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                          }}
                        >
                          <button
                            type="button"
                            disabled={!item.got}
                            onClick={() => void handleQuickBgEffect(item.id as ProfileBgEffect)}
                            className="bk-press relative h-14 w-full overflow-hidden rounded-[10px] border-0 p-0 text-left"
                            style={{
                              background: `linear-gradient(135deg, ${theme.bgTop} 0%, ${theme.bgMid} 62%, ${theme.bgBottom} 100%)`,
                              opacity: item.got ? 1 : 0.72,
                            }}
                          >
                            <ProfileBgEffectLayer effect={item.id} compact />
                            <div
                              style={{
                                position: 'relative',
                                zIndex: 1,
                                height: '100%',
                                display: 'flex',
                                alignItems: 'flex-end',
                                justifyContent: 'space-between',
                                padding: '6px 10px',
                                background:
                                  'linear-gradient(180deg, transparent 20%, rgba(25,12,35,0.42) 100%)',
                              }}
                            >
                              <BText size={13} color="#FFFDFB" weight={700}>
                                {item.name}
                              </BText>
                              {!item.got ? (
                                <Lock size={13} color="#FFFDFB" />
                              ) : active ? (
                                <Check size={14} color="#FFFDFB" strokeWidth={2.6} />
                              ) : null}
                            </div>
                          </button>

                          <div className="flex items-center justify-between gap-2 px-0.5">
                            <BText size={12.5} color={item.got ? C.soft : C.ink}>
                              {item.got ? item.desc : item.how}
                            </BText>
                            {!item.got && item.actionTab && (
                              <button
                                type="button"
                                onClick={() => handleMissionShortcut(item.actionTab)}
                                className="bk-press min-h-[30px] shrink-0 rounded-lg px-2.5 py-1"
                                style={{
                                  border: `1px solid ${C.line}`,
                                  backgroundColor: C.muted,
                                  color: C.ink,
                                  fontSize: 12,
                                  fontWeight: 600,
                                }}
                              >
                                {item.actionTab === 'share_app'
                                  ? 'Bagikan'
                                  : item.actionTab === 'Komunitas'
                                    ? 'Buat utas'
                                    : item.actionTab === 'Curhat'
                                      ? 'Buka AI'
                                      : 'Catat'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeEditor === 'mode' && (
                <div className="space-y-2.5">
                  {user ? (
                    <BText size={14} color={C.soft} style={{display: 'block', lineHeight: 1.5}}>
                      Profil dan catatan siklusmu sudah terhubung ke akun{' '}
                      <strong style={{color: C.ink}}>{providerLabel}</strong>
                      {user.email ? ` (${user.email})` : ''}. Perubahan disimpan otomatis ke cloud
                      agar tetap aman saat membuka Tide di perangkat lain.
                    </BText>
                  ) : (
                    <>
                      <BText size={14} color={C.soft} style={{display: 'block', lineHeight: 1.5}}>
                        Data siklus, catatan harian, dan profilmu saat ini hanya disimpan di
                        penyimpanan lokal browser perangkat ini (belum masuk akun Google atau Apple).
                        Jika berpindah perangkat atau menghapus data browser, catatan tidak otomatis
                        terbawa.
                      </BText>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          label="Masuk & sinkronkan akun"
                          fill={C.berry}
                          color="#FFFFFF"
                          stroke={C.berryHover}
                          onPress={() => {
                            setActiveEditor(null);
                            onTab('akun');
                          }}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

        {heroMsg && (
          <div className="relative z-10 mt-3 flex justify-center">
            <div
              className="rounded-xl px-4 py-1.5 text-center"
              style={{
                backgroundColor: 'rgba(255,253,251,0.96)',
                border: `1px solid ${heroMsg.ok ? C.leaf : C.berry}`,
              }}
            >
              <BText size={13} color={heroMsg.ok ? C.leaf : C.berry} weight={700}>
                {heroMsg.text}
              </BText>
            </div>
          </div>
        )}
      </div>

      {/* Stats snapshot strip */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:gap-4">
        <Sketch fill={C.card} pad={18} lift={1}>
          <div className="flex items-baseline gap-1.5">
            <BText title size={28} weight={700} color={C.ink} tabular>
              <NumberTicker value={summaryStats.periods} />
            </BText>
            <BText size={13} color={C.soft}>
              siklus
            </BText>
          </div>
          <BText size={13.5} color={C.soft}>
            Haid tercatat
          </BText>
        </Sketch>
        <Sketch fill={C.card} pad={18} lift={1}>
          <div className="flex items-baseline gap-1.5">
            <BText title size={28} weight={700} color={C.ink} tabular>
              <NumberTicker value={summaryStats.cycle} />
            </BText>
            <BText size={13} color={C.soft}>
              hari
            </BText>
          </div>
          <BText size={13.5} color={C.soft}>
            Rata-rata siklus
          </BText>
        </Sketch>
        <Sketch fill={C.card} pad={18} lift={1}>
          <div className="flex items-baseline gap-1.5">
            <BText title size={28} weight={700} color={C.ink} tabular>
              <NumberTicker value={summaryStats.logDays} />
            </BText>
            <BText size={13} color={C.soft}>
              catatan
            </BText>
          </div>
          <BText size={13.5} color={C.soft}>
            Hari jurnal
          </BText>
        </Sketch>
        <Sketch fill={C.card} pad={18} lift={1}>
          <div className="flex items-baseline gap-1.5">
            <BText title size={28} weight={700} color={C.ink} tabular>
              <NumberTicker value={summaryStats.stickers} />
            </BText>
            <BText size={13} color={C.soft}>
              / {STICKER_IDS.length}
            </BText>
          </div>
          <BText size={13.5} color={C.soft}>
            Stiker terbuka
          </BText>
        </Sketch>
      </div>

      <Tabs
        label="Bagian profil"
        value={tab}
        onChange={onTab}
        items={[
          {id: 'profil', label: 'Data diri'},
          {id: 'aktivitas', label: 'Utas & Komen'},
          {id: 'akun', label: 'Akun'},
        ]}
      />

      {/* Tab 1: Data diri (2-column responsive layout on desktop) */}
      <div hidden={tab !== 'profil'}>
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-6">
          <div className="md:col-span-7">
            <Sketch pad={22} lift={1}>
              <form onSubmit={handleSave} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <BText title size={20} weight={700}>
                    Detail profil
                  </BText>
                  <BText size={13} color={C.soft}>
                    {editMode ? 'Edit cepat aktif' : 'Profil pribadi'}
                  </BText>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <BText size={14} weight={600} color={C.soft} style={{display: 'block', marginBottom: 6}}>
                      Nama panggilan
                    </BText>
                    <input
                      value={displayName}
                      onChange={(e) => {
                        setDisplayName(e.target.value);
                        setSaveMsg('');
                      }}
                      maxLength={60}
                      placeholder="Contoh: Nisa"
                      style={{
                        width: '100%',
                        minHeight: 44,
                        padding: '10px 14px',
                        backgroundColor: C.muted,
                        border: `1px solid ${C.line}`,
                        borderRadius: 12,
                        fontSize: 15,
                        color: C.ink,
                      }}
                    />
                  </div>

                  <div>
                    <BText size={14} weight={600} color={C.soft} style={{display: 'block', marginBottom: 6}}>
                      Tahun lahir
                    </BText>
                    <input
                      value={birthYear}
                      onChange={(e) => {
                        setBirthYear(e.target.value.replace(/\D/g, '').slice(0, 4));
                        setSaveMsg('');
                      }}
                      inputMode="numeric"
                      placeholder="2000"
                      style={{
                        width: '100%',
                        minHeight: 44,
                        padding: '10px 14px',
                        backgroundColor: C.muted,
                        border: `1px solid ${C.line}`,
                        borderRadius: 12,
                        fontSize: 15,
                        color: C.ink,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <BText size={14} weight={600} color={C.soft}>
                      Bio / afirmasi singkat
                    </BText>
                    <BText size={12.5} color={C.soft} tabular>
                      {bio.length}/160
                    </BText>
                  </div>
                  <textarea
                    value={bio}
                    onChange={(e) => {
                      setBio(e.target.value);
                      setSaveMsg('');
                    }}
                    maxLength={160}
                    rows={3}
                    placeholder="Tulis kalimat pendek yang bikin tenang bulan ini..."
                    style={{
                      width: '100%',
                      minHeight: 84,
                      padding: '10px 14px',
                      backgroundColor: C.muted,
                      border: `1px solid ${C.line}`,
                      borderRadius: 12,
                      fontSize: 14.5,
                      lineHeight: 1.5,
                      color: C.ink,
                      resize: 'vertical',
                    }}
                  />
                </div>

                <div>
                  <BText size={14} weight={600} color={C.soft} style={{display: 'block', marginBottom: 8}}>
                    Fokus utama
                  </BText>
                  <div className="flex flex-wrap gap-2">
                    {CYCLE_GOALS.map((g) => (
                      <Chip
                        key={g.id}
                        label={g.label}
                        on={cycleGoal === g.id}
                        fill={C.mint}
                        onPress={() => {
                          setCycleGoal(g.id);
                          setSaveMsg('');
                        }}
                      />
                    ))}
                  </div>
                </div>

                {stickerOptions.length > 0 && (
                  <>
                    <RoughLine color={C.line} />
                    <div>
                      <BText size={14} weight={600} color={C.soft} style={{display: 'block', marginBottom: 8}}>
                        Stiker favorit di profil
                      </BText>
                      <StickerPicker
                        ids={stickerOptions}
                        value={favoriteSticker}
                        onPick={(id) => {
                          setFavoriteSticker(id);
                          setSaveMsg('');
                        }}
                      />
                    </div>
                  </>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    type="submit"
                    label={saving ? 'Menyimpan...' : 'Simpan profil'}
                    fill={C.berry}
                    color="#FFFFFF"
                    stroke={C.berryHover}
                    disabled={saving}
                  />
                  {!!saveMsg && (
                    <BText
                      size={14.5}
                      weight={600}
                      color={saveMsg.includes('berhasil') ? C.leaf : C.berry}
                    >
                      {saveMsg}
                    </BText>
                  )}
                </div>
              </form>
            </Sketch>
          </div>

          {/* Side Column: Theme & Special Background Studio + Achievements Preview */}
          <div className="flex flex-col gap-4 md:col-span-5">
            <Sketch pad={20} lift={1}>
              <div className="mb-3 flex items-center justify-between gap-2">
                <BText title size={18} weight={700}>
                  Tampilan & efek latar
                </BText>
                <BText size={12.5} color={C.soft} tabular>
                  {unlockedBgSet.size}/{bgOptions.length} terbuka
                </BText>
              </div>

              <div className="mb-2.5 flex items-center justify-between gap-2">
                <BText size={13.5} weight={600} color={C.soft}>
                  Efek latar spesial
                </BText>
                <BText size={13} color={C.berry} weight={700}>
                  {currentBgLabel}
                </BText>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {bgOptions.map((item) => {
                  const active = effectiveBgEffect === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (item.got) {
                          void handleQuickBgEffect(item.id as ProfileBgEffect);
                        } else {
                          handleMissionShortcut(item.actionTab);
                        }
                      }}
                      title={item.got ? item.desc : `${item.how}. Ketuk untuk buka`}
                      className="bk-press relative h-14 overflow-hidden rounded-xl border-0 p-0 text-left"
                      style={{
                        background: `linear-gradient(135deg, ${theme.bgTop} 0%, ${theme.bgMid} 62%, ${theme.bgBottom} 100%)`,
                        outline: active ? `2px solid ${C.berry}` : `1px solid ${C.line}`,
                        outlineOffset: active ? 1 : 0,
                        opacity: item.got ? 1 : 0.78,
                      }}
                    >
                      <ProfileBgEffectLayer effect={item.id} compact />
                      <div
                        style={{
                          position: 'relative',
                          zIndex: 1,
                          height: '100%',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          padding: '6px 10px',
                          background:
                            'linear-gradient(180deg, rgba(25,12,35,0.12) 0%, rgba(25,12,35,0.48) 100%)',
                        }}
                      >
                        <div className="flex justify-end">
                          {!item.got ? (
                            <Lock size={12} color="#FFFDFB" />
                          ) : active ? (
                            <Check size={13} color="#FFFDFB" strokeWidth={2.6} />
                          ) : null}
                        </div>
                        <BText size={12} color="#FFFDFB" weight={700}>
                          {item.name}
                        </BText>
                      </div>
                    </button>
                  );
                })}
              </div>

              <BText size={12.5} color={C.soft} style={{display: 'block', marginTop: 10}}>
                Ketuk efek terkunci untuk langsung menuju misinya.
              </BText>
            </Sketch>

            <Sketch fill={C.card} pad={18} lift={1}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award size={18} color={C.ink} />
                  <BText title size={18} weight={700} color={C.ink}>
                    Koleksi & berbagi
                  </BText>
                </div>
                {onOpenMissions && (
                  <button
                    type="button"
                    onClick={onOpenMissions}
                    className="bk-press min-h-[34px] rounded-xl px-3 py-1.5"
                    style={{
                      border: `1px solid ${C.line}`,
                      backgroundColor: C.muted,
                      color: C.ink,
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    Lihat semua misi
                  </button>
                )}
              </div>
              <BText size={14} color={C.soft} style={{display: 'block', marginTop: 8, lineHeight: 1.5}}>
                Kamu sudah membuka {summaryStats.stickers} dari {STICKER_IDS.length} stiker dan{' '}
                {unlockedBgSet.size} dari {bgOptions.length} efek latar spesial.
              </BText>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {onShareApp && (
                  <Button
                    size="sm"
                    label="Bagikan Tide"
                    fill={C.card}
                    color={C.ink}
                    onPress={() => void onShareApp()}
                  />
                )}
              </div>
            </Sketch>
          </div>
        </div>
      </div>

      {/* Tab 2: Riwayat Utas & Komentar */}
      {tab === 'aktivitas' && (
        <div className="space-y-4 lg:space-y-5">
          {!user ? (
            <Sketch pad={24} lift={1} style={{textAlign: 'center'}}>
              <MessageSquareText
                size={26}
                color={C.violet}
                style={{margin: '0 auto 10px', display: 'block'}}
              />
              <BText title size={22} weight={700} style={{display: 'block'}}>
                Masuk untuk melihat riwayat utas & komentarmu
              </BText>
              <BText size={14.5} color={C.soft} style={{display: 'block', margin: '6px 0 16px', lineHeight: 1.5}}>
                Semua utas dan komentar yang kamu kirim di Komunitas Tide akan tersusun rapi di sini.
              </BText>
              <Button
                label="Masuk di tab Akun"
                size="sm"
                fill={C.berry}
                color="#FFFFFF"
                stroke={C.berryHover}
                onPress={() => onTab('akun')}
              />
            </Sketch>
          ) : (
            <>
              <Sketch pad={16} lift={1}>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {(
                      [
                        {
                          id: 'semua',
                          label: `Semua (${activity.posts.length + activity.replies.length})`,
                        },
                        {id: 'utas', label: `Utas (${activity.posts.length})`},
                        {id: 'komentar', label: `Komentar (${activity.replies.length})`},
                      ] as const
                    ).map((item) => {
                      const active = activityFilter === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActivityFilter(item.id)}
                          className="bk-press min-h-[36px] rounded-xl px-3.5 py-1.5"
                          style={{
                            border: `1px solid ${active ? C.ink : C.line}`,
                            backgroundColor: active ? C.card : C.muted,
                            color: active ? C.ink : C.soft,
                            fontSize: 13,
                            fontWeight: 600,
                          }}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={activityLoading}
                      onClick={() => void loadOwnActivity(user.uid)}
                      className="bk-press inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 py-1.5"
                      style={{
                        border: `1px solid ${C.line}`,
                        backgroundColor: C.muted,
                        color: C.soft,
                        fontSize: 12.5,
                        fontWeight: 600,
                      }}
                    >
                      <RefreshCw size={13} />
                      {activityLoading ? 'Memuat…' : 'Segarkan'}
                    </button>
                    {onGoTab && (
                      <Button
                        size="sm"
                        label="Buka Komunitas"
                        fill={C.card}
                        color={C.ink}
                        onPress={() => onGoTab('Komunitas')}
                      />
                    )}
                  </div>
                </div>
              </Sketch>

              {activityLoading && activityLoadedFor !== user.uid ? (
                <CardSkeleton count={2} label="Mengumpulkan riwayat utas dan komentarmu" />
              ) : (
                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-6">
                  {(activityFilter === 'semua' || activityFilter === 'utas') && (
                    <div className={activityFilter === 'semua' ? 'space-y-3 md:col-span-6' : 'space-y-3 md:col-span-12'}>
                      <div className="flex items-center gap-2 px-1">
                        <MessageSquareText size={17} color={C.ink} />
                        <BText title size={18} weight={700}>
                          Utas yang kamu buat ({activity.posts.length})
                        </BText>
                      </div>
                      {activity.posts.length === 0 ? (
                        <Sketch pad={20} style={{textAlign: 'center'}}>
                          <BText size={14.5} color={C.soft} style={{display: 'block'}}>
                            Kamu belum pernah membuat utas di komunitas.
                          </BText>
                          {onGoTab && (
                            <div className="mt-3">
                              <Button
                                size="sm"
                                label="Tulis utas pertama"
                                fill={C.card}
                                color={C.ink}
                                onPress={() => onGoTab('Komunitas')}
                              />
                            </div>
                          )}
                        </Sketch>
                      ) : (
                        activity.posts.map((post) => {
                          const topic = TOPIC_MAP[post.topic] || TOPIC_MAP.umum;
                          return (
                            <Sketch key={post.id} pad={16} lift={1}>
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    style={{
                                      color: topic.ink,
                                      fontSize: 12.5,
                                      fontWeight: 600,
                                    }}
                                  >
                                    #{topic.label}
                                  </span>
                                  {post.anonymous && (
                                    <span
                                      style={{
                                        color: C.violet,
                                        fontSize: 12,
                                        fontWeight: 600,
                                      }}
                                    >
                                      · Anonim (hanya terlihat olehmu)
                                    </span>
                                  )}
                                </div>
                                <BText size={12} color={C.soft}>
                                  {formatRelativeTime(post.createdAtMs)}
                                </BText>
                              </div>
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: 14.5,
                                  lineHeight: 1.5,
                                  color: C.ink,
                                  whiteSpace: 'pre-wrap',
                                  overflowWrap: 'anywhere',
                                }}
                              >
                                {post.content}
                              </p>
                              {post.imageData && (
                                <img
                                  src={post.imageData}
                                  alt="Lampiran utas"
                                  loading="lazy"
                                  style={{
                                    marginTop: 8,
                                    width: '100%',
                                    maxHeight: 180,
                                    objectFit: 'cover',
                                    borderRadius: 12,
                                    border: `1px solid ${C.line}`,
                                  }}
                                />
                              )}
                              <div className="mt-2.5 flex items-center gap-3">
                                <BText size={12.5} color={C.soft} tabular>
                                  +{post.upCount - post.downCount} dukungan
                                </BText>
                                <BText size={12.5} color={C.soft} tabular>
                                  {post.replyCount} balasan
                                </BText>
                              </div>
                            </Sketch>
                          );
                        })
                      )}
                    </div>
                  )}

                  {(activityFilter === 'semua' || activityFilter === 'komentar') && (
                    <div className={activityFilter === 'semua' ? 'space-y-3 md:col-span-6' : 'space-y-3 md:col-span-12'}>
                      <div className="flex items-center gap-2 px-1">
                        <MessageCircle size={17} color={C.violet} />
                        <BText title size={18} weight={700}>
                          Komentarmu di utas ({activity.replies.length})
                        </BText>
                      </div>
                      {activity.replies.length === 0 ? (
                        <Sketch pad={20} style={{textAlign: 'center'}}>
                          <BText size={14.5} color={C.soft}>
                            Belum ada komentar di utas komunitas.
                          </BText>
                        </Sketch>
                      ) : (
                        activity.replies.map((reply) => {
                          const topic = TOPIC_MAP[reply.postTopic] || TOPIC_MAP.umum;
                          return (
                            <Sketch key={`${reply.postId}_${reply.id}`} pad={16} lift={1}>
                              <div
                                className="mb-2.5 rounded-xl px-3 py-2"
                                style={{backgroundColor: C.muted, border: `1px solid ${C.line}`}}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <BText size={12.5} color={C.soft}>
                                    Membalas{' '}
                                    <strong style={{color: C.ink}}>{reply.postAuthorName}</strong>
                                  </BText>
                                  <span
                                    style={{
                                      color: topic.ink,
                                      fontSize: 12,
                                      fontWeight: 600,
                                    }}
                                  >
                                    #{topic.label}
                                  </span>
                                </div>
                                <BText
                                  size={13}
                                  color={C.soft}
                                  style={{
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                    marginTop: 4,
                                    lineHeight: 1.45,
                                  }}
                                >
                                  “{reply.postContent}”
                                </BText>
                              </div>
                              <p
                                style={{
                                  margin: 0,
                                  fontSize: 14.5,
                                  lineHeight: 1.5,
                                  color: C.ink,
                                  whiteSpace: 'pre-wrap',
                                  overflowWrap: 'anywhere',
                                }}
                              >
                                {reply.content}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                <BText size={12} color={C.soft}>
                                  {formatRelativeTime(reply.createdAtMs)}
                                </BText>
                                {reply.anonymous && (
                                  <span
                                    style={{
                                      color: C.violet,
                                      fontSize: 12,
                                      fontWeight: 600,
                                    }}
                                  >
                                    · Anonim (hanya terlihat olehmu)
                                  </span>
                                )}
                              </div>
                            </Sketch>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Tab 3: Akun & sinkronisasi */}
      <div hidden={tab !== 'akun'}>
        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-6">
          <div className="md:col-span-7">
            <Sketch pad={22} lift={1}>
              <div className="flex items-center gap-2.5">
                {user ? (
                  <Cloud size={20} color={C.leaf} />
                ) : (
                  <Smartphone size={20} color={C.violet} />
                )}
                <BText title size={20} weight={700}>
                  Akun & sinkronisasi
                </BText>
              </div>
              {user ? (
                <div className="mt-3 space-y-3.5">
                  <BText size={14.5} color={C.soft} style={{display: 'block', lineHeight: 1.55}}>
                    Masuk sebagai <strong style={{color: C.ink}}>{user.email || displayName}</strong>{' '}
                    melalui {providerLabel}. Profil, efek latar, dan catatan siklusmu tersimpan aman
                    lintas perangkat.
                  </BText>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      label="Keluar dari akun"
                      size="sm"
                      fill={C.card}
                      color={C.berry}
                      onPress={() => void onSignOut()}
                    />
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-3.5">
                  <BText size={14.5} color={C.soft} style={{display: 'block', lineHeight: 1.55}}>
                    Saat ini Tide berjalan dalam mode perangkat ini. Masuk dengan Google atau Apple
                    agar profil, stiker favorit, efek latar, dan catatan siklusmu otomatis tersinkron
                    di perangkat mana saja.
                  </BText>
                  <div className="space-y-2.5">
                    <ProviderButton
                      provider="google"
                      busy={authBusy !== null}
                      label={authBusy === 'google' ? 'Menghubungkan…' : 'Masuk dengan Google'}
                      onPress={() => void handleAuth('google')}
                    />
                    <ProviderButton
                      provider="apple"
                      busy={authBusy !== null}
                      label={authBusy === 'apple' ? 'Menghubungkan…' : 'Masuk dengan Apple'}
                      onPress={() => void handleAuth('apple')}
                    />
                  </div>
                  {!!authMsg && (
                    <div className="flex items-start gap-2 pt-0.5">
                      <span style={{marginTop: 2, flexShrink: 0}}>
                        <Glyph name="alert" size={16} color={C.berry} />
                      </span>
                      <BText size={14} color={C.berry}>
                        {authMsg}
                      </BText>
                    </div>
                  )}
                </div>
              )}
            </Sketch>
          </div>

          <div className="md:col-span-5">
            <Sketch fill={C.card} pad={22} lift={1}>
              <div className="flex items-center gap-2.5">
                <Share2 size={18} color={C.ink} />
                <BText title size={20} weight={700} color={C.ink}>
                  Ajak teman pakai Tide
                </BText>
              </div>
              <BText size={14.5} color={C.soft} style={{display: 'block', marginTop: 8, lineHeight: 1.55}}>
                Bagikan Tide ke sahabatmu untuk langsung membuka efek latar profil{' '}
                <strong style={{color: C.ink}}>Kelopak Sakura</strong>.
              </BText>
              <div className="mt-4 flex flex-wrap gap-2">
                {onShareApp && (
                  <Button
                    label="Bagikan Tide sekarang"
                    size="sm"
                    fill={C.muted}
                    color={C.ink}
                    onPress={() => void onShareApp()}
                  />
                )}
              </div>
            </Sketch>
          </div>
        </div>
      </div>
    </div>
  );
});
