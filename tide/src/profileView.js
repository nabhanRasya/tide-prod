import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { font } from './font';
import { ActivityIndicator, Image, Platform, Pressable, TextInput, View } from 'react-native';
import { BG_EFFECTS, profileBgMissions, unlocked } from './achievements';
import { formatRelativeTime, TOPIC_MAP } from './communityLib';
import { hasLog, stats } from './cycle';
import {
  CYCLE_GOALS,
  formatAuthError,
  safeProfilePhotoUrl,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from './firebase';
import { pickAvatarDataUrl } from './imagePicker';
import { Gradient, ProfileBgEffectLayer } from './profileBgEffects';
import { fetchUserActivity } from './socialLib';
import { LiveSticker, STICKER_IDS, StickerPicker } from './stickers';
import { BText, Box, Button, C, CARD_THEMES, Chip, Glyph, RoughLine, Sketch, Tabs } from './theme';

const WHITE = '#FFFDFB';
const glass = (alpha) => `rgba(255,253,251,${alpha})`;
const DEFAULT_BIO = 'Pelan-pelan mengenal ritme tubuh dan merawat diri lebih lembut.';
const EDITOR_TITLES = {
  avatar: 'Foto profil & tampilan',
  goal: 'Pilih fokus utama siklus',
  year: 'Ubah tahun lahir',
  sticker: 'Pilih stiker favorit di profil',
};
const MISSION_LABEL = { share_app: 'Bagikan', Komunitas: 'Buat utas', Curhat: 'Buka AI' };
const inputStyle = () => ({
  backgroundColor: C.muted,
  borderWidth: 1,
  borderColor: C.line,
  borderRadius: 12,
  paddingHorizontal: 12,
  paddingVertical: 8,
  minHeight: 44,
  fontSize: 14.5,
  ...font(600),
  color: C.ink,
});

/** Tombol kaca di atas banner profil. */
export function HeroPill({ icon, label, onPress, active, strong, disabled, accessibilityLabel, tint = '#1C182B' }) {
  const color = strong && active ? tint : WHITE;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      style={{
        minHeight: 36,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: glass(strong && active ? 1 : 0.45),
        backgroundColor: active ? glass(strong ? 1 : 0.34) : glass(0.18),
      }}
    >
      {!!icon && <Glyph name={icon} size={13} color={color} />}
      <BText variant="caption1" weight={700} color={color}>{label}</BText>
    </Pressable>
  );
}

/** Tombol kecil berwarna untuk aksi di dalam kartu. */
function MiniButton({ icon, label, onPress, bg = C.muted, color = C.soft, border = C.line, disabled, accessibilityLabel }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      hitSlop={4}
      style={{
        minHeight: 36,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor: border,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      {!!icon && <Glyph name={icon} size={13} color={color} />}
      {!!label && <BText variant="caption1" weight={700} color={color}>{label}</BText>}
    </Pressable>
  );
}

function SectionTitle({ color = C.ink, children }) {
  return (
    <BText title variant="body" weight={700} color={color} style={{ flexShrink: 1 }}>{children}</BText>
  );
}

function ThemeAndEffects({ theme, themeMood, onTheme, bgOptions, unlockedCount, activeEffect, activeLabel, onEffect }) {
  return (
    <Sketch pad={20} lift={1}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        <SectionTitle icon="palette" tint={C.berry}>Tampilan & efek latar</SectionTitle>
        <BText variant="caption1" color={C.soft} tabular>{unlockedCount}/{bgOptions.length} terbuka</BText>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
        <BText variant="footnote" weight={700} color={C.soft}>Efek latar spesial</BText>
        <BText variant="caption1" weight={800} color={C.berry}>{activeLabel}</BText>
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {bgOptions.map((item) => {
          const active = activeEffect === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => onEffect(item)}
              accessibilityRole="button"
              accessibilityLabel={item.got ? item.name : `${item.name}, terkunci. ${item.how}`}
              style={{ width: '48%', height: 58, borderRadius: 12, overflow: 'hidden', borderWidth: active ? 2 : 1, borderColor: active ? C.berry : C.line, opacity: item.got ? 1 : 0.78 }}
            >
              <Gradient stops={[[0, theme.bgTop], [0.62, theme.bgMid], [1, theme.bgBottom]]} />
              <ProfileBgEffectLayer effect={item.id} compact />
              <Gradient vertical stops={[[0, '#190C23', 0.12], [1, '#190C23', 0.48]]} />
              <View style={{ flex: 1, justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 6 }}>
                <View style={{ alignSelf: 'flex-end', height: 14 }}>
                  {!item.got ? <Glyph name="lock" size={12} color={WHITE} /> : active ? <Glyph name="check" size={13} color={WHITE} /> : null}
                </View>
                <BText variant="caption1" weight={800} color={WHITE} numberOfLines={1}>{item.name}</BText>
              </View>
            </Pressable>
          );
        })}
      </View>
      <BText variant="caption1" color={C.soft} style={{ marginTop: 12 }}>Ketuk efek terkunci untuk langsung menuju misinya.</BText>
    </Sketch>
  );
}

