import React, {Suspense, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {HelpCircle, Info, Moon, PanelLeft, Plus, RotateCcw, Share2, Sun, WifiOff, X} from 'lucide-react';
import {unlocked} from './lib/achievements';
import {
  type ChatSettings,
  type ChatThread,
  createThreadId,
  DEFAULT_CHAT_SETTINGS,
  deleteThreadById,
  loadChatSettings,
  loadChatThreads,
  normalizeChatSettings,
  saveChatSettings,
  saveChatThreads,
  upsertThread,
} from './lib/chatStore';
import {clearHealth, healthContext, readHealth} from './lib/health';
import {EMPTY} from './lib/backup';
import {addStart, BULAN, exampleData, setEnd, summary, todayStr} from './lib/cycle';
import {loadCloud, type Cloud} from './lib/cloud';
import {applyConnectorChanges} from './lib/connector';
import {loadWithRetry} from './lib/lazyRetry';
import type {CycleGoal, User, UserProfile} from './lib/firebase';
import {
  clampWaterMl,
  computeHydrationProgress,
  getHydrationGoal,
  getHydrationReminderStatus,
  normalizeWaterSettings,
  WATER_GLASS_ML,
} from './lib/hydration';
import {isChunkLoadError, lazyRetry} from './lib/lazyRetry';
import {firstName, localTip, profile as buildProfileContext, question} from './lib/profil';
import {mergeOnLogin} from './lib/sync';
import {runTool} from './lib/tools';
import {buildViewUrl, resolveInitialView, viewAfterLandingEnter, type AppEntryView} from './lib/viewRoute';
import {getPin, readStorage, setPin, shareAppLink, writeStorage} from './lib/web';
import {normalizeCycleGoal} from './lib/wellness';
import {
  AppBar,
  BottomNav,
  MoreMenu,
  ProfileButton,
  Tab,
  TABS,
  TrophyButton,
  WeekStrip,
} from './components/Header';
import type {InfoPageId} from './components/InfoPages';
import {FadeIn} from './components/motion';
import {PageLoaderOverlay, SuspenseReadyGate} from './components/PageLoader';
import {
  CalendarSkeleton,
  CardSkeleton,
  ChatSkeleton,
  HistorySkeleton,
  PageSkeleton,
} from './components/skeleton';
import {TabIcon} from './components/doodles';
import {LiveSticker, STICKERS} from './components/stickers';
import {applyAppTheme, BText, Button, C, Glyph, IconButton, readCachedTheme, Sketch, Tabs} from './components/theme';

// Apply cached theme immediately on module boot to avoid light/dark flash.
if (typeof document !== 'undefined') {
  const initialTheme = readCachedTheme();
  applyAppTheme(initialTheme.palette, initialTheme.mode);
}

// Lazy-load screens so the initial bundle only ships the app shell.
const LazyHome = lazyRetry(() =>
  import('./components/Screens').then((m) => ({default: m.Home})),
);
const LazyCurhat = lazyRetry(() =>
  import('./components/Curhat').then((m) => ({default: m.Curhat})),
);
const LazyCommunity = lazyRetry(() =>
  import('./components/Community').then((m) => ({default: m.Community})),
);
const LazyCalendar = lazyRetry(() =>
  import('./components/Screens').then((m) => ({default: m.Calendar})),
);
const LazyHistory = lazyRetry(() =>
  import('./components/Screens').then((m) => ({default: m.History})),
);
const LazyHistoryCharts = lazyRetry(() =>
  import('./components/HistoryCharts').then((m) => ({default: m.HistoryCharts})),
);
const LazyMonthlyInsightsCard = lazyRetry(() =>
  import('./components/MonthlyInsightsCard').then((m) => ({default: m.MonthlyInsightsCard})),
);
const LazyMissions = lazyRetry(() =>
  import('./components/Missions').then((m) => ({default: m.Missions})),
);
const LazyProfileView = lazyRetry(() =>
  import('./components/ProfileView').then((m) => ({default: m.ProfileView})),
);
const LazyExtras = lazyRetry(() =>
  import('./components/More').then((m) => ({default: m.Extras})),
);
const LazySettings = lazyRetry(() =>
  import('./components/Settings').then((m) => ({default: m.Settings})),
);
const LazyLock = lazyRetry(() =>
  import('./components/More').then((m) => ({default: m.Lock})),
);
const LazySignIn = lazyRetry(() =>
  import('./components/Auth').then((m) => ({default: m.SignIn})),
);
const LazyQuickSetup = lazyRetry(() =>
  import('./components/Auth').then((m) => ({default: m.QuickSetup})),
);
const LazyOnboarding = lazyRetry(() =>
  import('./components/Onboarding').then((m) => ({default: m.Onboarding})),
);
const LazyLanding = lazyRetry(() =>
  import('./landing').then((m) => ({default: m.Landing})),
);
const LazyInfoPageModal = lazyRetry(() =>
  import('./components/InfoPages').then((m) => ({default: m.InfoPageModal})),
);

const LOCAL_PROFILE_KEY = 'bulanku_profile_v1';
const ONBOARDING_KEY = 'tide_onboarding_done_v1';

function readOnboardingDone(): boolean {
  try {
    return window.localStorage.getItem(ONBOARDING_KEY) === '1';
  } catch {
    return false;
  }
}

function writeOnboardingDone(done: boolean) {
  try {
    if (done) window.localStorage.setItem(ONBOARDING_KEY, '1');
    else window.localStorage.removeItem(ONBOARDING_KEY);
  } catch {
    // ignore storage errors
  }
}

const DEFAULT_PROFILE: UserProfile = {
  uid: 'local',
  displayName: '',
  bio: '',
  cycleGoal: 'pantau',
  themeMood: 'rose',
  provider: 'other',
};

function readLocalProfile(): UserProfile {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    return {...DEFAULT_PROFILE, ...(parsed && typeof parsed === 'object' ? parsed : {})};
  } catch {
    return DEFAULT_PROFILE;
  }
}

function writeLocalProfile(p: UserProfile) {
  try {
    window.localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode; inline?: boolean; resetKey?: string},
  {error: unknown | null}
> {
  constructor(props: {children: React.ReactNode; inline?: boolean; resetKey?: string}) {
    super(props);
    this.state = {error: null};
  }
  static getDerivedStateFromError(error: unknown) {
    return {error: error ?? new Error('Unknown error')};
  }
  componentDidUpdate(prevProps: {resetKey?: string}) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({error: null});
    }
  }
  componentDidCatch(error: Error) {
    console.error('App error boundary caught:', error);
  }
  render() {
    if (this.state.error) {
      const chunkErr = isChunkLoadError(this.state.error);
      const card = (
        <Sketch pad={24} style={{maxWidth: 420, width: '100%', textAlign: 'center', margin: '0 auto'}}>
          <BText title variant="title3" weight={700} style={{display: 'block'}}>
            {chunkErr ? 'Halaman gagal dimuat' : 'Ups, ada kendala kecil'}
          </BText>
          <BText variant="footnote" color={C.soft} style={{display: 'block', margin: '8px 0 16px'}}>
            {chunkErr
              ? 'Koneksi sempat terputus atau halaman baru saja diperbarui. Coba lagi atau muat ulang.'
              : 'Silakan coba lagi atau muat ulang halaman untuk melanjutkan catatanmu.'}
          </BText>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              label="Coba lagi"
              fill={C.line}
              color={C.berry}
              onPress={() => this.setState({error: null})}
            />
            <Button
              label="Muat ulang"
              fill={C.berry}
              color={C.onBerry}
              stroke={C.berryHover}
              onPress={() => window.location.reload()}
            />
          </div>
        </Sketch>
      );

      if (this.props.inline) {
        return <div className="py-8">{card}</div>;
      }

      return (
        <div
          className="bk-paper-dots flex min-h-screen items-center justify-center p-6"
          style={{backgroundColor: C.paper}}
        >
          {card}
        </div>
      );
    }
    return this.props.children;
  }
}

