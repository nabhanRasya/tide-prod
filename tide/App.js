import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WEB_URL } from './src/config';
import {
  Manrope_500Medium,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/manrope';
import { Urbanist_500Medium, Urbanist_600SemiBold, Urbanist_700Bold, Urbanist_800ExtraBold } from '@expo-google-fonts/urbanist';
import { ActivityIndicator, AppState, Platform, Pressable, SafeAreaView, ScrollView, StatusBar, View } from 'react-native';
import { BG_EFFECTS, unlocked, unlockedBgEffects } from './src/achievements';
import { askBinarChat } from './src/ai';
import { EMPTY } from './src/backup';
import { Community } from './src/community';
import { Curhat } from './src/curhat';
import { addStart, BULAN, exampleData, setEnd, stats, summary, todayStr } from './src/cycle';
import { TabIcon } from './src/doodles';
import {
  auth,
  buildCycleSignature,
  checkFirestoreConnection,
  DEFAULT_PROFILE,
  ensureUserProfile,
  ackConnectorChanges,
  loadCloudCycleState,
  loadConnectorInbox,
  onAuthStateChanged,
  saveCloudCycleState,
  saveUserProfile,
  signOutAccount,
} from './src/firebase';
import { AppBar, BottomNav, MoreMenu, ProfileButton, TrophyButton, WeekStrip } from './src/header';
import { HistoryCharts } from './src/historyCharts';
import { lookAt } from './src/gaze';
import { AppIcon } from './src/icons';
import { InfoPageModal } from './src/infoPages';
import { KeyboardProvider } from './src/keyboard';
import { Missions } from './src/missions';
import { MonthlyInsightsCard } from './src/monthlyInsightsCard';
import { Extras, Lock, QuickSetup, Settings } from './src/more';
import { FadeIn } from './src/motion';
import { notifyWater, scheduleReminder } from './src/notify';
import { startWaterReminder } from './src/waterReminder';
import { Onboarding } from './src/onboarding';
import { firstName, localTip, profile as buildProfileContext, question } from './src/profil';
import { ProfileView } from './src/profileView';
import { Calendar, History, Home } from './src/screens';
import { getPin, setPin } from './src/secure';
import { shareText } from './src/share';
import { SignIn } from './src/signin';
import { LiveSticker, STICKERS } from './src/stickers';
import { mergeOnLogin } from './src/sync';
import { applyConnectorChanges } from './src/connector';
import { clampWaterMl } from './src/hydration';
import { Ambient, applyPalette, BText, Button, C, Glyph, IconButton, Sketch, Tabs } from './src/theme';
import { runTool } from './src/tools';

const KEY = 'tide:v1';
const LEGACY_KEY = 'bulanku:v1';
const LOCAL_PROFILE_KEY = 'tide_profile_v1';
const ONBOARDING_KEY = 'tide_onboarding_done_v1';

async function readLocalProfile() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

async function writeLocalProfile(p) {
  try {
    await AsyncStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
    Urbanist_500Medium,
    Urbanist_600SemiBold,
    Urbanist_700Bold,
    Urbanist_800ExtraBold,
  });

  const [data, setData] = useState(null);
  const [tab, setTab] = useState('Beranda');
  const [historyTab, setHistoryTab] = useState('siklus');
  const [today, setToday] = useState(todayStr);
  const [notice, setNotice] = useState('');
  const [undo, setUndo] = useState(null);
  const [pin, setPinState] = useState(null);
  const [locked, setLocked] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(true);
  const [infoPage, setInfoPage] = useState(null);

  const [chat, setChat] = useState([]);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState('profil');
  const [openProfileBgPicker, setOpenProfileBgPicker] = useState(false);
  const [calendarFocusDate, setCalendarFocusDate] = useState(null);
  const [reward, setReward] = useState([]);
  const [bgReward, setBgReward] = useState(null);
  const [hour, setHour] = useState(() => new Date().getHours());

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [syncState, setSyncState] = useState('idle');

  const earned = useRef(null);
  const earnedBg = useRef(null);
  const syncTimer = useRef(null);
  const lastSyncedSigRef = useRef(null);
  const skipNextCloudWrite = useRef(true);
  const [cloudReadyUid, setCloudReadyUid] = useState('');
  const dataRef = useRef(data);
  dataRef.current = data;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const todayRef = useRef(today);
  todayRef.current = today;
  const chatRef = useRef(chat);
  chatRef.current = chat;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  // Boot local data, profile & PIN — start new users empty with QuickSetup.
  useEffect(() => {
    const fresh = () => ({ ...EMPTY, settings: { ...EMPTY.settings } });
    Promise.all([
      AsyncStorage.getItem(KEY).then(async (v) => v || (await AsyncStorage.getItem(LEGACY_KEY))),
      getPin().catch(() => null),
      readLocalProfile(),
      AsyncStorage.getItem(ONBOARDING_KEY).catch(() => null),
    ])
      .then(([raw, p, prof, obFlag]) => {
        let loaded = fresh();
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            loaded = { ...EMPTY, ...parsed, settings: { ...EMPTY.settings, ...parsed.settings } };
          } catch {
            loaded = fresh();
          }
        }
        setOnboardingDone(obFlag === '1');
        setProfile(prof);
        setPinState(p);
        setLocked(Boolean(p));
        setData(loaded);
      })
      .catch(() => {
        setOnboardingDone(false);
        setData(fresh());
      });
  }, []);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        lastSyncedSigRef.current = null;
        return;
      }
      try {
        void checkFirestoreConnection();
        const currentLocal = dataRef.current;
        const fallback = firstName(currentLocal) || profileRef.current.displayName || 'Sahabat';
        const cloudProfile = await ensureUserProfile(nextUser, fallback);
        setProfile(cloudProfile);
        void writeLocalProfile(cloudProfile);

        const cloudState = await loadCloudCycleState(nextUser.uid);
        if (cloudState) {
          skipNextCloudWrite.current = true;
          const merged = currentLocal
            ? mergeOnLogin(currentLocal, cloudState, nextUser.uid)
            : { ...EMPTY, ...cloudState, owner: nextUser.uid };
          const resolvedGoal =
            merged.settings?.cycleGoal && merged.settings.cycleGoal !== 'pantau'
              ? merged.settings.cycleGoal
              : cloudProfile.cycleGoal || merged.settings?.cycleGoal || 'pantau';
          const withName = {
            ...EMPTY,
            ...merged,
            settings: {
              ...EMPTY.settings,
              ...merged.settings,
              name: cloudProfile.displayName || merged.settings?.name || fallback,
              cycleGoal: resolvedGoal,
            },
          };
          if (resolvedGoal !== cloudProfile.cycleGoal) {
            const syncedProfile = { ...cloudProfile, cycleGoal: resolvedGoal };
            setProfile(syncedProfile);
            void writeLocalProfile(syncedProfile);
          }
          const remoteSig = buildCycleSignature(cloudState);
          const mergedSig = buildCycleSignature(withName);
          lastSyncedSigRef.current = remoteSig;
          dataRef.current = withName;
          setData(withName);
          void AsyncStorage.setItem(KEY, JSON.stringify(withName));
          if (mergedSig !== remoteSig && !withName.example) {
            skipNextCloudWrite.current = false;
            lastSyncedSigRef.current = mergedSig;
            void saveCloudCycleState(nextUser.uid, withName);
          }
        } else if (currentLocal) {
          const seeded = {
            ...currentLocal,
            owner: nextUser.uid,
            settings: {
              ...EMPTY.settings,
              ...currentLocal.settings,
              name: cloudProfile.displayName || firstName(currentLocal) || fallback,
              cycleGoal: currentLocal.settings?.cycleGoal || cloudProfile.cycleGoal || 'pantau',
            },
          };
          dataRef.current = seeded;
          setData(seeded);
          void AsyncStorage.setItem(KEY, JSON.stringify(seeded));
          if (!seeded.example) {
            lastSyncedSigRef.current = buildCycleSignature(seeded);
            void saveCloudCycleState(nextUser.uid, seeded);
          }
        }
        setSyncState('saved');
        setCloudReadyUid(nextUser.uid);
      } catch {
        setSyncState('error');
      }
    });
    return () => unsub();
  }, []);

  // Debounced cloud sync
  useEffect(() => {
    if (!authReady || !user || !data || data.example) return;
    if (skipNextCloudWrite.current) {
      skipNextCloudWrite.current = false;
      return;
    }
    const nextSig = buildCycleSignature(data);
    if (nextSig === lastSyncedSigRef.current) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    setSyncState('saving');
    syncTimer.current = setTimeout(() => {
      saveCloudCycleState(user.uid, data)
        .then(() => {
          lastSyncedSigRef.current = nextSig;
          setSyncState('saved');
        })
        .catch(() => setSyncState('error'));
    }, 1000);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [authReady, user, data]);

  // Sama seperti web: selama aplikasi dibuka, ingatkan minum air lewat notifikasi.
  const waterRef = useRef({ data, today });
  waterRef.current = { data, today };
  useEffect(() => {
    if (!data?.settings?.waterRemind) return undefined;
    return startWaterReminder(() => waterRef.current, notifyWater);
  }, [
    data?.settings?.waterRemind,
    data?.settings?.waterIntervalHours,
    data?.settings?.waterStartHour,
    data?.settings?.waterEndHour,
  ]);

  // Foreground refresh of date & scheduled notification
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        setHour(new Date().getHours());
        setToday(todayStr());
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!data) return;
    const next = summary(data.periods, today, data.settings).next;
    scheduleReminder(next, data.settings?.remindDays || 0).catch(() => {});
  }, [data, today]);

  const gotIds = useMemo(() => (data ? unlocked(data) : []), [data]);
  const gotBgIds = useMemo(() => (data ? unlockedBgEffects(data, gotIds.length) : ['classic']), [data, gotIds.length]);

  useEffect(() => {
    if (!data) return;
    const fresh = earned.current ? gotIds.filter((id) => !earned.current.includes(id)) : [];
    earned.current = [...new Set([...(earned.current || []), ...gotIds])];
    if (fresh.length) setReward(fresh);
  }, [data, gotIds]);

  useEffect(() => {
    if (!data) return;
    const freshBg = earnedBg.current ? gotBgIds.filter((id) => !earnedBg.current.includes(id)) : [];
    earnedBg.current = [...new Set([...(earnedBg.current || []), ...gotBgIds])];
    if (freshBg.length) setBgReward(freshBg[0]);
  }, [data, gotBgIds]);

  useEffect(() => {
    if (!reward.length) return;
    const t = setTimeout(() => setReward([]), 4200);
    return () => clearTimeout(t);
  }, [reward]);

  useEffect(() => {
    if (!bgReward) return;
    const t = setTimeout(() => setBgReward(null), 5000);
    return () => clearTimeout(t);
  }, [bgReward]);

  const keep = useCallback((d) => {
    dataRef.current = d;
    setData(d);
    AsyncStorage.setItem(KEY, JSON.stringify(d)).catch(() => {
      setNotice('Data tidak bisa disimpan di perangkat ini.');
    });
  }, []);

  const save = useCallback((value) => {
    setNotice('');
    setUndo(null);
    keep({ ...value, updatedAt: Date.now() });
  }, [keep]);

  // Terapkan catatan dari Konektor AI saat dibuka, kembali aktif, dan tiap menit.
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || cloudReadyUid !== uid) return undefined;
    let busy = false;
    const pull = async () => {
      if (busy) return;
      busy = true;
      try {
        const { changes } = await loadConnectorInbox(uid);
        const current = dataRef.current;
        if (!changes.length || !current) return;
        const base = current.example ? { ...current, periods: [], logs: {}, example: false } : current;
        save(applyConnectorChanges(base, changes));
        await ackConnectorChanges(uid, changes.map((c) => c.id));
        setNotice(`${changes.length} catatan dari Konektor AI ditambahkan.`);
      } catch {
        // Dicoba lagi pada putaran berikutnya.
      } finally {
        busy = false;
      }
    };
    pull();
    const timer = setInterval(pull, 60000);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') pull();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [user, cloudReadyUid, save]);

  const apply = useCallback((fn, date) => {
    const current = dataRef.current;
    if (!current) return;
    const base = current.example ? { ...EMPTY, settings: current.settings } : current;
    const r = fn(base.periods, date, todayRef.current, base.settings);
    if (r.error) setNotice(r.error);
    else {
      save({ ...base, periods: r.periods });
      setUndo(current);
    }
  }, [save]);

  const markMilestone = useCallback((flag) => {
    const current = dataRef.current;
    if (!current || current.settings?.[flag]) return;
    keep({
      ...current,
      updatedAt: Date.now(),
      settings: { ...current.settings, [flag]: true },
    });
  }, [keep]);

  const handleShareApp = useCallback(async () => {
    try {
      const pitch = 'Coba Tide — tracker menstruasi pastel dengan jurnal harian & teman curhat Binar!';
      const msg = await shareText(WEB_URL ? `${pitch}\n${WEB_URL}` : pitch);
      markMilestone('didShareApp');
      if (msg) setNotice(msg);
    } catch {
      setNotice('Tidak bisa membagikan tautan.');
    }
  }, [markMilestone]);

  const handleSaveProfile = useCallback(async (patch) => {
    const prev = profileRef.current;
    const next = { ...prev, ...patch, uid: user?.uid || prev.uid || 'local' };
    profileRef.current = next;
    setProfile(next);
    void writeLocalProfile(next);

    if ((patch.displayName || patch.cycleGoal) && dataRef.current) {
      save({
        ...dataRef.current,
        settings: {
          ...dataRef.current.settings,
          ...(patch.displayName ? { name: patch.displayName } : {}),
          ...(patch.cycleGoal ? { cycleGoal: patch.cycleGoal } : {}),
        },
      });
    }

    if (user) {
      setSyncState('saving');
      try {
        await saveUserProfile(user.uid, patch);
        setSyncState('saved');
      } catch (err) {
        setSyncState('error');
        throw err;
      }
    }
  }, [user, save]);

  const handleSignOut = useCallback(async () => {
    await signOutAccount();
    setUser(null);
    setSyncState('idle');
    setProfile((prev) => {
      const localOnly = {
        ...prev,
        uid: 'local',
        provider: 'other',
        email: undefined,
        photoURL: prev.photoURL?.startsWith('data:') ? prev.photoURL : undefined,
      };
      void writeLocalProfile(localOnly);
      return localOnly;
    });
  }, []);

  const sendChat = useCallback(async (content) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setChatError('');
    let history = [...chatRef.current, { role: 'user', content }];
    chatRef.current = history;
    setChat(history);

    const activeToday = todayRef.current;
    const callGroq = async (msgs) => {
      let recent = msgs.slice(-14);
      const firstUserIdx = recent.findIndex((m) => m.role === 'user');
      if (firstUserIdx > 0) recent = recent.slice(firstUserIdx);
      const currentData = dataRef.current;
      const prof = profileRef.current;
      const activeUserName = currentData ? firstName(currentData) || prof.displayName : prof.displayName;
      return askBinarChat({
        messages: recent,
        today: activeToday,
        name: activeUserName,
        context: currentData ? buildProfileContext(currentData, activeToday, { bio: prof.bio, cycleGoal: prof.cycleGoal }) : '',
      });
    };

    const mergeSources = (acc, list) => {
      if (!Array.isArray(list)) return;
      for (const s of list) {
        if (s && typeof s.url === 'string' && !acc.has(s.url)) {
          acc.set(s.url, s);
        }
      }
    };

    try {
      const sourceMap = new Map();
      let reply = await callGroq(history);
      mergeSources(sourceMap, reply.sources);
      const calls = (reply.tool_calls || []).slice(0, 6);
      const serverToolResults =
        reply.server_tool_results && typeof reply.server_tool_results === 'object' ? reply.server_tool_results : {};

      if (calls.length) {
        history = [...history, { role: 'assistant', content: reply.content || '', tool_calls: calls }];
        const before = dataRef.current;
        let pendingAction = null;
        let mergedProfilePatch = null;
        let pendingNavTab = null;

        if (before) {
          let draft = before;
          const order = [...calls].sort((x, y) => (x?.function?.name === 'mulai_haid' ? -1 : y?.function?.name === 'mulai_haid' ? 1 : 0));
          let changed = false;
          order.forEach((call) => {
            const serverResult = serverToolResults[call.id];
            if (typeof serverResult === 'string') {
              history = [...history, { role: 'tool', tool_call_id: call.id, content: serverResult, hidden: true }];
              return;
            }
            const fnName = call?.function?.name;
            const isLogTool = fnName === 'mulai_haid' || fnName === 'selesai_haid' || fnName === 'catat_harian';
            const baseForTool = draft.example && isLogTool ? { ...EMPTY, settings: draft.settings } : draft;
            const r = runTool(baseForTool, call, activeToday);
            if (r.ok && !r.pendingAction) {
              draft = r.data;
            }
            if (r.pendingAction) {
              pendingAction = r.pendingAction;
              history = [...history, { role: 'tool', tool_call_id: call.id, content: r.text, hidden: true }];
              return;
            }
            changed = changed || r.ok;
            if (r.profilePatch) {
              mergedProfilePatch = { ...(mergedProfilePatch || {}), ...r.profilePatch };
            }
            if (r.navTab) {
              pendingNavTab = r.navTab;
            }
            history = [...history, { role: 'tool', tool_call_id: call.id, content: r.text }];
          });
          if (changed) {
            save(draft);
            setUndo(before);
          }
        }
        if (mergedProfilePatch) {
          void handleSaveProfile(mergedProfilePatch).catch(() => {});
        }
        setChat(history);
        reply = await callGroq(history);
        mergeSources(sourceMap, reply.sources);
        const allSources = Array.from(sourceMap.values()).slice(0, 4);
        history = [
          ...history,
          {
            role: 'assistant',
            content: reply.content || '',
            ...(allSources.length ? { sources: allSources } : {}),
            ...(pendingAction ? { pendingAction } : {}),
          },
        ];
        if (pendingNavTab && pendingNavTab !== 'Curhat') {
          const targetTab = pendingNavTab;
          setTimeout(() => {
            setTab(targetTab);
            setMissionsOpen(false);
            setProfileOpen(false);
          }, 260);
        }
      } else {
        const allSources = Array.from(sourceMap.values()).slice(0, 4);
        history = [
          ...history,
          {
            role: 'assistant',
            content: reply.content || '',
            ...(allSources.length ? { sources: allSources } : {}),
          },
        ];
      }
      chatRef.current = history;
      setChat(history);
      markMilestone('didAi');
    } catch (err) {
      chatRef.current = history;
      setChat(history);
      setChatError(err?.message || 'Gagal menghubungi Binar. Coba lagi sebentar.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [save, markMilestone, handleSaveProfile]);

  const confirmChatAction = useCallback((actionId) => {
    const target = chatRef.current.find(
      (m) => m.pendingAction?.id === actionId && m.pendingAction?.status === 'pending',
    );
    if (!target?.pendingAction) return;
    const action = target.pendingAction;
    const current = dataRef.current;

    if (action.type === 'hapus_haid' && current) {
      const tanggal = String(action.payload?.tanggal || '');
      const nextPeriods = (current.periods || []).filter((p) => p.start !== tanggal);
      save({ ...current, periods: nextPeriods });
      setUndo(current);
      setNotice('Catatan haid dihapus.');
    } else if (action.type === 'reset_data') {
      save(EMPTY);
      void setPin(null).then(() => { setPinState(null); setLocked(false); }).catch(() => {});
      setNotice('Semua data berhasil dihapus.');
    }

    const nextChat = chatRef.current.map((m) =>
      m.pendingAction?.id === actionId
        ? { ...m, pendingAction: { ...m.pendingAction, status: 'confirmed' } }
        : m,
    );
    chatRef.current = nextChat;
    setChat(nextChat);
  }, [save]);

  const cancelChatAction = useCallback((actionId) => {
    const nextChat = chatRef.current.map((m) =>
      m.pendingAction?.id === actionId && m.pendingAction?.status === 'pending'
        ? { ...m, pendingAction: { ...m.pendingAction, status: 'cancelled' } }
        : m,
    );
    chatRef.current = nextChat;
    setChat(nextChat);
  }, []);

  const onPinChange = useCallback(
    (p) => setPin(p).then(() => { setPinState(p); setLocked(false); }).catch(() => setNotice('PIN tidak bisa disimpan.')),
    [],
  );

  const openTab = useCallback((t, focusDate = null) => {
    setCalendarFocusDate(t === 'Kalender' ? focusDate : null);
    setTab(t);
    setMissionsOpen(false);
    setProfileOpen(false);
    setOpenProfileBgPicker(false);
    setNotice('');
    setUndo(null);
  }, []);

  const openMissions = useCallback(() => {
    setMissionsOpen(true);
    setProfileOpen(false);
    setOpenProfileBgPicker(false);
    setNotice('');
    setUndo(null);
  }, []);

  const openProfile = useCallback(() => {
    setProfileTab('profil');
    setOpenProfileBgPicker(false);
    setProfileOpen(true);
    setMissionsOpen(false);
    setNotice('');
    setUndo(null);
  }, []);

  const openProfileWithBg = useCallback(() => {
    setProfileTab('profil');
    setOpenProfileBgPicker(true);
    setProfileOpen(true);
    setMissionsOpen(false);
  }, []);

  const activeName = data ? firstName(data) || profile.displayName : '';
  const greeting = useMemo(() => question(activeName, hour), [activeName, hour]);
  const tipText = useMemo(() => (data ? localTip(data, today) : ''), [data, today]);
  const cycleInfo = useMemo(() => (data ? summary(data.periods, today, data.settings) : { phase: 'empty', cycleDay: 0 }), [data, today]);

  if (!data || (!fontsLoaded && Platform.OS !== 'web')) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.berry} size="large" />
      </SafeAreaView>
    );
  }

  if (locked) {
    return (
      <Lock
        pin={pin}
        onOpen={() => setLocked(false)}
        onForget={() => {
          keep(EMPTY);
          setChat([]);
          onPinChange(null);
        }}
      />
    );
  }

  const activeThemeKey = `${data.settings?.themePalette || 'lilac'}-${data.settings?.colorMode || 'light'}`;
  applyPalette(data.settings?.themePalette || 'lilac', data.settings?.colorMode || 'light');

  const hasExistingData =
    Boolean(activeName) ||
    Boolean(user) ||
    Boolean(data.settings?.setupDone) ||
    (data.periods?.length || 0) > 0;

  if (!onboardingDone && !hasExistingData) {
    return (
      <KeyboardProvider>
        <Onboarding
          initialName={activeName}
          initialGoal={data.settings?.setupDone ? data.settings?.cycleGoal || profile.cycleGoal : undefined}
          initialCycle={data.settings?.cycle || 28}
          initialPeriod={data.settings?.period || 5}
          initialMode={data.settings?.colorMode || 'light'}
          onThemeChange={(patch) => save({ ...data, settings: { ...data.settings, ...patch } })}
          onCompleteSetup={(opts) => {
            const trimmedName = (opts.name || '').trim();
            const settings = {
              ...data.settings,
              ...(trimmedName ? { name: trimmedName } : {}),
              ...(opts.cycleGoal ? { cycleGoal: opts.cycleGoal } : {}),
              cycle: opts.cycle,
              period: opts.period,
              colorMode: opts.colorMode,
              setupDone: true,
            };
            if (trimmedName || opts.cycleGoal) {
              const patch = {
                ...(trimmedName ? { displayName: trimmedName } : {}),
                ...(opts.cycleGoal ? { cycleGoal: opts.cycleGoal } : {}),
              };
              const nextProf = { ...profile, ...patch };
              setProfile(nextProf);
              void writeLocalProfile(nextProf);
              if (user?.uid) {
                void handleSaveProfile(patch).catch(() => {});
              }
            }
            const added = opts.lastStart ? addStart(data.periods || [], opts.lastStart, today, settings) : null;
            setOnboardingDone(true);
            void AsyncStorage.setItem(ONBOARDING_KEY, '1').catch(() => {});
            save({ ...data, example: false, settings, periods: added && !added.error ? added.periods : data.periods });
          }}
          onSignIn={() => {
            setOnboardingDone(true);
            void AsyncStorage.setItem(ONBOARDING_KEY, '1').catch(() => {});
          }}
          onDone={() => {
            setOnboardingDone(true);
            void AsyncStorage.setItem(ONBOARDING_KEY, '1').catch(() => {});
          }}
        />
      </KeyboardProvider>
    );
  }

  if (!activeName && !user) {
    return (
      <KeyboardProvider>
        <SignIn
          onStart={(n) => {
            setOnboardingDone(true);
            void AsyncStorage.setItem(ONBOARDING_KEY, '1').catch(() => {});
            save({ ...data, settings: { ...data.settings, name: n } });
            const next = { ...profile, displayName: n };
            setProfile(next);
            void writeLocalProfile(next);
          }}
          onReplayOnboarding={() => {
            setOnboardingDone(false);
            void AsyncStorage.removeItem(ONBOARDING_KEY).catch(() => {});
          }}
          onOpenInfo={setInfoPage}
        />
        <InfoPageModal
          page={infoPage}
          onSelectPage={setInfoPage}
          onClose={() => setInfoPage(null)}
        />
      </KeyboardProvider>
    );
  }

  if (!data.settings?.setupDone && !data.example && (data.periods?.length || 0) === 0) {
    return (
      <QuickSetup
        name={activeName}
        initialCycle={data.settings?.cycle || 28}
        initialPeriod={data.settings?.period || 5}
        initialMode={data.settings?.colorMode || 'light'}
        onThemeChange={(patch) => save({ ...data, settings: { ...data.settings, ...patch } })}
        onComplete={(opts) => {
          const settings = {
            ...data.settings,
            cycle: opts.cycle,
            period: opts.period,
            colorMode: opts.colorMode,
            setupDone: true,
          };
          const added = opts.lastStart ? addStart(data.periods || [], opts.lastStart, today, settings) : null;
          save({ ...data, example: false, settings, periods: added && !added.error ? added.periods : data.periods });
        }}
        onSkip={() => save({ ...data, settings: { ...data.settings, setupDone: true } })}
        onLoadExample={() =>
          save({
            ...EMPTY,
            ...exampleData(today),
            settings: { ...EMPTY.settings, ...data.settings, setupDone: true },
          })
        }
      />
    );
  }

  const overlayOpen = missionsOpen || profileOpen;
  const chatting = tab === 'Curhat' && !overlayOpen;

  const chatNavItems = chatting
    ? [
        {
          id: 'nav-beranda',
          label: 'Beranda',
          hint: 'Siklus & air minum hari ini',
          tint: C.muted,
          icon: <TabIcon name="Beranda" on={false} />,
          sectionLabel: 'Menu utama',
          onPress: () => openTab('Beranda'),
        },
        {
          id: 'nav-komunitas',
          label: 'Komunitas',
          hint: 'Cerita & saling dukung',
          tint: C.muted,
          icon: <TabIcon name="Komunitas" on={false} />,
          onPress: () => openTab('Komunitas'),
        },
        {
          id: 'nav-kalender',
          label: 'Kalender',
          hint: 'Jadwal haid & prediksi',
          tint: C.muted,
          icon: <TabIcon name="Kalender" on={false} />,
          onPress: () => openTab('Kalender'),
        },
        {
          id: 'nav-riwayat',
          label: 'Riwayat',
          hint: 'Grafik tren & ringkasan',
          tint: C.muted,
          icon: <TabIcon name="Riwayat" on={false} />,
          dividerAfter: true,
          onPress: () => openTab('Riwayat'),
        },
      ]
    : [];

  const menu = (
    <MoreMenu
      items={[
        ...chatNavItems,
        {
          id: 'profil',
          label: 'Profilku',
          hint: 'Data diri dan akun',
          tint: C.muted,
          icon: (
            <BText title size={20} color={C.ink}>{(activeName || profile.displayName || 'T').slice(0, 1).toUpperCase()}</BText>
          ),
          active: profileOpen,
          onPress: openProfile,
        },
        {
          id: 'atur',
          label: 'Pengaturan',
          hint: 'Siklus, PIN, cadangan',
          tint: C.muted,
          icon: <TabIcon name="Atur" on={false} />,
          active: tab === 'Atur' && !overlayOpen,
          onPress: () => openTab('Atur'),
        },
        {
          id: 'misi',
          label: 'Misi & stiker',
          hint: `${gotIds.length} stiker terbuka`,
          tint: C.muted,
          icon: <Glyph name="trophy" size={18} color={C.ink} />,
          active: missionsOpen,
          onPress: openMissions,
        },
        {
          id: 'theme',
          label: data.settings?.colorMode === 'dark' ? 'Mode terang' : 'Mode gelap',
          hint: 'Ganti suasana warna',
          tint: C.muted,
          icon: <AppIcon name={data.settings?.colorMode === 'dark' ? 'sun' : 'moon'} size={17} color={C.ink} />,
          onPress: () =>
            save({
              ...data,
              settings: { ...data.settings, colorMode: data.settings?.colorMode === 'dark' ? 'light' : 'dark' },
            }),
        },
        {
          id: 'bagikan',
          label: 'Bagikan Tide',
          hint: 'Ajak teman & buka efek latar',
          tint: C.muted,
          icon: <Glyph name="share" size={17} color={C.ink} />,
          dividerAfter: true,
          onPress: () => void handleShareApp(),
        },
        {
          id: 'bantuan',
          label: 'Bantuan & Privasi',
          hint: 'FAQ, kebijakan & disclaimer',
          tint: C.muted,
          icon: <AppIcon name="help-circle" size={17} color={C.ink} />,
          onPress: () => setInfoPage('help'),
        },
        {
          id: 'tentang',
          label: 'Tentang Tide',
          hint: 'Versi 1.0.0 & info aplikasi',
          tint: C.muted,
          icon: <AppIcon name="info" size={17} color={C.ink} />,
          onPress: () => setInfoPage('about'),
        },
      ]}
    />
  );

  const rightActions = (
    <>
      <TrophyButton count={gotIds.length} onPress={openMissions} />
      {menu}
    </>
  );

  const profileButton = (
    <ProfileButton
      name={activeName || profile.displayName}
      photoURL={profile.photoURL || user?.photoURL}
      active={profileOpen}
      onPress={openProfile}
    />
  );

  const bar = profileOpen
    ? {
        title: 'Profilku',
        subtitle: 'Akun dan data diri',
        left: <Pressable onPress={() => setProfileOpen(false)} style={{ padding: 6 }}><Glyph name="back" size={20} /></Pressable>,
        right: rightActions,
      }
    : missionsOpen
      ? {
          title: 'Misi pencapaian',
          subtitle: 'Selesaikan misi, buka stiker',
          left: <Pressable onPress={() => setMissionsOpen(false)} style={{ padding: 6 }}><Glyph name="back" size={20} /></Pressable>,
          right: rightActions,
        }
      : {
          Beranda: { title: greeting, lines: 2, left: profileButton, right: rightActions },
          Komunitas: { title: 'Komunitas', subtitle: 'Cerita, tips & saling dukung', right: rightActions },
          Curhat: {
            title: 'Binar',
            subtitle: busy ? 'sedang mengetik…' : 'Curhat · Jurnal · Kontrol Tide',
            right: (
              <>
                <IconButton
                  name="plus"
                  label="Obrolan baru"
                  size={34}
                  disabled={busy}
                  onPress={() => {
                    chatRef.current = [];
                    setChat([]);
                    setChatError('');
                  }}
                />
                {menu}
              </>
            ),
          },
          Kalender: { title: 'Kalender', subtitle: `Hari ini ${Number(today.slice(8))} ${BULAN[Number(today.slice(5, 7)) - 1]}`, right: rightActions },
          Riwayat: { title: 'Riwayat', subtitle: data.periods.length ? `${data.periods.length} haid tercatat` : 'Belum ada catatan', right: rightActions },
          Atur: { title: 'Pengaturan', subtitle: 'Siklus, pengingat, cadangan', left: <Pressable onPress={() => openTab('Beranda')} style={{ padding: 6 }}><Glyph name="back" size={20} /></Pressable>, right: rightActions },
        }[tab];

  return (
    <KeyboardProvider>
      <SafeAreaView key={activeThemeKey} style={{ flex: 1, backgroundColor: C.paper }}>
        <StatusBar barStyle={data.settings?.colorMode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={C.paper} />
        <Ambient dark={data.settings?.colorMode === 'dark'} />

      <AppBar {...bar} />

      {chatting ? (
        <View style={{ flex: 1 }} onTouchStart={lookAt} onTouchMove={lookAt}>
          <Curhat
            name={activeName}
            phase={cycleInfo.phase}
            cycleDay={cycleInfo.cycleDay}
            messages={chat}
            busy={busy}
            error={chatError}
            onSend={sendChat}
            onResetChat={() => {
              chatRef.current = [];
              setChat([]);
              setChatError('');
            }}
            onConfirmAction={confirmChatAction}
            onCancelAction={cancelChatAction}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 24, gap: 14 }}
          keyboardShouldPersistTaps="handled"
        >
          {data.example && !overlayOpen && (
            <Pressable onPress={() => save({ ...EMPTY, settings: data.settings })}>
              <Sketch fill="rgba(255,255,255,0.75)" pad={10} lift={0}>
                <BText size={16} color={C.soft} style={{ textAlign: 'center' }}>
                  Ini data contoh. Ketuk untuk mulai dengan data kosong.
                </BText>
              </Sketch>
            </Pressable>
          )}

          {profileOpen ? (
            <ProfileView
              tab={profileTab}
              onTab={setProfileTab}
              data={data}
              today={today}
              user={user}
              profile={{ ...profile, displayName: activeName || profile.displayName }}
              syncState={syncState}
              gotIds={gotIds}
              initialEditBg={openProfileBgPicker}
              onGoTab={openTab}
              onShareApp={handleShareApp}
              onOpenMissions={openMissions}
              onSaveProfile={handleSaveProfile}
              onSignOut={handleSignOut}
            />
          ) : missionsOpen ? (
            <Missions
              data={data}
              themeMood={profile.themeMood || 'rose'}
              activeBg={profile.bgEffect || 'classic'}
              onUseBg={openProfileWithBg}
              onGoTab={openTab}
              onShareApp={handleShareApp}
            />
          ) : (
            <>
              {tab === 'Beranda' && (
                <>
                  <WeekStrip compact data={data} today={today} onPress={(d) => openTab('Kalender', d)} />
                  <Home
                    data={data}
                    today={today}
                    tipText={tipText}
                    gotIds={gotIds}
                    cycleGoal={profile.cycleGoal || data.settings?.cycleGoal}
                    onStart={(d) => apply(addStart, d)}
                    onEnd={(d) => apply(setEnd, d)}
                    onLog={(d, log) => {
                      const base = data.example ? { ...EMPTY, settings: data.settings } : data;
                      save({ ...base, logs: { ...base.logs, [d]: log } });
                    }}
                    onSetWater={(d, ml) => {
                      const base = data.example ? { ...EMPTY, settings: data.settings } : data;
                      const existing = base.logs?.[d] || {};
                      const waterMl = clampWaterMl(ml);
                      const nextEntry = { ...existing };
                      if (waterMl > 0) nextEntry.waterMl = waterMl;
                      else delete nextEntry.waterMl;
                      save({ ...base, logs: { ...base.logs, [d]: nextEntry } });
                    }}
                    onSettings={(patch) => save({ ...data, settings: { ...data.settings, ...patch } })}
                    onPickDate={(d) => openTab('Kalender', d)}
                    onLoadExample={() =>
                      save({
                        ...EMPTY,
                        ...exampleData(today),
                        settings: { ...EMPTY.settings, ...data.settings, setupDone: true },
                      })
                    }
                    onPickSticker={(sticker) => {
                      void handleSaveProfile({ favoriteSticker: sticker || '' }).catch(() => {});
                    }}
                  />
                </>
              )}

              {tab === 'Komunitas' && (
                <Community
                  user={user}
                  profile={profile}
                  displayName={activeName || profile.displayName}
                  onPostCreated={() => markMilestone('didPost')}
                  onAiUsed={() => markMilestone('didAi')}
                />
              )}

              {tab === 'Kalender' && (
                <Calendar
                  data={data}
                  today={today}
                  initialDate={calendarFocusDate}
                  gotIds={gotIds}
                  onStart={(d) => apply(addStart, d)}
                  onEnd={(d) => apply(setEnd, d)}
                  onRemove={(d) => {
                    const before = dataRef.current;
                    save({ ...before, periods: before.periods.filter((p) => p.start !== d) });
                    setUndo(before);
                  }}
                  onLog={(d, log) => {
                    const base = data.example ? { ...EMPTY, settings: data.settings } : data;
                    save({ ...base, logs: { ...base.logs, [d]: log } });
                  }}
                />
              )}

              {tab === 'Riwayat' && (
                <View style={{ gap: 14 }}>
                  <Tabs
                    value={historyTab}
                    onChange={setHistoryTab}
                    items={[
                      { id: 'siklus', label: 'Siklus' },
                      { id: 'tren', label: 'Tren' },
                      { id: 'analisis', label: 'Analisis' },
                    ]}
                  />
                  {historyTab === 'siklus' && (
                    <View style={{ gap: 14 }}>
                      <History data={data} />
                      <Extras data={data} today={today} />
                    </View>
                  )}
                  {historyTab === 'tren' && (
                    <HistoryCharts data={data} today={today} onGoLog={() => openTab('Beranda')} />
                  )}
                  {historyTab === 'analisis' && (
                    <MonthlyInsightsCard
                      data={data}
                      today={today}
                      onGoLog={() => openTab('Beranda')}
                      onAiUsed={() => markMilestone('didAi')}
                    />
                  )}
                </View>
              )}

              {tab === 'Atur' && (
                <Settings
                  data={data}
                  hasPin={Boolean(pin)}
                  onSettings={(patch) => {
                    save({ ...data, settings: { ...data.settings, ...patch } });
                    if (patch?.cycleGoal) {
                      void handleSaveProfile({ cycleGoal: patch.cycleGoal }).catch(() => {});
                    }
                  }}
                  onPin={onPinChange}
                  onRestore={save}
                  uid={user?.uid || ''}
                  onReset={() => {
                    save(EMPTY);
                    setChat([]);
                    onPinChange(null);
                  }}
                  onName={(n) => {
                    save({ ...data, settings: { ...data.settings, name: n } });
                    void handleSaveProfile({ displayName: n });
                  }}
                  onShareApp={() => void handleShareApp()}
                  onOpenInfo={setInfoPage}
                />
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* Reward Banners */}
      {reward.length > 0 && (
        <Pressable
          onPress={() => { setReward([]); openMissions(); }}
          style={{
            position: 'absolute',
            bottom: (Boolean(notice) || Boolean(undo)) ? (chatting ? 154 : 146) : (chatting ? 96 : 88),
            left: 16,
            right: 16,
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: C.card,
            opacity: 0.96,
            borderWidth: 1,
            borderColor: C.line,
            shadowColor: '#000',
            shadowOpacity: 0.08,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <LiveSticker id={reward[0]} size={34} />
            <View style={{ flex: 1 }}>
              <BText bold size={14} color={C.leaf}>Stiker baru terbuka</BText>
              <BText size={12.5} color={C.soft}>
                {reward.length > 1 ? `${reward.length} stiker terbuka` : `${STICKERS[reward[0]]?.[0]} siap dipakai`} · Ketuk lihat misi
              </BText>
            </View>
          </View>
        </Pressable>
      )}

      {!reward.length && bgReward && (
        <Pressable
          onPress={() => { setBgReward(null); openProfileWithBg(); }}
          style={{
            position: 'absolute',
            bottom: (Boolean(notice) || Boolean(undo)) ? (chatting ? 154 : 146) : (chatting ? 96 : 88),
            left: 16,
            right: 16,
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: C.card,
            opacity: 0.96,
            borderWidth: 1,
            borderColor: C.line,
            shadowColor: '#000',
            shadowOpacity: 0.08,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: C.lilac,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Glyph name="sparkles" size={18} color={C.violet} />
            </View>
            <View style={{ flex: 1 }}>
              <BText bold size={14} color={C.violet}>Efek latar profil terbuka</BText>
              <BText size={12.5} color={C.soft}>
                {BG_EFFECTS.find((b) => b.id === bgReward)?.name || 'Efek spesial'} · Ketuk untuk mencoba
              </BText>
            </View>
          </View>
        </Pressable>
      )}

      {/* Notice / Undo Banner */}
      {(Boolean(notice) || Boolean(undo)) && (
        <View
          style={{
            position: 'absolute',
            bottom: chatting ? 96 : 88,
            left: 16,
            right: 16,
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 10,
            backgroundColor: C.card,
            opacity: 0.96,
            borderWidth: 1,
            borderColor: C.line,
            shadowColor: '#000',
            shadowOpacity: 0.08,
            shadowRadius: 12,
            shadowOffset: { width: 0, height: 4 },
            elevation: 4,
          }}
        >
          {notice ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <BText size={13} color={C.ink} style={{ flex: 1 }}>{notice}</BText>
              <Pressable onPress={() => setNotice('')} hitSlop={8}>
                <Glyph name="close" size={15} color={C.soft} />
              </Pressable>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <Pressable onPress={() => save(undo)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <Glyph name="renew" size={15} color={C.ink} />
                <BText size={13} color={C.ink}>Catatan diubah · Ketuk untuk urungkan</BText>
              </Pressable>
              <Pressable onPress={() => setUndo(null)} hitSlop={8}>
                <Glyph name="close" size={15} color={C.soft} />
              </Pressable>
            </View>
          )}
        </View>
      )}

      {!chatting && (
        <BottomNav activeTab={tab} missionsOpen={overlayOpen} onSelectTab={openTab} />
      )}

      <InfoPageModal
        page={infoPage}
        onSelectPage={setInfoPage}
        onClose={() => setInfoPage(null)}
      />
      </SafeAreaView>
    </KeyboardProvider>
  );
}