export const ProfileView = React.memo(function ProfileView({
  tab,
  onTab,
  data,
  today,
  user,
  profile,
  syncState,
  onSaveProfile,
  onSignOut,
  gotIds,
  initialEditBg,
  onGoTab,
  onShareApp,
  onOpenMissions,
}) {
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [birthYear, setBirthYear] = useState(profile.birthYear ? String(profile.birthYear) : '');
  const [cycleGoal, setCycleGoal] = useState(profile.cycleGoal || 'pantau');
  const [themeMood, setThemeMood] = useState(profile.themeMood || 'rose');
  const [bgEffect, setBgEffect] = useState(profile.bgEffect || 'classic');
  const [favoriteSticker, setFavoriteSticker] = useState(profile.favoriteSticker || null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const [editMode, setEditMode] = useState(Boolean(initialEditBg));
  const [activeEditor, setActiveEditor] = useState(initialEditBg ? 'bg' : null);
  const [heroMsg, setHeroMsg] = useState(null);
  const [inlineName, setInlineName] = useState('');
  const [inlineBio, setInlineBio] = useState('');
  const [inlineYear, setInlineYear] = useState('');
  const [inlineBusy, setInlineBusy] = useState(false);

  const [activity, setActivity] = useState({ posts: [], replies: [] });
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityLoadedFor, setActivityLoadedFor] = useState(null);
  const [activityFilter, setActivityFilter] = useState('semua');

  const [authBusy, setAuthBusy] = useState(null);
  const [authMsg, setAuthMsg] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authReg, setAuthReg] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName || '');
    setBio(profile.bio || '');
    setBirthYear(profile.birthYear ? String(profile.birthYear) : '');
    setCycleGoal(profile.cycleGoal || 'pantau');
    setThemeMood(profile.themeMood || 'rose');
    setBgEffect(profile.bgEffect || 'classic');
    setFavoriteSticker(profile.favoriteSticker || null);
  }, [profile.displayName, profile.bio, profile.birthYear, profile.cycleGoal, profile.themeMood, profile.bgEffect, profile.favoriteSticker]);

  useEffect(() => {
    if (initialEditBg) {
      setEditMode(true);
      setActiveEditor('bg');
    }
  }, [initialEditBg]);

  useEffect(() => {
    if (!heroMsg) return;
    const t = setTimeout(() => setHeroMsg(null), 3600);
    return () => clearTimeout(t);
  }, [heroMsg]);

  const loadOwnActivity = useCallback(async (uid) => {
    setActivityLoading(true);
    try {
      const res = await fetchUserActivity(uid, true);
      setActivity(res);
      setActivityLoadedFor(uid);
    } catch {
      setActivity({ posts: [], replies: [] });
    } finally {
      setActivityLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setActivity({ posts: [], replies: [] });
      setActivityLoadedFor(null);
      return;
    }
    if (tab === 'aktivitas' && activityLoadedFor !== user.uid && !activityLoading) {
      void loadOwnActivity(user.uid);
    }
  }, [tab, user?.uid, activityLoadedFor, activityLoading, loadOwnActivity]);

  const theme = CARD_THEMES[themeMood] || CARD_THEMES.rose;
  const gotStickers = useMemo(() => gotIds ?? unlocked(data), [gotIds, data]);
  const bgOptions = useMemo(() => profileBgMissions(data, gotStickers.length), [data, gotStickers.length]);
  const unlockedBgSet = useMemo(() => new Set(bgOptions.filter((b) => b.got).map((b) => b.id)), [bgOptions]);
  const effectiveBgEffect = unlockedBgSet.has(bgEffect) ? bgEffect : 'classic';
  const currentBgLabel = BG_EFFECTS.find((b) => b.id === effectiveBgEffect)?.name || 'Gradien Klasik';
  const stickerOptions = useMemo(() => STICKER_IDS.filter((id) => gotStickers.includes(id) || id === favoriteSticker), [gotStickers, favoriteSticker]);

  const summaryStats = useMemo(() => {
    const s = stats(data.periods || [], data.settings || {});
    const logDays = Object.values(data.logs || {}).filter((l) => hasLog(l)).length;
    return {
      cycle: s.cycle,
      periodLen: s.period,
      periods: Array.isArray(data.periods) ? data.periods.length : 0,
      logDays,
      stickers: gotStickers.length,
    };
  }, [data, gotStickers.length]);

  const customPhoto = safeProfilePhotoUrl(profile.photoURL);
  const providerPhoto = safeProfilePhotoUrl(user?.photoURL);
  const photo = customPhoto || providerPhoto;
  const hasCustomDataPhoto = Boolean(profile.photoURL && profile.photoURL.startsWith('data:'));
  const initial = (displayName || profile.displayName || 'T').slice(0, 1).toUpperCase();
  const providerLabel = profile.provider === 'google.com' ? 'Google' : profile.provider === 'apple.com' ? 'Apple' : user ? 'Akun' : 'Lokal';
  const currentGoalLabel = CYCLE_GOALS.find((g) => g.id === cycleGoal)?.label || 'Pantau rutin';

  const handleSave = async () => {
    const cleanName = displayName.trim().slice(0, 60);
    if (!cleanName) { setSaveMsg('Nama panggilan tidak boleh kosong.'); return; }
    const parsedYear = birthYear.trim() ? Number(birthYear.trim()) : undefined;
    if (parsedYear !== undefined && (!Number.isInteger(parsedYear) || parsedYear < 1950 || parsedYear > 2020)) {
      setSaveMsg('Tahun lahir harus di antara 1950 dan 2020.');
      return;
    }
    setSaving(true);
    setSaveMsg('');
    try {
      await onSaveProfile({
        displayName: cleanName,
        bio: bio.trim().slice(0, 160),
        ...(parsedYear !== undefined ? { birthYear: parsedYear } : {}),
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

  // Simpan satu perubahan cepat dari banner, lalu tampilkan hasilnya.
  const quickSave = async (patch, okText, failText) => {
    setInlineBusy(true);
    setHeroMsg(null);
    try {
      await onSaveProfile(patch);
      setActiveEditor(null);
      setHeroMsg({ text: okText, ok: true });
    } catch {
      setHeroMsg({ text: failText, ok: false });
    } finally {
      setInlineBusy(false);
    }
  };

  const toggleEditor = (id) => setActiveEditor((prev) => (prev === id ? null : id));
  const openNameEditor = () => { setInlineName(displayName || profile.displayName || ''); setHeroMsg(null); setActiveEditor('name'); };
  const openBioEditor = () => { setInlineBio(bio); setHeroMsg(null); setActiveEditor('bio'); };
  const openYearEditor = () => { setInlineYear(birthYear); setHeroMsg(null); toggleEditor('year'); };

  const saveInlineName = () => {
    const clean = inlineName.trim().slice(0, 60);
    if (!clean) { setHeroMsg({ text: 'Nama tidak boleh kosong.', ok: false }); return; }
    setDisplayName(clean);
    void quickSave({ displayName: clean }, 'Nama berhasil diperbarui.', 'Gagal menyimpan nama. Coba lagi.');
  };

  const saveInlineBio = () => {
    const clean = inlineBio.trim().slice(0, 160);
    setBio(clean);
    void quickSave({ bio: clean }, 'Bio diperbarui.', 'Gagal menyimpan bio. Coba lagi.');
  };

  const saveInlineYear = () => {
    const trimmed = inlineYear.trim();
    if (!trimmed) { setActiveEditor(null); return; }
    const parsed = Number(trimmed);
    if (!Number.isInteger(parsed) || parsed < 1950 || parsed > 2020) {
      setHeroMsg({ text: 'Tahun lahir harus antara 1950–2020.', ok: false });
      return;
    }
    setBirthYear(String(parsed));
    void quickSave({ birthYear: parsed }, 'Tahun lahir diperbarui.', 'Gagal menyimpan tahun lahir.');
  };

  const handlePickPhoto = async () => {
    setInlineBusy(true);
    setHeroMsg(null);
    try {
      const dataUrl = await pickAvatarDataUrl();
      if (dataUrl) {
        await onSaveProfile({ photoURL: dataUrl });
        setActiveEditor(null);
        setHeroMsg({ text: 'Foto profil diperbarui.', ok: true });
      }
    } catch (err) {
      setHeroMsg({ text: err?.message || 'Gagal mengunggah foto.', ok: false });
    } finally {
      setInlineBusy(false);
    }
  };

  const handleQuickGoal = (next) => {
    setCycleGoal(next);
    void quickSave({ cycleGoal: next }, 'Fokus utama diperbarui.', 'Gagal menyimpan fokus.');
  };

  const handleQuickSticker = (id) => {
    setFavoriteSticker(id);
    void quickSave({ favoriteSticker: id || '' }, id ? 'Stiker favorit dipasang!' : 'Stiker dilepas.', 'Gagal menyimpan stiker.');
  };

  const handleTheme = (next) => {
    setThemeMood(next);
    void onSaveProfile({ themeMood: next });
  };

  const handleEffect = (item) => {
    if (item.got) void handleQuickBgEffect(item.id);
    else handleMissionShortcut(item.actionTab);
  };

  const handleQuickBgEffect = async (id) => {
    if (!unlockedBgSet.has(id)) return;
    setBgEffect(id);
    try {
      await onSaveProfile({ bgEffect: id });
      const label = BG_EFFECTS.find((b) => b.id === id)?.name || 'Latar';
      setHeroMsg({ text: `Efek latar "${label}" dipasang!`, ok: true });
    } catch {
      setHeroMsg({ text: 'Gagal mengganti latar profil.', ok: false });
    }
  };

  const handleMissionShortcut = (actionTab) => {
    if (!actionTab) return;
    if (actionTab === 'share_app') void onShareApp?.();
    else if (['Beranda', 'Komunitas', 'Curhat'].includes(actionTab)) onGoTab?.(actionTab);
  };

  const showDrawer = activeEditor && activeEditor !== 'name' && activeEditor !== 'bio' && (editMode || activeEditor === 'mode');
  const drawerTitle = activeEditor === 'bg'
    ? `Efek latar spesial (${unlockedBgSet.size}/${bgOptions.length} terbuka)`
    : activeEditor === 'mode'
      ? user ? `Sinkronisasi akun (${providerLabel})` : 'Apa arti "Mode perangkat ini"?'
      : EDITOR_TITLES[activeEditor];

  const avatar = (
    <View style={{ width: 104, height: 104, borderRadius: 52, padding: 4, backgroundColor: glass(0.22) }}>
      <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: glass(0.95), overflow: 'hidden', backgroundColor: theme.moon, alignItems: 'center', justifyContent: 'center' }}>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} />
        ) : (
          <BText title variant="largeTitle" color={theme.inkDark}>{initial}</BText>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ gap: 16 }}>
      {/* Hero Banner */}
      <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: theme.bgMid, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24 }}>
        <Gradient stops={[[0, theme.bgTop], [0.62, theme.bgMid], [1, theme.bgBottom]]} />
        <ProfileBgEffectLayer effect={effectiveBgEffect} />
        <Gradient vertical stops={[[0, '#190C23', 0.16], [0.52, '#190C23', 0.06], [1, '#190C23', 0.22]]} />

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <HeroPill
            icon={editMode ? 'check' : 'edit'}
            label={editMode ? 'Selesai' : 'Edit profil'}
            active={editMode}
            strong
            onPress={() => {
              if (editMode) setActiveEditor((cur) => (cur === 'mode' ? cur : null));
              setEditMode(!editMode);
            }}
          />
        </View>

        <View style={{ alignItems: 'center', marginTop: 12 }}>
          <View>
            {editMode ? (
              <Pressable onPress={() => toggleEditor('avatar')} accessibilityRole="button" accessibilityLabel="Ubah foto profil">
                {avatar}
                <View style={{ position: 'absolute', right: 0, bottom: 0, width: 30, height: 30, borderRadius: 16, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' }}>
                  <Glyph name="camera" size={15} color="#1C182B" />
                </View>
              </Pressable>
            ) : avatar}
            {!!favoriteSticker && (
              <Pressable
                disabled={!editMode}
                onPress={() => toggleEditor('sticker')}
                accessibilityLabel="Ubah stiker favorit"
                style={{ position: 'absolute', left: -8, bottom: -5 }}
              >
                <LiveSticker id={favoriteSticker} size={32} />
              </Pressable>
            )}
          </View>

          {editMode && activeEditor === 'name' ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, alignSelf: 'stretch' }}>
              <TextInput
                autoFocus
                value={inlineName}
                onChangeText={setInlineName}
                onSubmitEditing={saveInlineName}
                maxLength={60}
                placeholder="Nama panggilan..."
                placeholderTextColor="#5F5A6F"
                accessibilityLabel="Edit nama panggilan"
                style={{ flex: 1, minWidth: 0, minHeight: 40, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: glass(0.95), color: '#1C182B', fontSize: 16, ...font(600), textAlign: 'center' }}
              />
              <Pressable disabled={inlineBusy} onPress={saveInlineName} accessibilityLabel="Simpan nama" style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: WHITE, alignItems: 'center', justifyContent: 'center' }}>
                <Glyph name="check" size={16} color="#255D4B" width={3} />
              </Pressable>
              <Pressable onPress={() => setActiveEditor(null)} accessibilityLabel="Batal ubah nama" style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1, borderColor: glass(0.55), backgroundColor: glass(0.2), alignItems: 'center', justifyContent: 'center' }}>
                <Glyph name="close" size={16} color={WHITE} />
              </Pressable>
            </View>
          ) : (
            <Pressable disabled={!editMode} onPress={openNameEditor} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 }}>
              <BText title variant="title2" weight={700} color={WHITE} style={{ textAlign: 'center', flexShrink: 1 }}>
                {displayName || 'Sahabat Tide'}
              </BText>
              {editMode && <Glyph name="edit" size={14} color={glass(0.9)} />}
            </Pressable>
          )}

          {editMode && activeEditor === 'bio' ? (
            <View style={{ alignSelf: 'stretch', marginTop: 12, gap: 8 }}>
              <TextInput
                autoFocus
                multiline
                value={inlineBio}
                onChangeText={setInlineBio}
                maxLength={160}
                placeholder="Tulis kalimat pendek yang bikin tenang bulan ini..."
                placeholderTextColor="#5F5A6F"
                accessibilityLabel="Edit bio atau afirmasi"
                style={{ minHeight: 64, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: glass(0.95), color: '#1C182B', fontSize: 14.5, ...font(600), textAlign: 'center', textAlignVertical: 'top' }}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                <HeroPill icon="check" label="Simpan bio" active strong disabled={inlineBusy} onPress={saveInlineBio} />
                <HeroPill label="Batal" onPress={() => setActiveEditor(null)} />
                <BText variant="caption1" color={glass(0.85)} tabular>{inlineBio.length}/160</BText>
              </View>
            </View>
          ) : (
            <Pressable disabled={!editMode} onPress={openBioEditor} style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 6, marginTop: 4 }}>
              <BText variant="footnote" color={glass(0.95)} style={{ textAlign: 'center', flexShrink: 1 }}>
                {bio.trim() || DEFAULT_BIO}
              </BText>
              {editMode && <Glyph name="edit" size={13} color={glass(0.86)} />}
            </Pressable>
          )}

          {!!user?.email && (
            <BText variant="caption1" color={glass(0.82)} style={{ marginTop: 4 }}>{user.email}</BText>
          )}

          {!editMode ? (
            <BText variant="caption1" weight={700} color="#FFF7E8" style={{ marginTop: 12, textAlign: 'center' }}>
              {currentGoalLabel}
              {birthYear ? `  ·  Lahir ${birthYear}` : ''}
            </BText>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 12 }}>
              <HeroPill icon="camera" label="Foto" active={activeEditor === 'avatar'} onPress={() => toggleEditor('avatar')} />
              <HeroPill icon="target" label={currentGoalLabel} active={activeEditor === 'goal'} onPress={() => toggleEditor('goal')} />
              <HeroPill label={birthYear ? `Lahir ${birthYear}` : '+ Tahun lahir'} active={activeEditor === 'year'} onPress={openYearEditor} />
              {stickerOptions.length > 0 && (
                <HeroPill icon="palette" label={favoriteSticker ? 'Stiker' : '+ Stiker'} active={activeEditor === 'sticker'} onPress={() => toggleEditor('sticker')} />
              )}
              <HeroPill icon="palette" label="Efek latar" active={activeEditor === 'bg'} strong onPress={() => toggleEditor('bg')} />
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', marginTop: 16 }}>
          <HeroPill
            icon={user ? 'cloud' : 'info'}
            label={user ? `${providerLabel}${syncState === 'saving' ? ' · Menyimpan…' : ' · Tersinkron'}` : 'Mode perangkat ini'}
            active={activeEditor === 'mode'}
            onPress={() => toggleEditor('mode')}
          />
        </View>

        {showDrawer && (
          <View style={{ marginTop: 12, borderRadius: 16, padding: 12, backgroundColor: C.card, borderWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <BText variant="footnote" weight={800} style={{ flex: 1 }}>{drawerTitle}</BText>
              <Pressable onPress={() => setActiveEditor(null)} hitSlop={10} accessibilityLabel="Tutup editor">
                <Glyph name="close" size={16} color={C.soft} />
              </Pressable>
            </View>

            {activeEditor === 'avatar' && (
              <View style={{ gap: 12 }}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                  <Button size="sm" label={inlineBusy ? 'Memproses…' : photo ? 'Ganti foto' : 'Unggah foto'} fill={C.berry} color={C.onBerry} disabled={inlineBusy} onPress={() => void handlePickPhoto()} />
                  {hasCustomDataPhoto && (
                    <MiniButton
                      icon="trash"
                      label={providerPhoto ? 'Pakai foto akun' : 'Hapus foto'}
                      bg={C.blush}
                      color={C.berry}
                      disabled={inlineBusy}
                      onPress={() => void quickSave({ photoURL: '' }, providerPhoto ? 'Kembali memakai foto akun.' : 'Foto kustom dihapus.', 'Gagal menghapus foto.')}
                    />
                  )}
                  {stickerOptions.length > 0 && (
                    <MiniButton icon="palette" label="Atur stiker avatar" bg={C.sun} color={C.amberInk} onPress={() => setActiveEditor('sticker')} />
                  )}
                </View>
                <BText variant="caption1" color={C.soft}>Foto otomatis dipotong kotak agar ringan.</BText>
              </View>
            )}

            {activeEditor === 'goal' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {CYCLE_GOALS.map((g) => (
                  <Chip key={g.id} label={g.label} on={cycleGoal === g.id} onPress={() => handleQuickGoal(g.id)} />
                ))}
              </View>
            )}

            {activeEditor === 'year' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                <TextInput
                  autoFocus
                  value={inlineYear}
                  onChangeText={(v) => setInlineYear(v.replace(/\D/g, '').slice(0, 4))}
                  onSubmitEditing={saveInlineYear}
                  keyboardType="number-pad"
                  placeholder="Contoh: 2000"
                  placeholderTextColor={C.soft}
                  accessibilityLabel="Tahun lahir"
                  style={[inputStyle(), { width: 140 }]}
                />
                <Button size="sm" label={inlineBusy ? 'Menyimpan…' : 'Simpan'} fill={C.berry} color={C.onBerry} disabled={inlineBusy} onPress={saveInlineYear} />
                <BText variant="caption1" color={C.soft}>Rentang 1950–2020</BText>
              </View>
            )}

            {activeEditor === 'sticker' && (
              <StickerPicker ids={stickerOptions} value={favoriteSticker} onPick={handleQuickSticker} />
            )}

            {activeEditor === 'bg' && (
              <View style={{ gap: 12 }}>
                {bgOptions.map((item) => {
                  const active = effectiveBgEffect === item.id;
                  return (
                    <View key={item.id} style={{ borderRadius: 16, borderWidth: active ? 2 : 1, borderColor: active ? C.berry : C.line, backgroundColor: item.got ? C.card : C.muted, padding: 12, gap: 8 }}>
                      <Pressable disabled={!item.got} onPress={() => void handleQuickBgEffect(item.id)} style={{ height: 56, borderRadius: 12, overflow: 'hidden', opacity: item.got ? 1 : 0.72 }}>
                        <Gradient stops={[[0, theme.bgTop], [0.62, theme.bgMid], [1, theme.bgBottom]]} />
                        <ProfileBgEffectLayer effect={item.id} compact />
                        <Gradient vertical stops={[[0.2, '#190C23', 0], [1, '#190C23', 0.42]]} />
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 6 }}>
                          <BText variant="caption1" weight={800} color={WHITE}>{item.name}</BText>
                          {!item.got ? <Glyph name="lock" size={13} color={WHITE} /> : active ? <Glyph name="check" size={14} color={WHITE} /> : null}
                        </View>
                      </Pressable>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <BText variant="caption1" color={item.got ? C.soft : C.ink} style={{ flex: 1 }}>{item.got ? item.desc : item.how}</BText>
                        {!item.got && item.actionTab && (
                          <MiniButton label={MISSION_LABEL[item.actionTab] || 'Catat'} bg={C.muted} color={C.ink} onPress={() => handleMissionShortcut(item.actionTab)} />
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {activeEditor === 'mode' && (user ? (
              <BText variant="footnote" color={C.soft}>
                Profil dan catatan siklusmu sudah terhubung ke akun {providerLabel}{user.email ? ` (${user.email})` : ''}. Perubahan disimpan otomatis ke cloud agar tetap aman saat membuka Tide di perangkat lain.
              </BText>
            ) : (
              <View style={{ gap: 12 }}>
                <BText variant="footnote" color={C.soft}>
                  Data siklus, catatan harian, dan profilmu saat ini hanya disimpan di perangkat ini (belum masuk akun). Jika berpindah perangkat atau menghapus aplikasi, catatan tidak otomatis terbawa.
                </BText>
                <Button size="sm" label="Masuk & sinkronkan akun" fill={C.berry} color={C.onBerry} style={{ alignSelf: 'flex-start' }} onPress={() => { setActiveEditor(null); onTab('akun'); }} />
              </View>
            ))}
          </View>
        )}

        {!!heroMsg && (
          <View style={{ marginTop: 12, alignSelf: 'center', backgroundColor: WHITE, borderRadius: 12, borderWidth: 1, borderColor: heroMsg.ok ? '#255D4B' : '#B3261E', paddingHorizontal: 16, paddingVertical: 6 }}>
            <BText variant="caption1" weight={800} color={heroMsg.ok ? '#255D4B' : '#B3261E'} style={{ textAlign: 'center' }}>{heroMsg.text}</BText>
          </View>
        )}
      </View>

      {/* Ringkasan angka */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
        {[
          [summaryStats.periods, 'siklus', 'Haid tercatat'],
          [summaryStats.cycle, 'hari', 'Rata-rata siklus'],
          [summaryStats.logDays, 'catatan', 'Hari jurnal'],
          [summaryStats.stickers, `/ ${STICKER_IDS.length}`, 'Stiker terbuka'],
        ].map(([value, unit, label]) => (
          <Sketch key={label} fill={C.card} pad={16} lift={1} style={{ width: '48.2%' }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <BText title variant="title2" weight={700} color={C.ink} tabular>{value}</BText>
              <BText variant="caption1" color={C.soft}>{unit}</BText>
            </View>
            <BText variant="footnote" color={C.soft}>{label}</BText>
          </Sketch>
        ))}
      </View>

      {/* Tabs */}
      <Tabs
        value={tab}
        onChange={onTab}
        items={[
          { id: 'profil', label: 'Data diri' },
          { id: 'aktivitas', label: 'Utas & Komen' },
          { id: 'akun', label: 'Akun' },
        ]}
      />

      {/* Tab 1: Data diri */}
      {tab === 'profil' && (
        <View style={{ gap: 16 }}>
          <Sketch pad={20} lift={1}>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <BText title variant="body" weight={700}>Detail profil</BText>
                <BText variant="caption1" color={C.soft}>{editMode ? 'Edit cepat aktif' : 'Profil pribadi'}</BText>
              </View>
              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 2 }}>
                  <BText variant="footnote" weight={700} color={C.soft} style={{ marginBottom: 6 }}>Nama panggilan</BText>
                  <TextInput value={displayName} onChangeText={(v) => { setDisplayName(v); setSaveMsg(''); }} maxLength={60} placeholder="Contoh: Nisa" placeholderTextColor={C.soft} style={inputStyle()} />
                </View>
                <View style={{ flex: 1 }}>
                  <BText variant="footnote" weight={700} color={C.soft} style={{ marginBottom: 6 }}>Tahun lahir</BText>
                  <TextInput value={birthYear} onChangeText={(v) => { setBirthYear(v.replace(/\D/g, '').slice(0, 4)); setSaveMsg(''); }} keyboardType="number-pad" placeholder="2000" placeholderTextColor={C.soft} style={[inputStyle(), { width: '100%' }]} />
                </View>
              </View>
              <View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                  <BText variant="footnote" weight={700} color={C.soft}>Bio / afirmasi singkat</BText>
                  <BText variant="caption1" color={C.soft} tabular>{bio.length}/160</BText>
                </View>
                <TextInput value={bio} onChangeText={(v) => { setBio(v); setSaveMsg(''); }} multiline maxLength={160} placeholder="Tulis kalimat pendek yang bikin tenang bulan ini..." placeholderTextColor={C.soft} style={[inputStyle(), { minHeight: 84, textAlignVertical: 'top' }]} />
              </View>
              <View>
                <BText variant="footnote" weight={700} color={C.soft} style={{ marginBottom: 8 }}>Fokus utama</BText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {CYCLE_GOALS.map((g) => (
                    <Chip key={g.id} label={g.label} on={cycleGoal === g.id} onPress={() => { setCycleGoal(g.id); setSaveMsg(''); }} />
                  ))}
                </View>
              </View>
              {stickerOptions.length > 0 && (
                <View>
                  <RoughLine style={{ marginBottom: 12 }} />
                  <BText variant="footnote" weight={700} color={C.soft} style={{ marginBottom: 8 }}>Stiker favorit di profil</BText>
                  <StickerPicker ids={stickerOptions} value={favoriteSticker} onPick={(id) => { setFavoriteSticker(id); setSaveMsg(''); }} />
                </View>
              )}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
                <Button label={saving ? 'Menyimpan...' : 'Simpan profil'} fill={C.berry} color={C.onBerry} disabled={saving} onPress={() => void handleSave()} />
                {!!saveMsg && <BText variant="footnote" weight={700} color={saveMsg.includes('berhasil') ? C.leaf : C.berry}>{saveMsg}</BText>}
              </View>
            </View>
          </Sketch>

          <ThemeAndEffects
            theme={theme}
            themeMood={themeMood}
            onTheme={handleTheme}
            bgOptions={bgOptions}
            unlockedCount={unlockedBgSet.size}
            activeEffect={effectiveBgEffect}
            activeLabel={currentBgLabel}
            onEffect={handleEffect}
          />

          <Sketch fill={C.card} pad={18} lift={1}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <SectionTitle icon="award" tint={C.ink} color={C.ink}>Koleksi & berbagi</SectionTitle>
              {onOpenMissions && <MiniButton label="Lihat semua misi" bg={C.muted} color={C.ink} onPress={onOpenMissions} />}
            </View>
            <BText variant="footnote" color={C.soft} style={{ marginTop: 8 }}>
              Kamu sudah membuka {summaryStats.stickers} dari {STICKER_IDS.length} stiker dan {unlockedBgSet.size} dari {bgOptions.length} efek latar spesial.
            </BText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
              {onShareApp && <Button size="sm" label="Bagikan Tide" fill={C.card} color={C.ink} onPress={() => void onShareApp()} />}
            </View>
          </Sketch>
        </View>
      )}

      {/* Tab 2: Utas & Komentar */}
      {tab === 'aktivitas' && (
        !user ? (
          <Sketch pad={24} lift={1}>
            <View style={{ alignItems: 'center', gap: 12 }}>
              <Glyph name="chat" size={26} color={C.violet} />
              <BText title variant="title3" weight={700} style={{ textAlign: 'center' }}>Masuk untuk melihat riwayat utas & komentarmu</BText>
              <BText variant="footnote" color={C.soft} style={{ textAlign: 'center' }}>Semua utas dan komentar yang kamu kirim di Komunitas Tide akan tersusun rapi di sini.</BText>
              <Button label="Masuk di tab Akun" size="sm" fill={C.berry} color={C.onBerry} onPress={() => onTab('akun')} />
            </View>
          </Sketch>
        ) : (
          <View style={{ gap: 12 }}>
            <Sketch pad={14} lift={1}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[
                  ['semua', `Semua (${activity.posts.length + activity.replies.length})`],
                  ['utas', `Utas (${activity.posts.length})`],
                  ['komentar', `Komentar (${activity.replies.length})`],
                ].map(([id, label]) => (
                  <MiniButton key={id} label={label} bg={activityFilter === id ? C.card : C.muted} color={activityFilter === id ? C.ink : C.soft} border={activityFilter === id ? C.ink : C.line} onPress={() => setActivityFilter(id)} />
                ))}
                <MiniButton icon="renew" label={activityLoading ? 'Memuat…' : 'Segarkan'} disabled={activityLoading} onPress={() => void loadOwnActivity(user.uid)} />
                {onGoTab && <MiniButton label="Buka Komunitas" bg={C.card} color={C.ink} onPress={() => onGoTab('Komunitas')} />}
              </View>
            </Sketch>

            {activityLoading && activityLoadedFor !== user.uid ? (
              <View style={{ alignItems: 'center', gap: 8, paddingVertical: 20 }}>
                <ActivityIndicator color={C.berry} />
                <BText variant="footnote" color={C.soft}>Mengumpulkan riwayat utas dan komentarmu</BText>
              </View>
            ) : (
              <>
                {activityFilter !== 'komentar' && (
                  <View style={{ gap: 12 }}>
                    <SectionTitle icon="chat" tint={C.ink}>Utas yang kamu buat ({activity.posts.length})</SectionTitle>
                    {activity.posts.length === 0 && (
                      <Sketch pad={20}>
                        <View style={{ alignItems: 'center', gap: 12 }}>
                          <BText variant="footnote" color={C.soft} style={{ textAlign: 'center' }}>Kamu belum pernah membuat utas di komunitas.</BText>
                          {onGoTab && <Button size="sm" label="Tulis utas pertama" fill={C.card} color={C.ink} onPress={() => onGoTab('Komunitas')} />}
                        </View>
                      </Sketch>
                    )}
                    {activity.posts.map((post) => {
                      const topic = TOPIC_MAP[post.topic] || TOPIC_MAP.umum;
                      return (
                        <Sketch key={post.id} pad={16} lift={1}>
                          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                              <BText variant="caption1" weight={800} color={topic.ink}>#{topic.label}</BText>
                              {post.anonymous && <BText variant="caption1" weight={700} color={C.violet}>· Anonim (hanya terlihat olehmu)</BText>}
                            </View>
                            <BText variant="caption1" color={C.soft}>{formatRelativeTime(post.createdAtMs)}</BText>
                          </View>
                          <BText variant="footnote" color={C.ink}>{post.content}</BText>
                          {!!post.imageData && (
                            <Image source={{ uri: post.imageData }} accessibilityLabel="Lampiran utas" resizeMode="cover" style={{ marginTop: 8, width: '100%', height: 170, borderRadius: 12, borderWidth: 1, borderColor: C.line }} />
                          )}
                          <BText variant="caption1" color={C.soft} style={{ marginTop: 12 }} tabular>
                            +{post.upCount - post.downCount} dukungan   {post.replyCount} balasan
                          </BText>
                        </Sketch>
                      );
                    })}
                  </View>
                )}

                {activityFilter !== 'utas' && (
                  <View style={{ gap: 12 }}>
                    <SectionTitle icon="chat" tint={C.violet}>Komentarmu di utas ({activity.replies.length})</SectionTitle>
                    {activity.replies.length === 0 && (
                      <Sketch pad={20}>
                        <BText variant="footnote" color={C.soft} style={{ textAlign: 'center' }}>Belum ada komentar di utas komunitas.</BText>
                      </Sketch>
                    )}
                    {activity.replies.map((reply) => {
                      const topic = TOPIC_MAP[reply.postTopic] || TOPIC_MAP.umum;
                      return (
                        <Sketch key={`${reply.postId}_${reply.id}`} pad={16} lift={1}>
                          <View style={{ backgroundColor: C.muted, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginBottom: 12, gap: 4 }}>
                            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 }}>
                              <BText variant="caption1" color={C.soft}>Membalas <BText variant="caption1" weight={800}>{reply.postAuthorName}</BText></BText>
                              <BText variant="caption1" weight={800} color={topic.ink}>#{topic.label}</BText>
                            </View>
                            <BText variant="caption1" color={C.soft} numberOfLines={2}>“{reply.postContent}”</BText>
                          </View>
                          <BText variant="footnote" color={C.ink}>{reply.content}</BText>
                          <BText variant="caption1" color={C.soft} style={{ marginTop: 8 }}>
                            {formatRelativeTime(reply.createdAtMs)}{reply.anonymous ? '  · Anonim (hanya terlihat olehmu)' : ''}
                          </BText>
                        </Sketch>
                      );
                    })}
                  </View>
                )}
              </>
            )}
          </View>
        )
      )}

      {/* Tab 3: Akun & Sinkronisasi Cloud */}
      {tab === 'akun' && (
        <View style={{ gap: 16 }}>
        <Sketch pad={20} lift={1}>
          <View style={{ marginBottom: 12 }}>
            <SectionTitle icon={user ? 'cloud' : 'phone'} tint={user ? C.leaf : C.violet}>Akun & sinkronisasi</SectionTitle>
          </View>
          {user ? (
            <View style={{ gap: 12 }}>
              <View style={{ backgroundColor: C.muted, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 12 }}>
                <BText variant="subheadline" weight={800} color={C.ink}>Terhubung sebagai {user.displayName || displayName || user.email}</BText>
                <BText variant="caption1" color={C.soft}>{user.email || `Provider: ${providerLabel}`}</BText>
              </View>
              <Button label="Keluar akun" fill={C.card} color={C.berry} onPress={() => void onSignOut()} />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <BText variant="footnote" color={C.soft}>
                Hubungkan akun agar catatan siklus, stiker, efek latar, dan pengaturan pribadimu aman tersinkron antara Web dan HP.
              </BText>
              {Platform.OS === 'web' && (
                <View style={{ gap: 8 }}>
                  <Button
                    label={authBusy === 'google' ? 'Menghubungkan…' : 'Hubungkan Google'}
                    fill={C.card}
                    disabled={authBusy !== null}
                    onPress={async () => {
                      setAuthBusy('google'); setAuthMsg('');
                      try { await signInWithGoogle(); } catch (e) { setAuthMsg(formatAuthError(e, 'google')); } finally { setAuthBusy(null); }
                    }}
                  />
                  <Button
                    label={authBusy === 'apple' ? 'Menghubungkan…' : 'Hubungkan Apple'}
                    fill="#1F1B2E"
                    color="#FFFFFF"
                    disabled={authBusy !== null}
                    onPress={async () => {
                      setAuthBusy('apple'); setAuthMsg('');
                      try { await signInWithApple(); } catch (e) { setAuthMsg(formatAuthError(e, 'apple')); } finally { setAuthBusy(null); }
                    }}
                  />
                </View>
              )}
              <View style={{ gap: 8, backgroundColor: C.paper, borderRadius: 16, padding: 12 }}>
                <Box value={authEmail} onChangeText={setAuthEmail} placeholder="Email" keyboardType="email-address" autoCapitalize="none" />
                <Box value={authPass} onChangeText={setAuthPass} placeholder="Kata sandi (min. 6 karakter)" secureTextEntry />
                <Button
                  label={authBusy === 'email' ? 'Memproses…' : authReg ? 'Daftar akun baru' : 'Masuk dengan Email'}
                  fill={C.berry}
                  color="#FFFFFF"
                  disabled={authBusy !== null}
                  onPress={async () => {
                    setAuthBusy('email'); setAuthMsg('');
                    try {
                      if (authReg) await signUpWithEmail(authEmail, authPass, displayName || 'Sahabat Tide');
                      else await signInWithEmail(authEmail, authPass);
                    } catch (e) {
                      setAuthMsg(formatAuthError(e, 'email'));
                    } finally {
                      setAuthBusy(null);
                    }
                  }}
                />
                <Pressable onPress={() => setAuthReg((v) => !v)}>
                  <BText variant="caption1" weight={700} color={C.violet} style={{ textAlign: 'center' }}>
                    {authReg ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar baru'}
                  </BText>
                </Pressable>
              </View>
              {!!authMsg && <BText variant="footnote" color={C.berry}>{authMsg}</BText>}
            </View>
          )}
        </Sketch>

        <Sketch fill={C.card} pad={20} lift={1}>
          <SectionTitle icon="share" tint={C.ink} color={C.ink}>Ajak teman pakai Tide</SectionTitle>
          <BText variant="footnote" color={C.soft} style={{ marginTop: 8 }}>
            Bagikan Tide ke sahabatmu untuk langsung membuka efek latar profil <BText variant="footnote" weight={800} color={C.ink}>Kelopak Sakura</BText>.
          </BText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
            {onShareApp && <Button size="sm" label="Bagikan Tide sekarang" fill={C.muted} color={C.ink} onPress={() => void onShareApp()} />}
          </View>
        </Sketch>
        </View>
      )}

    </View>
  );
});