function TideApp() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<Tab>('Beranda');
  const lastTab = useRef(0);
  const dir = useRef(0);
  const index = TABS.indexOf(tab);
  if (index !== lastTab.current) {
    dir.current = Math.sign(index - lastTab.current);
    lastTab.current = index;
  }

  const [today, setToday] = useState(todayStr);
  const [notice, setNotice] = useState('');
  const [undo, setUndo] = useState<any>(null);
  const [pin, setPinState] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean>(readOnboardingDone);
  const [explicitView, setExplicitView] = useState<AppEntryView | null>(() => {
    if (typeof window === 'undefined') return null;
    const qs = new URLSearchParams(window.location.search);
    const hashClean = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase();
    if (qs.get('autostart') === '1') return 'app';
    const v = (qs.get('view') || '').toLowerCase();
    if (v === 'landing' || hashClean === 'landing') return 'landing';
    if (v === 'onboarding' || hashClean === 'onboarding') return 'onboarding';
    if (v === 'app' || hashClean === 'app') return 'app';
    return null;
  });
  const [infoPage, setInfoPage] = useState<InfoPageId | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : false,
  );
  const [showSignInOverride, setShowSignInOverride] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const navigateEntryView = useCallback((next: AppEntryView) => {
    setExplicitView(next);
    if (typeof window !== 'undefined') {
      const targetUrl = buildViewUrl(window.location.pathname, window.location.search, next);
      if (targetUrl !== `${window.location.pathname}${window.location.search}`) {
        window.history.pushState({view: next}, '', targetUrl);
      }
      window.scrollTo({top: 0, behavior: 'auto'});
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const qs = new URLSearchParams(window.location.search);
      const hashClean = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase();
      if (qs.get('autostart') === '1') {
        setExplicitView('app');
        return;
      }
      const v = (qs.get('view') || '').toLowerCase();
      if (v === 'landing' || hashClean === 'landing') setExplicitView('landing');
      else if (v === 'onboarding' || hashClean === 'onboarding') setExplicitView('onboarding');
      else if (v === 'app' || hashClean === 'app') setExplicitView('app');
      else setExplicitView(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [chatSettings, setChatSettings] = useState<ChatSettings>(() =>
    typeof window !== 'undefined' ? loadChatSettings() : {...DEFAULT_CHAT_SETTINGS},
  );
  const [chatThreads, setChatThreads] = useState<ChatThread[]>(() =>
    typeof window !== 'undefined' ? loadChatThreads() : [],
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(() => createThreadId());
  const [chatSidebarOpen, setChatSidebarOpen] = useState(false);
  const [chatSidebarTab, setChatSidebarTab] = useState<'history' | 'settings'>('history');
  const [chat, setChat] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [chatError, setChatError] = useState('');
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | null>(null);
  const [historyTab, setHistoryTab] = useState<'siklus' | 'tren' | 'analisis'>('siklus');
  const [reward, setReward] = useState<string[]>([]);
  const earned = useRef<string[] | null>(null);
  const [hour, setHour] = useState(() => new Date().getHours());
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  // Firebase Auth & synced profile state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(readLocalProfile);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const syncTimer = useRef<number | null>(null);
  const localWriteTimer = useRef<number | null>(null);
  const pendingLocalDataRef = useRef<any>(null);
  const lastSyncedSigRef = useRef<string | null>(null);
  const skipNextCloudWrite = useRef(true);
  // Terisi setelah data cloud selesai digabung; perubahan dari AI baru boleh diterapkan.
  const [cloudReadyUid, setCloudReadyUid] = useState('');
  const cloudRef = useRef<Cloud | null>(null);

  const dataRef = useRef<any>(data);
  dataRef.current = data;
  const profileRef = useRef<UserProfile>(profile);
  profileRef.current = profile;
  const todayRef = useRef(today);
  todayRef.current = today;
  const chatRef = useRef<any[]>(chat);
  chatRef.current = chat;
  const chatSettingsRef = useRef<ChatSettings>(chatSettings);
  chatSettingsRef.current = chatSettings;
  const activeThreadIdRef = useRef<string>(activeThreadId);
  activeThreadIdRef.current = activeThreadId;
  const busyRef = useRef(busy);
  busyRef.current = busy;
  const chatTimerRef = useRef<number | null>(null);
  const bootLoadedRef = useRef<any>(null);

  const [suspendedGate, setSuspendedGate] = useState<string | null>(null);
  const [committedGate, setCommittedGate] = useState<string | null>(null);
  const [landingAssetsReady, setLandingAssetsReady] = useState(false);

  const handleSuspendChange = useCallback((gate: string, suspended: boolean) => {
    setSuspendedGate((prev) => {
      if (suspended) return gate;
      return prev === gate ? null : prev;
    });
  }, []);

  const handleGateCommit = useCallback((gate: string) => {
    setSuspendedGate((prev) => (prev === gate ? null : prev));
    setCommittedGate(gate);
  }, []);

  const entryActiveName = data ? firstName(data) || profile.displayName : '';
  const hasExistingData =
    !!entryActiveName ||
    !!user ||
    !!data?.settings?.setupDone ||
    (data?.periods?.length || 0) > 0;
  const entryView: AppEntryView =
    explicitView === 'landing'
      ? 'landing'
      : explicitView === 'onboarding'
        ? 'onboarding'
        : resolveInitialView({
            search: typeof window !== 'undefined' ? window.location.search : '',
            hash: typeof window !== 'undefined' ? window.location.hash : '',
            onboardingDone,
            hasExistingData,
            isDesktop,
          });
  const shouldConnectCloud = Boolean(data && entryView !== 'landing');

  useEffect(() => {
    if (entryView !== 'landing') {
      setLandingAssetsReady(false);
    }
  }, [entryView]);

  const flushLocalStorage = useCallback(() => {
    if (localWriteTimer.current) {
      window.clearTimeout(localWriteTimer.current);
      localWriteTimer.current = null;
    }
    const pending = pendingLocalDataRef.current;
    if (pending !== null) {
      pendingLocalDataRef.current = null;
      if (!writeStorage(JSON.stringify(pending))) {
        setNotice('Data tidak bisa disimpan di perangkat ini.');
      }
    }
  }, []);

  const scheduleLocalStorage = useCallback(
    (d: any) => {
      pendingLocalDataRef.current = d;
      if (localWriteTimer.current) window.clearTimeout(localWriteTimer.current);
      localWriteTimer.current = window.setTimeout(flushLocalStorage, 280);
    },
    [flushLocalStorage],
  );

  // Pause decorative loops when the tab is hidden & flush pending local writes safely.
  useEffect(() => {
    const onVisibility = () => {
      document.body.classList.toggle('bk-paused', document.hidden);
      if (document.hidden) flushLocalStorage();
    };
    const onPageHide = () => flushLocalStorage();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      flushLocalStorage();
      document.body.classList.remove('bk-paused');
    };
  }, [flushLocalStorage]);

  // Boot local data & PIN — start new users empty with QuickSetup instead of auto demo data.
  useEffect(() => {
    const fresh = () => ({...EMPTY, settings: {...EMPTY.settings}});
    let loaded;
    try {
      const raw = readStorage();
      if (!raw) loaded = fresh();
      else {
        const d = JSON.parse(raw);
        loaded = {...EMPTY, ...d, settings: {...EMPTY.settings, ...d.settings}};
      }
    } catch {
      loaded = fresh();
    }
    bootLoadedRef.current = loaded;
    getPin()
      .catch(() => null)
      .then((p) => {
        setPinState(p);
        setLocked(!!p);
        setData((prev: any) => prev ?? loaded);
      });
  }, []);

  // Apply app-wide dark mode & pastel theme palette whenever settings change.
  useEffect(() => {
    if (!data?.settings) return;
    applyAppTheme(data.settings.themePalette || 'lilac', data.settings.colorMode || 'light');
  }, [data?.settings?.themePalette, data?.settings?.colorMode]);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    if (!shouldConnectCloud) return;
    let unsub = () => {};
    let cancelled = false;
    const listen = (cloud: Cloud) => cloud.onAuthStateChanged(cloud.auth, async (nextUser) => {
      const {
        buildCycleSignature,
        checkFirestoreConnection,
        ensureUserProfile,
        loadCloudCycleState,
        saveCloudCycleState,
      } = cloud;
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        lastSyncedSigRef.current = null;
        return;
      }
      try {
        void checkFirestoreConnection();
        const currentLocal = dataRef.current || bootLoadedRef.current;
        const fallback = firstName(currentLocal) || readLocalProfile().displayName || 'Sahabat';
        const cloudProfile = await ensureUserProfile(nextUser, fallback);
        setProfile(cloudProfile);
        writeLocalProfile(cloudProfile);

        const cloudState = await loadCloudCycleState(nextUser.uid);
        if (cloudState) {
          skipNextCloudWrite.current = true;
          const mergedRaw = currentLocal
            ? mergeOnLogin(currentLocal, cloudState, nextUser.uid)
            : {...EMPTY, ...cloudState, owner: nextUser.uid};
          const resolvedGoal =
            mergedRaw.settings?.cycleGoal && mergedRaw.settings.cycleGoal !== 'pantau'
              ? mergedRaw.settings.cycleGoal
              : cloudProfile.cycleGoal || mergedRaw.settings?.cycleGoal || 'pantau';
          const merged = {
            ...EMPTY,
            ...mergedRaw,
            settings: {
              ...EMPTY.settings,
              ...mergedRaw.settings,
              name: cloudProfile.displayName || mergedRaw.settings?.name || fallback,
              cycleGoal: resolvedGoal,
            },
          };
          if (resolvedGoal !== cloudProfile.cycleGoal) {
            const syncedProfile = {...cloudProfile, cycleGoal: resolvedGoal};
            setProfile(syncedProfile);
            writeLocalProfile(syncedProfile);
          }
          lastSyncedSigRef.current = buildCycleSignature(cloudState);
          dataRef.current = merged;
          setData(merged);
          writeStorage(JSON.stringify(merged));
          if (buildCycleSignature(merged) !== lastSyncedSigRef.current && !merged.example) {
            skipNextCloudWrite.current = false;
            lastSyncedSigRef.current = buildCycleSignature(merged);
            void saveCloudCycleState(nextUser.uid, merged);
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
          writeStorage(JSON.stringify(seeded));
          if (!seeded.example) {
            lastSyncedSigRef.current = buildCycleSignature(seeded);
            void saveCloudCycleState(nextUser.uid, seeded);
          }
        }
        setSyncState('saved');
        setCloudReadyUid(nextUser.uid);
      } catch (err) {
        console.error('Failed to sync signed-in user:', err);
        setSyncState('error');
      }
    });
    const connect = () => {
      loadCloud()
        .then((cloud) => {
          if (cancelled || cloudRef.current) return;
          cloudRef.current = cloud;
          unsub = listen(cloud);
        })
        .catch((err) => console.error('Failed to load cloud features:', err));
    };
    connect();
    window.addEventListener('online', connect);
    return () => {
      cancelled = true;
      window.removeEventListener('online', connect);
      cloudRef.current = null;
      unsub();
    };
  }, [shouldConnectCloud]);

  // Debounced cloud save when authenticated user edits cycle data
  useEffect(() => {
    const cloud = cloudRef.current;
    if (!cloud || !authReady || !user || !data || data.example) return;
    if (skipNextCloudWrite.current) {
      skipNextCloudWrite.current = false;
      return;
    }
    const nextSig = cloud.buildCycleSignature(data);
    if (nextSig === lastSyncedSigRef.current) return;

    if (syncTimer.current) window.clearTimeout(syncTimer.current);
    setSyncState('saving');
    syncTimer.current = window.setTimeout(() => {
      cloud
        .saveCloudCycleState(user.uid, data)
        .then(() => {
          lastSyncedSigRef.current = nextSig;
          setSyncState('saved');
        })
        .catch(() => setSyncState('error'));
    }, 1000);
    return () => {
      if (syncTimer.current) window.clearTimeout(syncTimer.current);
    };
  }, [authReady, user, data]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHour(new Date().getHours());
      setToday(todayStr());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Periodic gentle water reminder notification when user enables browser notifications.
  useEffect(() => {
    if (!data?.settings?.waterRemind) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const NOTIF_COOLDOWN_KEY = 'tide_water_notif_at_v1';
    const checkAndNotify = () => {
      const current = dataRef.current;
      if (!current) return;
      const ws = normalizeWaterSettings(current.settings);
      if (!ws.waterRemind) return;
      const activeToday = todayRef.current;
      const info = summary(current.periods, activeToday, current.settings);
      const goal = getHydrationGoal(info.phase);
      const prog = computeHydrationProgress(current.logs?.[activeToday]?.waterMl, goal.targetMl);
      const now = new Date();
      const nowMs = now.getTime();
      const lastDrinkAt = Number(window.localStorage.getItem('tide_water_last_drink_at_v1') || 0);
      const snoozeUntil = Number(window.localStorage.getItem('tide_water_snooze_until_v1') || 0);
      const lastNotifAt = Number(window.localStorage.getItem(NOTIF_COOLDOWN_KEY) || 0);
      const minGap = ws.waterIntervalHours * 60 * 60 * 1000;

      const status = getHydrationReminderStatus({
        settings: ws,
        completed: prog.completed,
        nowMs,
        nowMinutes: now.getHours() * 60 + now.getMinutes(),
        lastDrinkAt: Number.isFinite(lastDrinkAt) ? lastDrinkAt : 0,
        snoozeUntil: Number.isFinite(snoozeUntil) ? snoozeUntil : 0,
      });

      if (status.due && (!lastNotifAt || nowMs - lastNotifAt >= minGap)) {
        try {
          new Notification('Waktunya minum air · Tide', {
            body: `Target ${goal.phaseLabel}: tambah ${WATER_GLASS_ML} ml agar tubuh tetap segar.`,
            tag: 'tide-water-reminder',
          });
          window.localStorage.setItem(NOTIF_COOLDOWN_KEY, String(nowMs));
        } catch {
          // ignore notification dispatch errors
        }
      }
    };

    const timer = window.setInterval(checkAndNotify, 60_000);
    return () => window.clearInterval(timer);
  }, [data?.settings?.waterRemind, data?.settings?.waterIntervalHours]);

  const gotIds = useMemo(() => (data ? (unlocked(data) as string[]) : []), [data]);
  useEffect(() => {
    if (!data) return;
    const fresh = earned.current ? gotIds.filter((id) => !earned.current!.includes(id)) : [];
    earned.current = [...new Set([...(earned.current || []), ...gotIds])];
    if (fresh.length) setReward(fresh);
  }, [data, gotIds]);

  useEffect(() => {
    if (!reward.length) return;
    const timer = window.setTimeout(() => setReward([]), 4200);
    return () => window.clearTimeout(timer);
  }, [reward]);

  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 5500);
    return () => window.clearTimeout(timer);
  }, [undo]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    return () => {
      if (chatTimerRef.current) window.clearTimeout(chatTimerRef.current);
    };
  }, []);

  const keep = useCallback(
    (d: any) => {
      dataRef.current = d;
      setData(d);
      scheduleLocalStorage(d);
    },
    [scheduleLocalStorage],
  );

  const save = useCallback(
    (value: any) => {
      setNotice('');
      setUndo(null);
      keep({...value, updatedAt: Date.now()});
    },
    [keep],
  );

  // Terapkan catatan yang dibuat lewat Konektor AI (saat dibuka, kembali aktif, dan tiap menit).
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || cloudReadyUid !== uid) return;
    let busy = false;
    const pull = async () => {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const api = await loadWithRetry(() => import('./lib/connectorCloud'), {retries: 1, reload: () => false});
        const {changes} = await api.loadConnectorInbox(uid);
        const current = dataRef.current;
        if (!changes.length || !current) return;
        const base = current.example ? {...current, periods: [], logs: {}, example: false} : current;
        save(applyConnectorChanges(base, changes));
        await api.ackConnectorChanges(uid, changes.map((c) => c.id));
        setNotice(`${changes.length} catatan dari Konektor AI ditambahkan.`);
      } catch (err) {
        console.error('Gagal mengambil catatan dari Konektor AI:', err);
      } finally {
        busy = false;
      }
    };
    void pull();
    const timer = window.setInterval(() => void pull(), 60_000);
    document.addEventListener('visibilitychange', pull);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', pull);
    };
  }, [user, cloudReadyUid, save]);

  const apply = useCallback(
    (fn: any, date: string) => {
      const current = dataRef.current;
      if (!current) return;
      const base = current.example ? {...EMPTY, settings: current.settings} : current;
      const r = fn(base.periods, date, todayRef.current, base.settings);
      if (r.error) setNotice(r.error);
      else {
        save({...base, periods: r.periods});
        setUndo(current);
      }
    },
    [save],
  );

  const markMilestone = useCallback(
    (flag: 'didPost' | 'didShareApp' | 'didShareCard' | 'didAi') => {
      const current = dataRef.current;
      if (!current) return;
      if (current.settings?.[flag]) return;
      keep({
        ...current,
        updatedAt: Date.now(),
        settings: {...current.settings, [flag]: true},
      });
    },
    [keep],
  );

  const handleShareApp = useCallback(async () => {
    const res = await shareAppLink();
    if (res.ok) {
      markMilestone('didShareApp');
    }
    if (res.message) {
      setNotice(res.message);
    }
  }, [markMilestone]);

  const handleSaveProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const prev = profileRef.current;
      const next: UserProfile = {
        ...prev,
        ...patch,
        uid: user?.uid || prev.uid || 'local',
      };
      profileRef.current = next;
      setProfile(next);
      writeLocalProfile(next);

      if ((patch.displayName || patch.cycleGoal) && dataRef.current) {
        save({
          ...dataRef.current,
          settings: {
            ...dataRef.current.settings,
            ...(patch.displayName ? {name: patch.displayName} : {}),
            ...(patch.cycleGoal ? {cycleGoal: patch.cycleGoal} : {}),
          },
        });
      }

      if (user) {
        setSyncState('saving');
        try {
          await (await loadCloud()).saveUserProfile(user.uid, patch);
          setSyncState('saved');
        } catch (err) {
          setSyncState('error');
          throw err;
        }
      }
    },
    [user, save],
  );

  const handleGoogleSignIn = useCallback(async () => {
    await (await loadCloud()).signInWithGoogle();
  }, []);

  const handleAppleSignIn = useCallback(async () => {
    await (await loadCloud()).signInWithApple();
  }, []);

  const handleSignOut = useCallback(async () => {
    await (await loadCloud()).signOutAccount();
    setUser(null);
    setSyncState('idle');
    setProfile((prev) => {
      const localOnly: UserProfile = {
        ...prev,
        uid: 'local',
        provider: 'other',
        email: undefined,
        photoURL: prev.photoURL?.startsWith('data:') ? prev.photoURL : undefined,
      };
      writeLocalProfile(localOnly);
      return localOnly;
    });
  }, []);

  const sendChat = useCallback(
    async (content: string, image?: string) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setChatError('');
      let history = [...chatRef.current, {role: 'user', content, ...(image ? {image} : {})}];
      chatRef.current = history;
      setChat(history);

      const activeToday = todayRef.current;
      const askGroq = async (msgs: any[]) => {
        let recent = msgs.slice(-14);
        const firstUserIdx = recent.findIndex((m) => m.role === 'user');
        if (firstUserIdx > 0) recent = recent.slice(firstUserIdx);
        const currentData = dataRef.current;
        const prof = profileRef.current;
        const cSettings = chatSettingsRef.current;
        const activeUserName = currentData
          ? firstName(currentData) || prof.displayName
          : prof.displayName;
        const contextStr = cSettings.includeCycleContext
          ? [
              healthContext(readHealth()),
              currentData
                ? buildProfileContext(currentData, activeToday, {
                    bio: prof.bio,
                    cycleGoal: prof.cycleGoal,
                  })
                : '',
            ]
              .filter(Boolean)
              .join(' ')
          : '';
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            ...(image && !recent.some((m) => m.role === 'tool') ? {image} : {}),
            messages: recent.map(({image: _image, ...rest}: any) => rest),
            today: activeToday,
            name: activeUserName,
            context: contextStr,
            preferences: {
              assistantName: cSettings.assistantName,
              tone: cSettings.tone,
              length: cSettings.length,
              customInstruction: cSettings.customInstruction,
            },
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            body?.error || `Gagal menghubungi ${cSettings.assistantName || 'Binar'}. Coba lagi sebentar.`,
          );
        }
        return {
          content: typeof body.content === 'string' ? body.content : '',
          tool_calls: Array.isArray(body.tool_calls) ? body.tool_calls : [],
          sources: Array.isArray(body.sources) ? body.sources : [],
          image_note: typeof body.image_note === 'string' ? body.image_note : '',
          server_tool_results:
            body.server_tool_results && typeof body.server_tool_results === 'object'
              ? (body.server_tool_results as Record<string, string>)
              : {},
        };
      };

      const mergeSources = (acc: Map<string, any>, list: any[]) => {
        for (const s of list) {
          if (s && typeof s.url === 'string' && !acc.has(s.url)) {
            acc.set(s.url, s);
          }
        }
      };

      try {
        const sourceMap = new Map<string, any>();
        let reply = await askGroq(history);
        if (image && reply.image_note) {
          // Simpan keterangan foto agar pertanyaan lanjutan tetap nyambung.
          history = history.map((m, i) =>
            i === history.length - 1 ? {...m, imageNote: reply.image_note} : m,
          );
        }
        mergeSources(sourceMap, reply.sources);
        const calls = reply.tool_calls.slice(0, 6);

        if (calls.length) {
          history = [
            ...history,
            {role: 'assistant', content: reply.content, tool_calls: calls},
          ];
          const before = dataRef.current;
          let pendingAction: any = null;
          let mergedProfilePatch: Partial<UserProfile> | null = null;
          let pendingNavTab: Tab | null = null;

          if (before) {
            let draft = before;
            const order = [...calls].sort((x: any, y: any) =>
              x?.function?.name === 'mulai_haid'
                ? -1
                : y?.function?.name === 'mulai_haid'
                  ? 1
                  : 0,
            );
            let changed = false;
            order.forEach((call: any) => {
              const serverResult = reply.server_tool_results[call.id];
              if (typeof serverResult === 'string') {
                history = [
                  ...history,
                  {role: 'tool', tool_call_id: call.id, content: serverResult, hidden: true},
                ];
                return;
              }
              const fnName = call?.function?.name;
              const isLogTool =
                fnName === 'mulai_haid' || fnName === 'selesai_haid' || fnName === 'catat_harian';
              const baseForTool =
                draft.example && isLogTool ? {...EMPTY, settings: draft.settings} : draft;
              const r: any = runTool(baseForTool, call, activeToday);
              if (r.ok && !r.pendingAction) {
                draft = r.data;
              }
              if (r.pendingAction) {
                pendingAction = r.pendingAction;
                history = [
                  ...history,
                  {role: 'tool', tool_call_id: call.id, content: r.text, hidden: true},
                ];
                return;
              }
              changed = changed || r.ok;
              if (r.profilePatch) {
                mergedProfilePatch = {...(mergedProfilePatch || {}), ...r.profilePatch};
              }
              if (r.navTab) {
                pendingNavTab = r.navTab as Tab;
              }
              history = [...history, {role: 'tool', tool_call_id: call.id, content: r.text}];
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
          reply = await askGroq(history);
          mergeSources(sourceMap, reply.sources);
          const allSources = Array.from(sourceMap.values()).slice(0, 4);
          history = [
            ...history,
            {
              role: 'assistant',
              content: reply.content,
              ...(allSources.length ? {sources: allSources} : {}),
              ...(pendingAction ? {pendingAction} : {}),
            },
          ];
          if (pendingNavTab && pendingNavTab !== 'Curhat') {
            const targetTab = pendingNavTab;
            window.setTimeout(() => {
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
              content: reply.content,
              ...(allSources.length ? {sources: allSources} : {}),
            },
          ];
        }
        chatRef.current = history;
        setChat(history);
        setChatThreads((prev) => {
          const next = upsertThread(prev, activeThreadIdRef.current, history);
          saveChatThreads(next);
          return next;
        });
        markMilestone('didAi');
      } catch (err: any) {
        chatRef.current = history;
        setChat(history);
        setChatThreads((prev) => {
          const next = upsertThread(prev, activeThreadIdRef.current, history);
          saveChatThreads(next);
          return next;
        });
        setChatError(err?.message || 'Gagal mengirim. Coba lagi.');
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [save, markMilestone, handleSaveProfile],
  );

  const confirmChatAction = useCallback(
    (actionId: string) => {
      const target = chatRef.current.find(
        (m) => m.pendingAction?.id === actionId && m.pendingAction?.status === 'pending',
      );
      if (!target?.pendingAction) return;
      const action = target.pendingAction;
      const current = dataRef.current;

      if (action.type === 'hapus_haid' && current) {
        const tanggal = String(action.payload?.tanggal || '');
        const nextPeriods = (current.periods || []).filter((p: any) => p.start !== tanggal);
        save({...current, periods: nextPeriods});
        setUndo(current);
        setNotice('Catatan haid dihapus.');
      } else if (action.type === 'reset_data') {
        save(EMPTY);
        clearHealth();
        void setPin(null)
          .then(() => {
            setPinState(null);
            setLocked(false);
          })
          .catch(() => {});
        setNotice('Semua data berhasil dihapus.');
      }

      const nextChat = chatRef.current.map((m) =>
        m.pendingAction?.id === actionId
          ? {...m, pendingAction: {...m.pendingAction, status: 'confirmed'}}
          : m,
      );
      chatRef.current = nextChat;
      setChat(nextChat);
      setChatThreads((prev) => {
        const next = upsertThread(prev, activeThreadIdRef.current, nextChat);
        saveChatThreads(next);
        return next;
      });
    },
    [save],
  );

  const cancelChatAction = useCallback((actionId: string) => {
    const nextChat = chatRef.current.map((m) =>
      m.pendingAction?.id === actionId && m.pendingAction?.status === 'pending'
        ? {...m, pendingAction: {...m.pendingAction, status: 'cancelled'}}
        : m,
    );
    chatRef.current = nextChat;
    setChat(nextChat);
    setChatThreads((prev) => {
      const next = upsertThread(prev, activeThreadIdRef.current, nextChat);
      saveChatThreads(next);
      return next;
    });
  }, []);

  const onPinChange = useCallback(
    (p: string | null) =>
      setPin(p)
        .then(() => {
          setPinState(p);
          setLocked(false);
        })
        .catch(() => setNotice('PIN tidak bisa disimpan.')),
    [],
  );

  const openTab = useCallback((t: Tab) => {
    setTab(t);
    setMissionsOpen(false);
    setProfileOpen(false);
    setNotice('');
    setUndo(null);
  }, []);

  const openMissions = useCallback(() => {
    setMissionsOpen(true);
    setProfileOpen(false);
    setNotice('');
    setUndo(null);
  }, []);

  const openProfile = useCallback(() => {
    setProfileOpen(true);
    setMissionsOpen(false);
    setNotice('');
    setUndo(null);
  }, []);

  const activeName = data ? firstName(data) || profile.displayName : '';
  const greeting = useMemo(() => question(activeName, hour), [activeName, hour]);
  const tipText = useMemo(() => (data ? localTip(data, today) : ''), [data, today]);
  const cycleInfo = useMemo(
    () => (data ? summary(data.periods, today, data.settings) : {phase: 'empty', cycleDay: 0}),
    [data, today],
  );

  const handleStart = useCallback((d: string) => apply(addStart, d), [apply]);
  const handleEnd = useCallback((d: string) => apply(setEnd, d), [apply]);
  const handleRemove = useCallback(
    (d: string) => {
      const current = dataRef.current;
      if (!current) return;
      save({...current, periods: current.periods.filter((p: any) => p.start !== d)});
      setUndo(current);
    },
    [save],
  );
  const handlePickDate = useCallback(
    (d?: string) => {
      setCalendarFocusDate(d || null);
      openTab('Kalender');
    },
    [openTab],
  );
  const handleGoBeranda = useCallback(() => openTab('Beranda'), [openTab]);
  const handleLog = useCallback(
    (d: string, log: any) => {
      const current = dataRef.current;
      if (!current) return;
      const base = current.example ? {...EMPTY, settings: current.settings} : current;
      save({...base, logs: {...base.logs, [d]: log}});
    },
    [save],
  );
  const handleSetWater = useCallback(
    (d: string, ml: number) => {
      const current = dataRef.current;
      if (!current) return;
      const base = current.example ? {...EMPTY, settings: current.settings} : current;
      const existing = base.logs?.[d] || {};
      const waterMl = clampWaterMl(ml);
      const nextEntry = {...existing};
      if (waterMl > 0) nextEntry.waterMl = waterMl;
      else delete nextEntry.waterMl;
      save({...base, logs: {...base.logs, [d]: nextEntry}});
    },
    [save],
  );
  const handleReset = useCallback(() => {
    save(EMPTY);
    clearHealth();
    chatRef.current = [];
    setChat([]);
    onPinChange(null);
  }, [save, onPinChange]);
  const handleSettings = useCallback(
    (patch: any) => {
      const current = dataRef.current;
      if (!current) return;
      save({...current, settings: {...current.settings, ...patch}});
      if (patch?.cycleGoal) {
        void handleSaveProfile({cycleGoal: patch.cycleGoal}).catch(() => {});
      }
    },
    [save, handleSaveProfile],
  );
  const handleRestore = useCallback((d: any) => save(d), [save]);
  const handleCloseOverlay = useCallback(() => {
    setProfileOpen(false);
    setMissionsOpen(false);
  }, []);
  const handleResetChat = useCallback(() => {
    const nextId = createThreadId();
    activeThreadIdRef.current = nextId;
    setActiveThreadId(nextId);
    chatRef.current = [];
    setChat([]);
    setChatError('');
  }, []);
  const handleSelectThread = useCallback(
    (id: string) => {
      const target = chatThreads.find((t) => t.id === id);
      if (!target) return;
      activeThreadIdRef.current = target.id;
      setActiveThreadId(target.id);
      chatRef.current = target.messages;
      setChat(target.messages);
      setChatError('');
    },
    [chatThreads],
  );
  const handleDeleteThread = useCallback((id: string) => {
    setChatThreads((prev) => {
      const next = deleteThreadById(prev, id);
      saveChatThreads(next);
      return next;
    });
    if (activeThreadIdRef.current === id) {
      const nextId = createThreadId();
      activeThreadIdRef.current = nextId;
      setActiveThreadId(nextId);
      chatRef.current = [];
      setChat([]);
      setChatError('');
    }
  }, []);
  const handleClearAllThreads = useCallback(() => {
    setChatThreads([]);
    saveChatThreads([]);
    const nextId = createThreadId();
    activeThreadIdRef.current = nextId;
    setActiveThreadId(nextId);
    chatRef.current = [];
    setChat([]);
    setChatError('');
  }, []);
  const handleUpdateChatSettings = useCallback((patch: Partial<ChatSettings>) => {
    setChatSettings((prev) => {
      const merged = {...prev, ...patch};
      const next =
        patch.assistantName !== undefined
          ? {...merged, assistantName: patch.assistantName.slice(0, 24)}
          : normalizeChatSettings(merged);
      chatSettingsRef.current = next;
      saveChatSettings(next);
      return next;
    });
  }, []);
  const handleQuickSetup = useCallback(
    (opts: {
      name?: string;
      cycleGoal?: CycleGoal;
      lastStart?: string;
      cycle: number;
      period: number;
      colorMode: 'light' | 'dark';
    }) => {
      const current = dataRef.current;
      if (!current) return;
      const trimmedName = (opts.name || '').trim();
      const nextSettings = {
        ...current.settings,
        ...(trimmedName ? {name: trimmedName} : {}),
        ...(opts.cycleGoal ? {cycleGoal: opts.cycleGoal} : {}),
        cycle: opts.cycle,
        period: opts.period,
        colorMode: opts.colorMode,
        setupDone: true,
      };
      if (trimmedName || opts.cycleGoal) {
        const patch: Partial<UserProfile> = {
          ...(trimmedName ? {displayName: trimmedName} : {}),
          ...(opts.cycleGoal ? {cycleGoal: opts.cycleGoal} : {}),
        };
        const nextProf = {...profileRef.current, ...patch};
        profileRef.current = nextProf;
        setProfile(nextProf);
        writeLocalProfile(nextProf);
        if (user?.uid) {
          void handleSaveProfile(patch).catch(() => {});
        }
      }
      let nextPeriods = current.periods || [];
      if (opts.lastStart) {
        const added = addStart(nextPeriods, opts.lastStart, todayRef.current, nextSettings);
        if (!added.error) nextPeriods = added.periods;
      }
      writeOnboardingDone(true);
      setOnboardingDone(true);
      setShowSignInOverride(false);
      save({...current, example: false, periods: nextPeriods, settings: nextSettings});
    },
    [save, user?.uid, handleSaveProfile],
  );
  const handleLoadExample = useCallback(() => {
    const current = dataRef.current;
    if (!current) return;
    const sample = exampleData(todayRef.current);
    save({
      ...EMPTY,
      ...sample,
      settings: {
        ...EMPTY.settings,
        ...current.settings,
        setupDone: true,
      },
    });
  }, [save]);

  const needsQuickSetup = Boolean(
    data && !data.settings?.setupDone && !data.example && (data.periods?.length || 0) === 0,
  );
  const activeGateKey = !data
    ? 'boot'
    : locked
      ? 'lock'
      : entryView === 'landing'
        ? 'landing'
        : entryView === 'onboarding'
          ? 'onboarding'
          : isDesktop && needsQuickSetup && !showSignInOverride
            ? 'quicksetup'
            : (showSignInOverride && !user) || (!isDesktop && !activeName && !user)
              ? 'signin'
              : needsQuickSetup
                ? 'quicksetup'
                : 'main';

  const isPageLoading =
    activeGateKey === 'boot' ||
    suspendedGate === activeGateKey ||
    committedGate !== activeGateKey ||
    (activeGateKey === 'landing' && !landingAssetsReady);

  const replayOnboarding = () => {
    setShowSignInOverride(false);
    writeOnboardingDone(false);
    setOnboardingDone(false);
    navigateEntryView('onboarding');
  };

  if (activeGateKey === 'boot') {
    return (
      <PageLoaderOverlay
        loading
        tone={explicitView === 'landing' ? 'landing' : 'app'}
      />
    );
  }

  if (activeGateKey === 'lock') {
    return (
      <>
        <SuspenseReadyGate
          gateKey="lock"
          onSuspendChange={handleSuspendChange}
          onCommit={handleGateCommit}
        >
          <LazyLock
            pin={pin}
            onOpen={() => setLocked(false)}
            onForget={() => {
              keep(EMPTY);
              clearHealth();
              chatRef.current = [];
              setChat([]);
              onPinChange(null);
            }}
          />
        </SuspenseReadyGate>
        <PageLoaderOverlay loading={isPageLoading} tone="app" />
      </>
    );
  }

  if (activeGateKey === 'landing') {
    return (
      <>
        <SuspenseReadyGate
          gateKey="landing"
          onSuspendChange={handleSuspendChange}
          onCommit={handleGateCommit}
        >
          <LazyLanding
            onAssetsReady={() => setLandingAssetsReady(true)}
            onNavigateLegal={(page, locale) => {
              // Tandai entri riwayat ini sebagai landing, supaya tombol Back browser tidak membuka web app.
              window.history.replaceState({view: 'landing'}, '', `${window.location.pathname}?view=landing`);
              window.location.assign(`/${page}.html?lang=${locale}`);
            }}
            onOpenApp={() => {
              setShowSignInOverride(false);
              writeOnboardingDone(false);
              setOnboardingDone(false);
              navigateEntryView(viewAfterLandingEnter(isDesktop));
            }}
          />
        </SuspenseReadyGate>
        <PageLoaderOverlay loading={isPageLoading} tone="landing" />
      </>
    );
  }

  if (activeGateKey === 'onboarding') {
    return (
      <>
        <SuspenseReadyGate
          gateKey="onboarding"
          onSuspendChange={handleSuspendChange}
          onCommit={handleGateCommit}
        >
          <LazyOnboarding
            today={today}
            initialName={activeName}
            initialGoal={
              data.settings?.setupDone
                ? normalizeCycleGoal(data.settings?.cycleGoal || profile.cycleGoal)
                : undefined
            }
            initialCycle={data.settings?.cycle || 28}
            initialPeriod={data.settings?.period || 5}
            initialMode={data.settings?.colorMode || 'light'}
            onThemeChange={(patch) => handleSettings(patch)}
            onCompleteSetup={(opts) => {
              handleQuickSetup(opts);
              navigateEntryView('app');
            }}
            onSignIn={() => {
              writeOnboardingDone(true);
              setOnboardingDone(true);
              setShowSignInOverride(true);
              navigateEntryView('app');
            }}
            onDone={() => {
              writeOnboardingDone(true);
              setOnboardingDone(true);
              navigateEntryView('app');
            }}
          />
        </SuspenseReadyGate>
        <PageLoaderOverlay loading={isPageLoading} tone="app" />
      </>
    );
  }

  if (isDesktop && needsQuickSetup && !showSignInOverride) {
    return (
      <>
        <SuspenseReadyGate
          gateKey="quicksetup"
          onSuspendChange={handleSuspendChange}
          onCommit={handleGateCommit}
        >
          <LazyQuickSetup
            name={activeName}
            today={today}
            initialCycle={data.settings?.cycle || 28}
            initialPeriod={data.settings?.period || 5}
            initialMode={data.settings?.colorMode || 'light'}
            showNameInput={!activeName && !user}
            onSwitchToSignIn={!user ? () => setShowSignInOverride(true) : undefined}
            onThemeChange={(patch) => handleSettings(patch)}
            onComplete={handleQuickSetup}
            onSkip={() => {
              writeOnboardingDone(true);
              setOnboardingDone(true);
              setShowSignInOverride(false);
              handleSettings({setupDone: true});
            }}
          />
        </SuspenseReadyGate>
        <PageLoaderOverlay loading={isPageLoading} tone="app" />
      </>
    );
  }

  if ((showSignInOverride && !user) || (!isDesktop && !activeName && !user)) {
    return (
      <>
        <SuspenseReadyGate
          gateKey="signin"
          onSuspendChange={handleSuspendChange}
          onCommit={handleGateCommit}
        >
          <LazySignIn
            onStart={(n) => {
              writeOnboardingDone(true);
              setOnboardingDone(true);
              setShowSignInOverride(false);
              navigateEntryView('app');
              save({...data, settings: {...data.settings, name: n}});
              const next = {...profile, displayName: n};
              setProfile(next);
              writeLocalProfile(next);
            }}
            onGoogleSignIn={async () => {
              await handleGoogleSignIn();
              setShowSignInOverride(false);
            }}
            onAppleSignIn={async () => {
              await handleAppleSignIn();
              setShowSignInOverride(false);
            }}
            onReplayOnboarding={replayOnboarding}
            onOpenInfo={setInfoPage}
          />
        </SuspenseReadyGate>
        <Suspense fallback={null}>
          {infoPage && (
            <LazyInfoPageModal
              page={infoPage}
              onSelectPage={setInfoPage}
              onClose={() => setInfoPage(null)}
            />
          )}
        </Suspense>
        <PageLoaderOverlay loading={isPageLoading} tone="app" />
      </>
    );
  }

  if (needsQuickSetup) {
    return (
      <>
        <SuspenseReadyGate
          gateKey="quicksetup"
          onSuspendChange={handleSuspendChange}
          onCommit={handleGateCommit}
        >
          <LazyQuickSetup
            name={activeName}
            today={today}
            initialCycle={data.settings?.cycle || 28}
            initialPeriod={data.settings?.period || 5}
            initialMode={data.settings?.colorMode || 'light'}
            onThemeChange={(patch) => handleSettings(patch)}
            onComplete={handleQuickSetup}
            onSkip={() => handleSettings({setupDone: true})}
          />
        </SuspenseReadyGate>
        <PageLoaderOverlay loading={isPageLoading} tone="app" />
      </>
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
            <BText title variant="body" color={C.ink}>
              {(activeName || profile.displayName || 'T').slice(0, 1).toUpperCase()}
            </BText>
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
          icon: <Glyph name="trophy" size={20} color={C.ink} />,
          active: missionsOpen,
          onPress: openMissions,
        },
        {
          id: 'theme',
          label: data.settings?.colorMode === 'dark' ? 'Mode terang' : 'Mode gelap',
          hint: 'Ganti suasana warna',
          tint: C.muted,
          icon:
            data.settings?.colorMode === 'dark' ? (
              <Sun size={18} color={C.ink} />
            ) : (
              <Moon size={18} color={C.ink} />
            ),
          onPress: () =>
            handleSettings({
              colorMode: data.settings?.colorMode === 'dark' ? 'light' : 'dark',
            }),
        },
        {
          id: 'bagikan',
          label: 'Bagikan Tide',
          hint: 'Kirim tautan ke teman',
          tint: C.muted,
          icon: <Share2 size={18} color={C.ink} />,
          dividerAfter: true,
          onPress: () => void handleShareApp(),
        },
        {
          id: 'bantuan',
          label: 'Bantuan & Privasi',
          hint: 'FAQ, kebijakan & disclaimer',
          tint: C.muted,
          icon: <HelpCircle size={18} color={C.ink} />,
          onPress: () => setInfoPage('help'),
        },
        {
          id: 'tentang',
          label: 'Tentang Tide',
          hint: 'Versi 1.0.0 & info aplikasi',
          tint: C.muted,
          icon: <Info size={18} color={C.ink} />,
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
  const back = (onPress: () => void) => <IconButton name="back" label="Kembali" onPress={onPress} />;

  const profileButton = (
    <ProfileButton
      name={activeName || profile.displayName}
      photoURL={profile.photoURL || user?.photoURL || undefined}
      active={profileOpen}
      onPress={openProfile}
    />
  );

  const bar = profileOpen
    ? {
        title: 'Profilku',
        subtitle: 'Akun dan data diri',
        left: back(() => setProfileOpen(false)),
        right: rightActions,
      }
    : missionsOpen
      ? {
          title: 'Misi pencapaian',
          subtitle: 'Selesaikan misi, buka stiker',
          left: back(() => setMissionsOpen(false)),
          right: rightActions,
        }
      : {
          Beranda: {
            title: greeting,
            lines: 2,
            left: profileButton,
            right: rightActions,
          },
          Komunitas: {
            title: 'Komunitas',
            subtitle: 'Cerita, tips & saling dukung',
            right: rightActions,
          },
          Curhat: {
            title: chatSettings.assistantName.trim() || 'Binar',
            subtitle: busy ? 'menyiapkan balasan…' : 'Riwayat tersimpan lokal',
            left: (
              <button
                type="button"
                aria-label={chatSidebarOpen ? 'Tutup sidebar riwayat & pengaturan' : 'Buka sidebar riwayat & pengaturan'}
                aria-expanded={chatSidebarOpen}
                onClick={() => setChatSidebarOpen((v) => !v)}
                className="bk-press flex shrink-0 items-center justify-center rounded-xl border"
                style={{
                  width: 38,
                  height: 38,
                  backgroundColor: chatSidebarOpen ? C.muted : C.card,
                  borderColor: C.line,
                  color: C.ink,
                }}
              >
                <PanelLeft size={17} strokeWidth={2} />
              </button>
            ),
            right: (
              <>
                <button
                  type="button"
                  aria-label="Obrolan baru"
                  title="Obrolan baru"
                  onClick={handleResetChat}
                  className="bk-press flex shrink-0 items-center justify-center rounded-xl border md:hidden"
                  style={{
                    width: 38,
                    height: 38,
                    backgroundColor: C.card,
                    borderColor: C.line,
                    color: C.ink,
                  }}
                >
                  <Plus size={18} strokeWidth={2.2} />
                </button>
                {menu}
              </>
            ),
          },
          Kalender: {
            title: 'Kalender',
            subtitle: `Hari ini ${Number(today.slice(8))} ${BULAN[Number(today.slice(5, 7)) - 1]}`,
            right: rightActions,
          },
          Riwayat: {
            title: 'Riwayat',
            subtitle: data.periods.length ? `${data.periods.length} haid tercatat` : 'Belum ada catatan',
            right: rightActions,
          },
          Atur: {
            title: 'Pengaturan',
            subtitle: 'Siklus, pengingat, cadangan',
            left: back(() => openTab('Beranda')),
            right: rightActions,
          },
        }[tab];

  return (
    <div
      className={chatting ? 'flex h-[100dvh] flex-col overflow-hidden' : 'flex min-h-screen flex-col'}
      data-app=""
    >
      <AppBar
        {...bar}
        desktopProfile={profileButton}
        activeTab={tab}
        missionsOpen={overlayOpen}
        onSelectTab={(nextTab) => {
          if (nextTab === 'Kalender') setCalendarFocusDate(null);
          openTab(nextTab);
        }}
      />

      {tab === 'Beranda' && !overlayOpen && (
        <div
          className="border-b md:hidden"
          style={{
            backgroundColor: 'var(--c-card-glass)',
            borderColor: 'color-mix(in srgb, var(--c-line) 80%, transparent)',
          }}
        >
          <div className="mx-auto w-full max-w-[1040px] px-3 pt-1.5 pb-2 sm:px-4">
            <WeekStrip compact data={data} today={today} onPress={handlePickDate} />
          </div>
        </div>
      )}

      <main
        className={
          chatting
            ? 'flex min-h-0 flex-1 flex-col overflow-hidden'
            : 'flex flex-1 flex-col'
        }
        style={{position: 'relative', minHeight: 0}}
      >
        {chatting ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <AppErrorBoundary inline resetKey="Curhat">
              <SuspenseReadyGate
                gateKey="main"
                onSuspendChange={handleSuspendChange}
                onCommit={handleGateCommit}
                fallback={committedGate === 'main' ? <ChatSkeleton /> : null}
              >
                <LazyCurhat
                  name={activeName}
                  phase={cycleInfo.phase}
                  cycleDay={cycleInfo.cycleDay}
                  messages={chat}
                  busy={busy}
                  error={chatError}
                  settings={chatSettings}
                  threads={chatThreads}
                  activeThreadId={activeThreadId}
                  sidebarOpen={chatSidebarOpen}
                  sidebarTab={chatSidebarTab}
                  onToggleSidebar={() => setChatSidebarOpen((v) => !v)}
                  onSetSidebarOpen={setChatSidebarOpen}
                  onSetSidebarTab={setChatSidebarTab}
                  onUpdateSettings={handleUpdateChatSettings}
                  onSelectThread={handleSelectThread}
                  onNewChat={handleResetChat}
                  onDeleteThread={handleDeleteThread}
                  onClearAllThreads={handleClearAllThreads}
                  onSend={sendChat}
                  onResetChat={handleResetChat}
                  onConfirmAction={confirmChatAction}
                  onCancelAction={cancelChatAction}
                />
              </SuspenseReadyGate>
            </AppErrorBoundary>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1040px] flex-1 px-3 pt-3 pb-22 sm:px-4 md:px-5 md:pt-4 md:pb-8 lg:px-6 lg:pt-5 lg:pb-10">
            {isOffline && (
              <div
                className="mb-4 flex items-center justify-center gap-2 rounded-xl border px-4 py-2 text-center"
                style={{backgroundColor: C.sun, borderColor: 'color-mix(in srgb, var(--c-amber-ink) 28%, transparent)'}}
              >
                <WifiOff size={15} color={C.amberInk} className="shrink-0" />
                <BText variant="footnote" weight={600} color={C.amberInk}>
                  Kamu sedang offline. Catatan siklus tetap aman tersimpan di perangkat ini.
                </BText>
              </div>
            )}

            {data.example && !overlayOpen && (
              <div className="mb-4">
                <button
                  type="button"
                  onClick={() => save({...EMPTY, settings: {...data.settings, setupDone: true}})}
                  className="bk-press flex w-full items-center justify-center rounded-xl border px-4 py-2 text-center"
                  style={{backgroundColor: C.card, borderColor: C.line}}
                >
                  <BText variant="footnote" weight={500} color={C.soft}>
                    Ini data contoh.{' '}
                    <span className="font-semibold underline underline-offset-4" style={{color: C.berry}}>
                      Mulai dengan data kosong
                    </span>
                  </BText>
                </button>
              </div>
            )}

            <FadeIn
              key={profileOpen ? 'Profil' : missionsOpen ? 'Misi' : tab}
              x={overlayOpen ? 20 : dir.current * 20}
              y={0}
            >
              <AppErrorBoundary
                inline
                resetKey={profileOpen ? 'Profil' : missionsOpen ? 'Misi' : tab}
              >
                <SuspenseReadyGate
                  gateKey="main"
                  onSuspendChange={handleSuspendChange}
                  onCommit={handleGateCommit}
                  fallback={
                    committedGate === 'main' ? (
                      !profileOpen && !missionsOpen && tab === 'Komunitas' ? (
                        <CardSkeleton count={3} label="Memuat komunitas" />
                      ) : !profileOpen && !missionsOpen && tab === 'Kalender' ? (
                        <CalendarSkeleton />
                      ) : !profileOpen && !missionsOpen && tab === 'Riwayat' ? (
                        <HistorySkeleton />
                      ) : (
                        <PageSkeleton />
                      )
                    ) : null
                  }
                >
                {profileOpen ? (
                  <LazyProfileView
                    data={data}
                    user={user}
                    profile={{...profile, displayName: activeName || profile.displayName}}
                    syncState={syncState}
                    gotIds={gotIds}
                    onGoTab={openTab}
                    onShareApp={handleShareApp}
                    onOpenMissions={openMissions}
                    onSaveProfile={handleSaveProfile}
                    onGoogleSignIn={handleGoogleSignIn}
                    onAppleSignIn={handleAppleSignIn}
                    onSignOut={handleSignOut}
                    onBack={handleCloseOverlay}
                  />
                ) : missionsOpen ? (
                  <LazyMissions
                    data={data}
                    onBack={handleCloseOverlay}
                  />
                ) : (
                  <>
                    {tab === 'Beranda' && (
                      <LazyHome
                        data={data}
                        today={today}
                        greeting={greeting}
                        tipText={tipText}
                        gotIds={gotIds}
                        cycleGoal={profile.cycleGoal || data.settings?.cycleGoal}
                        onStart={handleStart}
                        onEnd={handleEnd}
                        onLog={handleLog}
                        onSetWater={handleSetWater}
                        onSettings={handleSettings}
                        onPickDate={handlePickDate}
                        onLoadExample={handleLoadExample}
                        onPickSticker={(sticker) => {
                          void handleSaveProfile({favoriteSticker: sticker || ''}).catch(() => {});
                        }}
                      />
                    )}
                    {tab === 'Komunitas' && (
                      <LazyCommunity
                        user={user}
                        profile={profile}
                        displayName={activeName || profile.displayName}
                        phase={cycleInfo.phase}
                        onGoogleSignIn={handleGoogleSignIn}
                        onAppleSignIn={handleAppleSignIn}
                        onPostCreated={() => markMilestone('didPost')}
                        onAiUsed={() => markMilestone('didAi')}
                      />
                    )}
                    {tab === 'Kalender' && (
                      <LazyCalendar
                        data={data}
                        today={today}
                        initialDate={calendarFocusDate}
                        gotIds={gotIds}
                        onStart={handleStart}
                        onEnd={handleEnd}
                        onRemove={handleRemove}
                        onLog={handleLog}
                      />
                    )}
                    {tab === 'Riwayat' && (
                      <div className="space-y-4 lg:space-y-6">
                        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between md:gap-4">
                          <div className="hidden md:block">
                            <BText title variant="title3" weight={700} className="lg:text-title1" style={{display: 'block'}}>
                              Riwayat siklus
                            </BText>
                            <BText variant="footnote" color={C.soft} className="lg:text-subheadline" style={{display: 'block', marginTop: 2}}>
                              {data.periods.length
                                ? `${data.periods.length} haid tercatat`
                                : 'Belum ada catatan'}
                            </BText>
                          </div>
                          <div className="w-full md:w-[310px] lg:w-[340px]">
                            <Tabs
                              label="Bagian riwayat"
                              value={historyTab}
                              onChange={setHistoryTab}
                              items={[
                                {id: 'siklus', label: 'Siklus'},
                                {id: 'tren', label: 'Tren'},
                                {id: 'analisis', label: 'Analisis'},
                              ]}
                            />
                          </div>
                        </div>
                        {historyTab === 'siklus' && (
                          <Suspense fallback={<HistorySkeleton />}>
                            <div className="space-y-6 lg:space-y-8">
                              <LazyHistory data={data} />
                              <LazyExtras data={data} today={today} />
                            </div>
                          </Suspense>
                        )}
                        {historyTab === 'tren' && (
                          <Suspense fallback={<HistorySkeleton />}>
                            <LazyHistoryCharts data={data} today={today} onGoLog={handleGoBeranda} />
                          </Suspense>
                        )}
                        {historyTab === 'analisis' && (
                          <Suspense fallback={<HistorySkeleton />}>
                            <LazyMonthlyInsightsCard
                              data={data}
                              today={today}
                              onGoLog={handleGoBeranda}
                              onAiUsed={() => markMilestone('didAi')}
                            />
                          </Suspense>
                        )}
                      </div>
                    )}
                    {tab === 'Atur' && (
                      <LazySettings
                        data={data}
                        hasPin={!!pin}
                        onSettings={handleSettings}
                        onPin={onPinChange}
                        onRestore={handleRestore}
                        onReset={handleReset}
                        onShareApp={() => void handleShareApp()}
                        onOpenInfo={setInfoPage}
                        uid={user?.uid || ''}
                      />
                    )}
                  </>
                )}
                </SuspenseReadyGate>
              </AppErrorBoundary>
            </FadeIn>
          </div>
        )}

        {reward.length > 0 && (
          <div
            className={`fixed right-4 left-4 z-40 mx-auto max-w-sm md:top-20 md:right-5 md:bottom-auto md:left-auto lg:right-6 ${
              notice || undo ? 'bottom-40' : 'bottom-24'
            }`}
          >
            <FadeIn key={reward.join()} y={-12} scale={0.96}>
              <button
                type="button"
                aria-live="polite"
                onClick={() => {
                  setReward([]);
                  openMissions();
                }}
                className="bk-press w-full text-left"
                style={{
                  borderRadius: 20,
                  padding: '12px 12px',
                  backgroundColor: C.card,
                  border: `1px solid ${C.line}`,
                  boxShadow: '0 10px 28px -12px var(--c-drop-shadow)',
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                  <LiveSticker id={reward[0]} size={36} speed={1.5} />
                  <div style={{flex: 1, minWidth: 0}}>
                    <BText variant="footnote" weight={700} color={C.leaf} style={{display: 'block'}}>
                      Stiker baru terbuka
                    </BText>
                    <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
                      {reward.length > 1
                        ? `${reward.length} stiker ditambahkan`
                        : `${STICKERS[reward[0]]?.[0]} · ketuk untuk lihat`}
                    </BText>
                  </div>
                </div>
              </button>
            </FadeIn>
          </div>
        )}

      </main>

      {(!!notice || !!undo) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 bottom-24 left-4 z-40 mx-auto max-w-md md:right-5 md:bottom-5 md:left-auto lg:right-6 lg:bottom-6"
        >
          {notice ? (
            <div
              style={{
                borderRadius: 20,
                padding: '8px 12px',
                backgroundColor: 'var(--c-card-glass)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: `1px solid ${C.line}`,
                boxShadow: '0 10px 28px -12px var(--c-drop-shadow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1}}>
                <Glyph name="alert" size={16} color={C.amberInk} />
                <BText variant="footnote" weight={500} color={C.ink} style={{flex: 1}}>
                  {notice}
                </BText>
              </div>
              <button
                type="button"
                aria-label="Tutup pemberitahuan"
                onClick={() => setNotice('')}
                className="bk-press flex shrink-0 items-center justify-center rounded-full border-none bg-transparent p-1"
                style={{color: C.soft}}
              >
                <X size={15} />
              </button>
            </div>
          ) : (
            <div
              style={{
                borderRadius: 20,
                padding: '8px 12px',
                backgroundColor: 'var(--c-card-glass)',
                backdropFilter: 'blur(14px)',
                WebkitBackdropFilter: 'blur(14px)',
                border: `1px solid ${C.line}`,
                boxShadow: '0 10px 28px -12px var(--c-drop-shadow)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => save(undo)}
                className="bk-press flex flex-1 items-center gap-2 border-none bg-transparent p-0 text-left"
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 99,
                    backgroundColor: C.muted,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <RotateCcw size={13} color={C.ink} />
                </span>
                <BText variant="footnote" color={C.ink}>
                  Catatan diubah ·{' '}
                  <span style={{color: C.ink, fontWeight: 700, textDecoration: 'underline', textUnderlineOffset: 3}}>
                    Urungkan
                  </span>
                </BText>
              </button>
              <button
                type="button"
                aria-label="Tutup notifikasi urungkan"
                onClick={() => setUndo(null)}
                className="bk-press flex shrink-0 items-center justify-center rounded-full border-none bg-transparent p-1"
                style={{color: C.soft}}
              >
                <X size={15} />
              </button>
            </div>
          )}
        </div>
      )}

      {!chatting && (
        <BottomNav activeTab={tab} missionsOpen={overlayOpen} onSelectTab={openTab} />
      )}

      <Suspense fallback={null}>
        {infoPage && (
          <LazyInfoPageModal
            page={infoPage}
            onSelectPage={setInfoPage}
            onClose={() => setInfoPage(null)}
          />
        )}
      </Suspense>

      <PageLoaderOverlay loading={isPageLoading} tone="app" />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <TideApp />
    </AppErrorBoundary>
  );
}
