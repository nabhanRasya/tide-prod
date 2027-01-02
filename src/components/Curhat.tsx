import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Droplets,
  Globe,
  HeartPulse,
  ImagePlus,
  Loader2,
  MessageSquare,
  Mic,
  PanelLeft,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Sliders,
  Sparkles,
  SquarePen,
  Trash2,
  X,
} from 'lucide-react';
import {compressChatImage} from '../lib/chatImage';
import {
  type ChatLength,
  type ChatSettings,
  type ChatThread,
  type ChatTone,
  DEFAULT_CHAT_SETTINGS,
  formatRelativeShort,
} from '../lib/chatStore';
import {cleanAssistantOutput} from '../lib/groqHelpers';
import {Mascot} from './doodles';
import {HorizontalScrollFade, ShineBorder} from './magicui';
import {MarkdownText} from './MarkdownText';
import {FadeIn, TypingDots} from './motion';
import {BText, C} from './theme';

const DANGER =
  /bunuh diri|ingin mati|pengen mati|mau mati|akhiri hidup|mengakhiri hidup|(menyakiti|sakiti|melukai|lukai) diri|self.?harm/i;

type StarterItem = {
  say: string;
  Icon: React.ComponentType<{size?: number; color?: string; strokeWidth?: number}>;
};

const STARTERS: StarterItem[] = [
  {say: 'Perutku kram dan lelah', Icon: HeartPulse},
  {say: 'Kemarin aku mulai haid', Icon: Droplets},
  {say: 'Cara meredakan nyeri haid alami', Icon: Globe},
  {say: 'Ubah tampilan ke mode gelap', Icon: Sliders},
];

const QUICK = [
  'Perutku kram',
  'Minum 500 ml',
  'Tidur 7 jam',
  'Aku lagi senang',
  'Haidku selesai',
];

const CAPABILITIES = [
  {
    title: 'Auto-Catat Harian & Hidrasi',
    desc: 'Catat mood, gejala, tidur, energi, nyeri, dan air minum langsung dari ceritamu.',
    prompt: 'Tidurku 7 jam, hari ini sudah minum 500 ml, dan perut agak kram',
    Icon: HeartPulse,
  },
  {
    title: 'Siklus & Kalender',
    desc: 'Tandai mulai atau selesai haid serta pantau fase siklus dan masa subur.',
    prompt: 'Haidku mulai hari ini, catat ya',
    Icon: Droplets,
  },
  {
    title: 'Kontrol Aplikasi & Profil',
    desc: 'Ubah mode terang/gelap, pengingat, hingga bio dan tujuan siklus.',
    prompt: 'Aktifkan pengingat minum air tiap 2 jam',
    Icon: Sliders,
  },
  {
    title: 'Riset Web dengan Sumber',
    desc: 'Cari info kesehatan menstruasi terkini lengkap dengan tautan sumber web.',
    prompt: 'Cari apakah teh chamomile membantu meredakan kram haid',
    Icon: Globe,
  },
  {
    title: 'Hapus Data Aman',
    desc: 'Penghapusan catatan selalu meminta konfirmasimu lebih dulu.',
    prompt: 'Hapus catatan haid terakhirku',
    Icon: ShieldAlert,
  },
];

const TONE_OPTIONS: {id: ChatTone; label: string}[] = [
  {id: 'hangat', label: 'Hangat'},
  {id: 'ringkas', label: 'Ringkas'},
  {id: 'informatif', label: 'Informatif'},
];

const LENGTH_OPTIONS: {id: ChatLength; label: string}[] = [
  {id: 'singkat', label: 'Singkat'},
  {id: 'sedang', label: 'Sedang'},
  {id: 'detail', label: 'Detail'},
];

const TONE_LABEL: Record<ChatTone, string> = {
  hangat: 'Hangat',
  ringkas: 'Ringkas',
  informatif: 'Informatif',
};

const LENGTH_LABEL: Record<ChatLength, string> = {
  singkat: 'Singkat',
  sedang: 'Sedang',
  detail: 'Detail',
};

function safeSourceLink(rawUrl: unknown): {href: string; domain: string} | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const domain = u.hostname.replace(/^www\./, '');
    return {href: u.toString(), domain};
  } catch {
    return null;
  }
}

const Bubble = ({
  mine,
  children,
}: {
  mine?: boolean;
  children: React.ReactNode;
}) => (
  <div
    style={{
      padding: '8px 12px',
      borderRadius: 16,
      backgroundColor: mine ? C.ink : C.card,
      border: mine ? `1px solid ${C.ink}` : `1px solid ${C.line}`,
      borderBottomRightRadius: mine ? 5 : 16,
      borderBottomLeftRadius: mine ? 16 : 5,
      maxWidth: '100%',
      wordBreak: 'break-word',
    }}
  >
    {children}
  </div>
);

function SettingToggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="bk-press flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left"
      style={{
        backgroundColor: C.paper,
        borderColor: C.line,
      }}
    >
      <div className="min-w-0 flex-1">
        <BText variant="caption1" weight={600} color={C.ink} style={{display: 'block'}}>
          {label}
        </BText>
        <BText variant="caption2" color={C.soft} style={{display: 'block', lineHeight: 1.35, marginTop: 2}}>
          {hint}
        </BText>
      </div>
      <span
        aria-hidden="true"
        style={{
          position: 'relative',
          width: 34,
          height: 20,
          borderRadius: 999,
          backgroundColor: checked ? C.ink : C.line,
          transition: 'background-color 160ms ease',
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 2,
            left: checked ? 16 : 2,
            width: 16,
            height: 16,
            borderRadius: 999,
            backgroundColor: checked ? C.paper : C.card,
            transition: 'left 160ms ease',
            boxShadow: '0 1px 2px rgba(0,0,0,0.18)',
          }}
        />
      </span>
    </button>
  );
}

export function Curhat({
  name,
  phase: _phase = 'empty',
  cycleDay: _cycleDay,
  messages,
  busy,
  error,
  settings = DEFAULT_CHAT_SETTINGS,
  threads = [],
  activeThreadId = '',
  sidebarOpen = false,
  sidebarTab = 'history',
  onToggleSidebar,
  onSetSidebarOpen,
  onSetSidebarTab,
  onUpdateSettings,
  onSelectThread,
  onNewChat,
  onDeleteThread,
  onClearAllThreads,
  onSend,
  onResetChat,
  onConfirmAction,
  onCancelAction,
}: {
  name: string;
  phase?: string;
  cycleDay?: number;
  messages: any[];
  busy: boolean;
  error: string;
  settings?: ChatSettings;
  threads?: ChatThread[];
  activeThreadId?: string;
  sidebarOpen?: boolean;
  sidebarTab?: 'history' | 'settings';
  onToggleSidebar?: () => void;
  onSetSidebarOpen?: (open: boolean) => void;
  onSetSidebarTab?: (tab: 'history' | 'settings') => void;
  onUpdateSettings?: (patch: Partial<ChatSettings>) => void;
  onSelectThread?: (id: string) => void;
  onNewChat?: () => void;
  onDeleteThread?: (id: string) => void;
  onClearAllThreads?: () => void;
  onSend: (msg: string, image?: string) => void;
  onResetChat?: () => void;
  onConfirmAction?: (actionId: string) => void;
  onCancelAction?: (actionId: string) => void;
}) {
  const assistantName = settings.assistantName?.trim() || 'Binar';
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [capsOpen, setCapsOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordProgress, setRecordProgress] = useState(0);
  const [waveLevels, setWaveLevels] = useState<number[]>(() => Array(20).fill(0.2));
  const [hasLiveMeter, setHasLiveMeter] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [textareaOverflow, setTextareaOverflow] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cancelRecordRef = useRef(false);
  const recordStartRef = useRef(0);
  const recordTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const draftPrefixRef = useRef('');
  const draftImageRef = useRef('');

  const recording = voiceState === 'recording';
  const transcribing = voiceState === 'transcribing';

  const handleNewChat = () => {
    if (onNewChat) onNewChat();
    else onResetChat?.();
    setConfirmDeleteId(null);
    setConfirmClearAll(false);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      onSetSidebarOpen?.(false);
    }
  };

  const filteredThreads = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => t.title.toLowerCase().includes(q));
  }, [threads, historyQuery]);

  const micSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
  }, []);

  const shown = messages.filter(
    (m) => !m.hidden && (m.role === 'tool' || Boolean(m.content) || Boolean(m.pendingAction)),
  );
  const danger = messages.some((m) => m.role === 'user' && DANGER.test(m.content || ''));
  const ready = (!!text.trim() || !!image) && !busy && !imageBusy && voiceState === 'idle';

  const pickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageBusy(true);
    setVoiceHint('');
    try {
      setImage(await compressChatImage(file));
    } catch (err: any) {
      setVoiceHint(err?.message || 'Foto tidak bisa dibuka.');
    } finally {
      setImageBusy(false);
    }
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [shown.length, busy]);

  const releaseAudioResources = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (meterRafRef.current) {
      window.cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setHasLiveMeter(false);
    setWaveLevels(Array(20).fill(0.2));
    setRecordProgress(0);
  };

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      cancelRecordRef.current = true;
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore cleanup stop errors
      }
      releaseAudioResources();
    };
  }, []);

  useEffect(() => {
    if (!capsOpen && !sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (capsOpen) setCapsOpen(false);
        else if (sidebarOpen && window.innerWidth < 768) onSetSidebarOpen?.(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capsOpen, sidebarOpen, onSetSidebarOpen]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(96, Math.max(24, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
    setTextareaOverflow(el.scrollHeight > 96);
  }, [text]);

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Gagal membaca rekaman suara.'));
      reader.readAsDataURL(blob);
    });

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const transcribeAndSend = async (blob: Blob) => {
    setVoiceState('transcribing');
    setVoiceHint('');
    try {
      const dataUrl = await blobToDataUrl(blob);
      const res = await fetch('/api/stt', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({audio: dataUrl}),
      });
      const json: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        setVoiceHint(json?.error || 'Suara belum bisa diproses. Coba ulangi sebentar ya.');
        return;
      }
      const transcript = typeof json?.text === 'string' ? json.text.trim() : '';
      if (!transcript) {
        setVoiceHint('Suara belum jelas tertangkap. Coba bicara lebih dekat ke mikrofon.');
        return;
      }
      const prefix = draftPrefixRef.current;
      const photo = draftImageRef.current;
      const combined = prefix ? `${prefix} ${transcript}` : transcript;
      onSend(combined, photo || undefined);
      setText('');
      if (photo) setImage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = '24px';
      }
    } catch {
      setVoiceHint('Koneksi ke layanan suara terputus. Coba kirim ulang ya.');
    } finally {
      setVoiceState('idle');
      setRecordSeconds(0);
    }
  };

  const cancelVoice = () => {
    cancelRecordRef.current = true;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore stop errors
    }
    releaseAudioResources();
    setVoiceState('idle');
    setRecordSeconds(0);
  };

  const finishAndSendVoice = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    cancelRecordRef.current = false;
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      releaseAudioResources();
      setVoiceState('idle');
      setRecordSeconds(0);
    }
  };

  const startVoice = async () => {
    if (voiceState !== 'idle' || busy) return;
    if (!micSupported) {
      setVoiceHint('Rekaman suara belum didukung browser ini. Gunakan Chrome, Safari, atau dikte keyboard.');
      return;
    }
    setVoiceHint('');
    cancelRecordRef.current = false;
    draftPrefixRef.current = text.trim();
    draftImageRef.current = image;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {echoCancellation: true, noiseSuppression: true, autoGainControl: true},
      });
      mediaStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ];
      const mimeType =
        preferredTypes.find(
          (t) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(t),
        ) || '';
      const recorder = mimeType ? new MediaRecorder(stream, {mimeType}) : new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const elapsedMs = Date.now() - recordStartRef.current;
        const wasCancelled = cancelRecordRef.current;
        const finalMime = (recorder.mimeType || mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunksRef.current, {type: finalMime});
        chunksRef.current = [];
        mediaRecorderRef.current = null;
        releaseAudioResources();

        if (wasCancelled) {
          setVoiceState('idle');
          setRecordSeconds(0);
          return;
        }
        if (elapsedMs < 350 || blob.size < 250) {
          setVoiceHint('Rekaman terlalu singkat. Ketuk mikrofon lalu bicara sebentar.');
          setVoiceState('idle');
          setRecordSeconds(0);
          return;
        }
        void transcribeAndSend(blob);
      };

      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          if (ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
          }
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          audioCtxRef.current = ctx;
          setHasLiveMeter(true);

          const bins = new Uint8Array(analyser.frequencyBinCount);
          const barCount = 20;
          let lastSample = 0;
          const sample = (ts: number) => {
            if (ts - lastSample >= 55) {
              lastSample = ts;
              analyser.getByteFrequencyData(bins);
              const bars: number[] = [];
              for (let i = 0; i < barCount; i++) {
                const distFromCenter = Math.abs(i - (barCount - 1) / 2) / ((barCount - 1) / 2);
                const envelope = 0.45 + 0.55 * (1 - distFromCenter * distFromCenter);
                const binIdx = Math.min(
                  bins.length - 1,
                  Math.floor(distFromCenter * Math.min(bins.length, 16)),
                );
                const norm = bins[binIdx] / 255;
                bars.push(Math.max(0.16, Math.min(1, (0.14 + norm * 1.25) * envelope)));
              }
              setWaveLevels(bars);
            }
            meterRafRef.current = window.requestAnimationFrame(sample);
          };
          meterRafRef.current = window.requestAnimationFrame(sample);
        }
      } catch {
        setHasLiveMeter(false);
      }

      recordStartRef.current = Date.now();
      setRecordSeconds(0);
      setRecordProgress(0);
      recordTimerRef.current = window.setInterval(() => {
        const elapsedMs = Date.now() - recordStartRef.current;
        const secs = Math.floor(elapsedMs / 1000);
        setRecordSeconds(Math.min(60, secs));
        setRecordProgress(Math.min(100, (elapsedMs / 60_000) * 100));
        if (elapsedMs >= 60_000) {
          finishAndSendVoice();
        }
      }, 150);

      recorder.start(200);
      setVoiceState('recording');
    } catch (err: any) {
      releaseAudioResources();
      const errName = err?.name || '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setVoiceHint('Izin mikrofon ditolak. Aktifkan izin mikrofon di browser.');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setVoiceHint('Mikrofon tidak ditemukan di perangkat ini.');
      } else {
        setVoiceHint('Tidak dapat memulai rekaman suara di perangkat ini.');
      }
      setVoiceState('idle');
    }
  };

  const send = (value = text) => {
    const photo = value === text ? image : '';
    if ((value.trim() || photo) && !busy && !imageBusy && voiceState === 'idle') {
      setVoiceHint('');
      onSend(value.trim() || 'Tolong jelaskan foto ini.', photo || undefined);
      setText('');
      if (photo) setImage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = '24px';
      }
    }
  };

  const handleCopy = async (content: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIdx(idx);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const sidebarContent = (
    <div className="flex h-full min-h-0 flex-col" style={{backgroundColor: C.card}}>
      {/* Sidebar Top Switcher */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-3" style={{borderColor: C.line}}>
        <div
          className="grid flex-1 grid-cols-2 rounded-lg p-0.5"
          style={{backgroundColor: C.muted, border: `1px solid ${C.line}`}}
        >
          {(['history', 'settings'] as const).map((t) => {
            const active = sidebarTab === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={active}
                onClick={() => onSetSidebarTab?.(t)}
                className="bk-press rounded-md border-none py-1.5 text-caption1 font-semibold"
                style={{
                  backgroundColor: active ? C.card : 'transparent',
                  color: active ? C.ink : C.soft,
                  boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                {t === 'history' ? 'Riwayat' : 'Pengaturan'}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="Tutup sidebar"
          onClick={() => onSetSidebarOpen?.(false)}
          className="bk-press flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border-none bg-transparent md:hidden"
          style={{color: C.soft}}
        >
          <X size={16} />
        </button>
      </div>

      {sidebarTab === 'history' ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 space-y-2 p-3 pb-2">
            <button
              type="button"
              onClick={handleNewChat}
              className="bk-press flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-caption1 font-semibold"
              style={{
                backgroundColor: C.ink,
                borderColor: C.ink,
                color: C.paper,
                minHeight: 36,
              }}
            >
              <SquarePen size={14} />
              Obrolan baru
            </button>

            {threads.length >= 4 && (
              <label
                className="flex items-center gap-2 rounded-lg border px-3 py-1.5"
                style={{backgroundColor: C.paper, borderColor: C.line}}
              >
                <Search size={13} color={C.soft} />
                <input
                  type="text"
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                  placeholder="Cari riwayat…"
                  aria-label="Cari riwayat obrolan"
                  className="w-full border-none bg-transparent text-caption1 outline-none"
                  style={{color: C.ink}}
                />
                {historyQuery && (
                  <button
                    type="button"
                    aria-label="Hapus pencarian"
                    onClick={() => setHistoryQuery('')}
                    className="border-none bg-transparent p-0"
                    style={{color: C.soft}}
                  >
                    <X size={12} />
                  </button>
                )}
              </label>
            )}
          </div>

          <div className="bk-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            {filteredThreads.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <MessageSquare size={20} color={C.soft} style={{margin: '0 auto 8px', opacity: 0.6}} />
                <BText variant="caption1" color={C.soft} style={{display: 'block', lineHeight: 1.45}}>
                  {historyQuery
                    ? 'Tidak ada obrolan yang cocok.'
                    : 'Obrolanmu akan tersimpan otomatis di sini.'}
                </BText>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5">
                {filteredThreads.map((thread) => {
                  const active = thread.id === activeThreadId;
                  const confirming = confirmDeleteId === thread.id;
                  return (
                    <div
                      key={thread.id}
                      className="group flex items-center gap-1 rounded-xl px-2 py-1.5 transition-colors"
                      style={{
                        backgroundColor: active ? C.muted : 'transparent',
                      }}
                    >
                      {confirming ? (
                        <div className="flex flex-1 items-center justify-between gap-1.5 px-1 py-0.5">
                          <BText variant="caption2" weight={600} color={C.ink}>
                            Hapus obrolan?
                          </BText>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteThread?.(thread.id);
                                setConfirmDeleteId(null);
                              }}
                              className="bk-press rounded-md border-none px-2 py-0.5 text-caption2 font-semibold"
                              style={{backgroundColor: C.ink, color: C.paper}}
                            >
                              Ya
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="bk-press rounded-md border px-2 py-0.5 text-caption2 font-medium"
                              style={{backgroundColor: C.card, borderColor: C.line, color: C.soft}}
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectThread?.(thread.id);
                              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                onSetSidebarOpen?.(false);
                              }
                            }}
                            className="min-w-0 flex-1 border-none bg-transparent px-1 py-0.5 text-left"
                          >
                            <BText
                              variant="caption1"
                              weight={active ? 600 : 500}
                              color={C.ink}
                              style={{
                                display: 'block',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {thread.title}
                            </BText>
                            <BText variant="caption2" color={C.soft} tabular style={{display: 'block'}}>
                              {formatRelativeShort(thread.updatedAt)}
                            </BText>
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${thread.title}`}
                            onClick={() => setConfirmDeleteId(thread.id)}
                            className="bk-press flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-none bg-transparent opacity-60 hover:opacity-100"
                            style={{color: C.soft}}
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {threads.length > 1 && (
            <div className="shrink-0 border-t px-3 py-2" style={{borderColor: C.line}}>
              {confirmClearAll ? (
                <div className="flex items-center justify-between gap-2">
                  <BText variant="caption2" color={C.ink} weight={600}>
                    Hapus semua?
                  </BText>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onClearAllThreads?.();
                        setConfirmClearAll(false);
                      }}
                      className="bk-press rounded-md border-none px-2 py-1 text-caption2 font-semibold"
                      style={{backgroundColor: C.ink, color: C.paper}}
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(false)}
                      className="bk-press rounded-md border px-2 py-1 text-caption2"
                      style={{backgroundColor: C.paper, borderColor: C.line, color: C.soft}}
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="bk-press flex w-full items-center justify-center gap-1.5 rounded-lg border-none bg-transparent py-1 text-caption2 font-medium"
                  style={{color: C.soft}}
                >
                  <Trash2 size={12} />
                  Hapus semua riwayat
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="bk-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          {/* Nama Asisten */}
          <div>
            <label htmlFor="curhat-assistant-name" className="mb-1 block text-caption2 font-semibold" style={{color: C.soft}}>
              Nama asisten
            </label>
            <input
              id="curhat-assistant-name"
              type="text"
              maxLength={24}
              value={settings.assistantName}
              onChange={(e) => onUpdateSettings?.({assistantName: e.target.value})}
              placeholder="Binar"
              className="w-full rounded-xl border px-3 py-1.5 text-footnote font-medium outline-none"
              style={{
                backgroundColor: C.paper,
                borderColor: C.line,
                color: C.ink,
              }}
            />
          </div>

          {/* Gaya bahasa */}
          <div>
            <div className="mb-1 text-caption2 font-semibold" style={{color: C.soft}}>
              Gaya bahasa
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-xl border p-1"
              style={{backgroundColor: C.paper, borderColor: C.line}}
            >
              {TONE_OPTIONS.map((opt) => {
                const active = settings.tone === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings?.({tone: opt.id})}
                    className="bk-press rounded-lg border-none py-1.5 text-caption2 font-semibold"
                    style={{
                      backgroundColor: active ? C.ink : 'transparent',
                      color: active ? C.paper : C.soft,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Panjang jawaban */}
          <div>
            <div className="mb-1 text-caption2 font-semibold" style={{color: C.soft}}>
              Panjang jawaban
            </div>
            <div
              className="grid grid-cols-3 gap-1 rounded-xl border p-1"
              style={{backgroundColor: C.paper, borderColor: C.line}}
            >
              {LENGTH_OPTIONS.map((opt) => {
                const active = settings.length === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onUpdateSettings?.({length: opt.id})}
                    className="bk-press rounded-lg border-none py-1.5 text-caption2 font-semibold"
                    style={{
                      backgroundColor: active ? C.ink : 'transparent',
                      color: active ? C.paper : C.soft,
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-col gap-2">
            <SettingToggle
              label="Konteks siklus otomatis"
              hint="Sertakan fase & log harian saat menjawab"
              checked={settings.includeCycleContext}
              onChange={(next) => onUpdateSettings?.({includeCycleContext: next})}
            />
            <SettingToggle
              label="Tampilkan saran cepat"
              hint="Baris pintasan di atas kolom ketik"
              checked={settings.showQuickPrompts}
              onChange={(next) => onUpdateSettings?.({showQuickPrompts: next})}
            />
          </div>

          {/* Instruksi tambahan */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="curhat-custom-instruction" className="text-caption2 font-semibold" style={{color: C.soft}}>
                Instruksi tambahan
              </label>
              <BText variant="caption2" tabular color={C.soft}>
                {settings.customInstruction.length}/300
              </BText>
            </div>
            <textarea
              id="curhat-custom-instruction"
              rows={2}
              maxLength={300}
              value={settings.customInstruction}
              onChange={(e) => onUpdateSettings?.({customInstruction: e.target.value})}
              placeholder="Contoh: panggil aku Kak, pakai poin singkat bila menjelaskan tips."
              className="w-full resize-none rounded-xl border px-3 py-1.5 text-caption1 leading-[1.4] outline-none"
              style={{
                backgroundColor: C.paper,
                borderColor: C.line,
                color: C.ink,
              }}
            />
          </div>

          {/* Kemampuan */}
          <button
            type="button"
            onClick={() => setCapsOpen(true)}
            className="bk-press flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left"
            style={{backgroundColor: C.paper, borderColor: C.line}}
          >
            <span className="flex items-center gap-2">
              <Sparkles size={14} color={C.soft} />
              <BText variant="caption1" weight={600} color={C.ink}>
                Kemampuan {assistantName}
              </BText>
            </span>
            <ArrowUpRight size={14} color={C.soft} />
          </button>

          <BText variant="caption2" color={C.soft} style={{textAlign: 'center', marginTop: 'auto', paddingTop: 4}}>
            Tersimpan otomatis di perangkat ini.
          </BText>
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[960px] flex-1 flex-col md:px-4 md:py-3 lg:max-w-[1040px] lg:px-6 lg:py-4">
      <div
        className="relative flex min-h-0 flex-1 overflow-hidden bg-transparent md:rounded-[20px] md:border md:bg-[var(--c-card)] md:shadow-[0_8px_24px_-16px_rgba(31,29,26,0.16)]"
        style={{borderColor: C.line}}
      >
        {/* Desktop Collapsible Sidebar */}
        {sidebarOpen && (
          <aside
            data-testid="curhat-sidebar-desktop"
            className="hidden w-[268px] shrink-0 border-r md:flex md:flex-col"
            style={{borderColor: C.line}}
          >
            {sidebarContent}
          </aside>
        )}

        {/* Mobile Slide-Over Drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Riwayat dan pengaturan curhat"
          >
            <div
              className="fixed inset-0"
              style={{backgroundColor: 'rgba(20, 18, 16, 0.36)', backdropFilter: 'blur(2px)'}}
              onClick={() => onSetSidebarOpen?.(false)}
            />
            <aside
              data-testid="curhat-sidebar-mobile"
              className="relative z-10 flex h-full w-[min(300px,84vw)] flex-col border-r shadow-xl"
              style={{borderColor: C.line, backgroundColor: C.card}}
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        {/* Main Chat Pane */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* Desktop Compact Header: [PanelLeft] Binar  ...  [Settings] */}
          <div
            className="hidden shrink-0 items-center justify-between gap-3 border-b px-4 py-2 md:flex"
            style={{borderColor: C.line, backgroundColor: C.card}}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => onToggleSidebar?.()}
                aria-label={sidebarOpen ? 'Tutup sidebar riwayat & pengaturan' : 'Buka sidebar riwayat & pengaturan'}
                aria-expanded={sidebarOpen}
                title="Riwayat & Pengaturan"
                className="bk-press flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border-none"
                style={{
                  backgroundColor: sidebarOpen ? C.muted : 'transparent',
                  color: C.ink,
                }}
              >
                <PanelLeft size={17} strokeWidth={2} />
              </button>
              <div className="flex min-w-0 items-baseline gap-2">
                <BText title variant="callout" weight={700} style={{display: 'block'}}>
                  {assistantName}
                </BText>
                <BText
                  variant="caption2"
                  color={C.soft}
                  weight={500}
                  style={{overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}
                >
                  {busy
                    ? 'Menyiapkan balasan…'
                    : `${TONE_LABEL[settings.tone]} · ${LENGTH_LABEL[settings.length]}`}
                </BText>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleNewChat}
                aria-label="Obrolan baru"
                title="Obrolan baru"
                className="bk-press flex h-[34px] w-[34px] items-center justify-center rounded-lg border"
                style={{
                  borderColor: C.line,
                  backgroundColor: C.paper,
                  color: C.ink,
                }}
              >
                <Plus size={16} strokeWidth={2.2} />
              </button>
            </div>
          </div>

          {/* Scrollable Messages Area */}
          <div
            className="bk-scroll flex-1 overflow-y-auto px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-4 md:bg-[var(--c-paper)]"
            style={{minHeight: 0}}
          >
            <div
              className="mx-auto w-full max-w-[680px]"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                minHeight: '100%',
                justifyContent: shown.length ? 'flex-end' : 'center',
              }}
            >
              {shown.length === 0 ? (
                <FadeIn
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 0 12px',
                  }}
                >
                  <Mascot phase="empty" size={88} />

                  <div style={{textAlign: 'center', maxWidth: 360, marginTop: 2}}>
                    <BText
                      title
                      variant="body"
                      weight={700}
                      style={{display: 'block', textWrap: 'balance', letterSpacing: '-0.02em'}}
                    >
                      {name ? `Hai ${name}, aku ${assistantName}` : `Hai, aku ${assistantName}`}
                    </BText>
                    <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 4}}>
                      Cerita, catat harian, atau tanyakan apa pun soal siklusmu.
                    </BText>
                  </div>

                  <div className="mt-4 grid w-full max-w-[500px] grid-cols-1 gap-2 sm:grid-cols-2">
                    {STARTERS.map(({say, Icon}) => (
                      <button
                        key={say}
                        type="button"
                        onClick={() => send(say)}
                        className="bk-press flex items-center gap-3 rounded-xl px-3 py-3 text-left"
                        style={{
                          backgroundColor: C.card,
                          border: `1px solid ${C.line}`,
                          minHeight: 44,
                        }}
                      >
                        <Icon size={15} color={C.soft} strokeWidth={2} />
                        <BText variant="caption1" weight={600} color={C.ink} style={{flex: 1, minWidth: 0, lineHeight: 1.3}}>
                          {say}
                        </BText>
                        <ArrowUpRight size={13} color={C.soft} style={{flexShrink: 0, opacity: 0.55}} />
                      </button>
                    ))}
                  </div>
                </FadeIn>
              ) : (
                <>
                  <div className="my-1 flex items-center gap-3">
                    <div style={{flex: 1, height: 1, backgroundColor: C.line}} />
                    <BText variant="caption2" color={C.soft}>
                      Tersimpan otomatis
                    </BText>
                    <div style={{flex: 1, height: 1, backgroundColor: C.line}} />
                  </div>

                  {shown.map((m, i) => {
                    if (m.role === 'tool') {
                      const ok = !String(m.content).startsWith('Gagal');
                      return (
                        <FadeIn key={i} scale={0.97} style={{maxWidth: 420}}>
                          <div
                            className="flex items-center gap-2 rounded-xl border px-3 py-1.5"
                            style={{
                              backgroundColor: C.muted,
                              borderColor: C.line,
                            }}
                          >
                            {ok ? (
                              <CheckCircle2 size={14} color={C.leaf} strokeWidth={2.2} style={{flexShrink: 0}} />
                            ) : (
                              <AlertTriangle size={14} color={C.amberInk} strokeWidth={2.2} style={{flexShrink: 0}} />
                            )}
                            <BText variant="caption1" weight={600} color={ok ? C.ink : C.amberInk} style={{flex: 1}}>
                              {ok ? `Tersimpan: ${m.content}` : m.content}
                            </BText>
                          </div>
                        </FadeIn>
                      );
                    }

                    const mine = m.role === 'user';
                    const lastInGroup = shown[i + 1]?.role !== m.role;
                    const copied = copiedIdx === i;
                    const validSources = Array.isArray(m.sources)
                      ? m.sources
                          .map((s: any) => {
                            const safe = safeSourceLink(s?.url);
                            if (!safe) return null;
                            return {title: String(s?.title || safe.domain), ...safe};
                          })
                          .filter(Boolean)
                      : [];

                    return (
                      <FadeIn
                        key={i}
                        x={mine ? 10 : -10}
                        y={3}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-end',
                          gap: 8,
                          alignSelf: mine ? 'flex-end' : 'flex-start',
                          maxWidth: '86%',
                          marginBottom: lastInGroup ? 4 : 0,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: mine ? 'flex-end' : 'flex-start',
                            gap: 4,
                            minWidth: 0,
                          }}
                        >
                          {!!m.image && (
                            <img
                              src={m.image}
                              alt="Foto yang kamu kirim"
                              style={{
                                maxWidth: 210,
                                maxHeight: 210,
                                borderRadius: 16,
                                objectFit: 'cover',
                                border: `1px solid ${C.line}`,
                              }}
                            />
                          )}
                          {!!m.content && (
                            <Bubble mine={mine}>
                              {mine ? (
                                <p
                                  style={{
                                    margin: 0,
                                    fontSize: 14,
                                    lineHeight: 1.55,
                                    fontWeight: 500,
                                    color: C.paper,
                                    whiteSpace: 'pre-wrap',
                                  }}
                                >
                                  {m.content}
                                </p>
                              ) : (
                                <MarkdownText
                                  text={cleanAssistantOutput(m.content) || m.content}
                                  color={C.ink}
                                  fontSize={14}
                                  lineHeight={1.58}
                                  fontWeight={450}
                                />
                              )}
                            </Bubble>
                          )}

                          {!mine && validSources.length > 0 && (
                            <div
                              aria-label="Sumber informasi web"
                              style={{display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: '100%'}}
                            >
                              {validSources.map((src: any) => (
                                <a
                                  key={src.href}
                                  href={src.href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="bk-press inline-flex items-center gap-1 rounded-full px-3 py-0.5 no-underline"
                                  style={{
                                    backgroundColor: C.card,
                                    border: `1px solid ${C.line}`,
                                    maxWidth: 220,
                                  }}
                                >
                                  <Globe size={11} color={C.soft} style={{flexShrink: 0}} />
                                  <BText
                                    variant="caption2"
                                    weight={600}
                                    color={C.ink}
                                    style={{overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}
                                  >
                                    {src.title}
                                  </BText>
                                  <BText variant="caption2" color={C.soft} style={{flexShrink: 0}}>
                                    · {src.domain}
                                  </BText>
                                </a>
                              ))}
                            </div>
                          )}

                          {!mine && m.pendingAction && (
                            <div
                              style={{
                                padding: '12px 12px',
                                borderRadius: 16,
                                backgroundColor: C.card,
                                border: `1px solid ${m.pendingAction.status === 'pending' ? C.ink : C.line}`,
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 8,
                                maxWidth: 300,
                              }}
                            >
                              <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                                <ShieldAlert size={14} color={C.soft} style={{flexShrink: 0}} />
                                <BText variant="caption1" weight={600} color={C.ink}>
                                  {m.pendingAction.label}
                                </BText>
                              </div>
                              {m.pendingAction.status === 'pending' ? (
                                <div style={{display: 'flex', gap: 6}}>
                                  <button
                                    type="button"
                                    onClick={() => onConfirmAction?.(m.pendingAction.id)}
                                    className="bk-press flex-1 rounded-lg border-none px-3 py-1.5 text-caption1 font-semibold"
                                    style={{minHeight: 32, backgroundColor: C.ink, color: C.paper}}
                                  >
                                    Konfirmasi
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onCancelAction?.(m.pendingAction.id)}
                                    className="bk-press flex-1 rounded-lg border px-3 py-1.5 text-caption1 font-medium"
                                    style={{minHeight: 32, backgroundColor: C.paper, borderColor: C.line, color: C.ink}}
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <BText variant="caption2" color={C.soft} weight={600}>
                                  {m.pendingAction.status === 'confirmed'
                                    ? 'Terkonfirmasi & dijalankan'
                                    : 'Dibatalkan'}
                                </BText>
                              )}
                            </div>
                          )}

                          {!mine && lastInGroup && !!m.content && (
                            <button
                              type="button"
                              aria-label={`Salin pesan ${assistantName}`}
                              onClick={() => void handleCopy(String(m.content || ''), i)}
                              className="bk-press inline-flex items-center gap-1 border-none bg-transparent px-1 py-0.5"
                              style={{color: C.soft}}
                            >
                              {copied ? <Check size={11.5} color={C.ink} /> : <Copy size={11.5} color={C.soft} />}
                              <BText variant="caption2" color={copied ? C.ink : C.soft}>
                                {copied ? 'Tersalin' : 'Salin'}
                              </BText>
                            </button>
                          )}
                        </div>
                      </FadeIn>
                    );
                  })}
                </>
              )}

              {danger && (
                <div
                  style={{
                    margin: '6px 0',
                    padding: '12px 12px',
                    borderRadius: 16,
                    backgroundColor: C.sun,
                    border: `1px solid color-mix(in srgb, ${C.amberInk} 24%, transparent)`,
                    display: 'flex',
                    gap: 12,
                    alignItems: 'flex-start',
                  }}
                >
                  <AlertTriangle size={16} color={C.amberInk} style={{flexShrink: 0, marginTop: 2}} />
                  <BText variant="caption1" color={C.amberInk}>
                    Kamu tidak harus menanggung ini sendirian. Telepon <strong>119</strong> lalu tekan{' '}
                    <strong>8</strong> (konseling), atau <strong>112</strong> kalau sedang dalam bahaya.
                  </BText>
                </div>
              )}

              {busy && (
                <FadeIn x={-10} y={3} style={{display: 'flex', alignItems: 'flex-end', gap: 8}}>
                  <Bubble>
                    <div className="flex items-center gap-2 py-0.5">
                      <TypingDots color={C.soft} />
                      <BText variant="caption1" color={C.soft}>
                        {assistantName} menyiapkan jawaban…
                      </BText>
                    </div>
                  </Bubble>
                </FadeIn>
              )}

              {!!error && (
                <div
                  role="alert"
                  className="mx-auto mt-1 flex max-w-[440px] items-center justify-center gap-2 rounded-xl border px-3 py-2"
                  style={{backgroundColor: C.muted, borderColor: C.line}}
                >
                  <AlertTriangle size={14} color={C.soft} style={{flexShrink: 0}} />
                  <BText variant="caption1" weight={500} color={C.ink}>
                    {error}
                  </BText>
                </div>
              )}
              <div ref={endRef} />
            </div>
          </div>

          {/* Bottom Docked Compact Composer */}
          <div
            style={{
              flexShrink: 0,
              backgroundColor: C.card,
              borderTop: `1px solid ${C.line}`,
            }}
          >
            {settings.showQuickPrompts && shown.length > 0 && (
              <HorizontalScrollFade
                fadeColor={C.card}
                fadeWidth={24}
                contentClassName="mx-auto flex w-full max-w-[680px] items-center gap-1.5 px-4 pt-2 pb-0.5 sm:px-6"
              >
                {QUICK.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={busy}
                    onClick={() => send(q)}
                    className="bk-press shrink-0 rounded-full px-3 py-1"
                    style={{
                      minHeight: 28,
                      backgroundColor: C.paper,
                      border: `1px solid ${C.line}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <BText variant="caption2" weight={500} color={C.soft}>
                      {q}
                    </BText>
                  </button>
                ))}
              </HorizontalScrollFade>
            )}

            {!!voiceHint && (
              <div
                className="mx-auto mt-2 flex w-[calc(100%-32px)] max-w-[680px] items-center justify-between gap-2 rounded-lg border px-3 py-1.5"
                style={{backgroundColor: C.muted, borderColor: C.line}}
              >
                <BText variant="caption2" weight={500} color={C.ink}>
                  {voiceHint}
                </BText>
                <button
                  type="button"
                  aria-label="Tutup info suara"
                  onClick={() => setVoiceHint('')}
                  className="bk-press border-none bg-transparent p-0.5"
                  style={{color: C.soft}}
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {(image || imageBusy) && (
              <div className="mx-auto flex w-full max-w-[680px] items-center gap-3 px-4 pt-2 sm:px-6">
                {image ? (
                  <img src={image} alt="Pratinjau foto" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="h-12 w-12 shrink-0 animate-pulse rounded-lg" style={{backgroundColor: C.muted}} />
                )}
                <p className="m-0 min-w-0 flex-1 text-caption2 leading-[1.4]" style={{color: C.soft}}>
                  {imageBusy
                    ? 'Menyiapkan foto…'
                    : 'Hindari wajah, data identitas, dan foto area intim.'}
                </p>
                {image && (
                  <button
                    type="button"
                    aria-label="Hapus foto"
                    onClick={() => setImage('')}
                    className="bk-press flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-none"
                    style={{backgroundColor: C.muted, color: C.ink}}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            )}

            <div className="mx-auto w-full max-w-[680px] px-3 py-2 sm:px-6">
              <div
                data-testid="curhat-composer"
                data-voice-state={voiceState}
                data-processing={busy || transcribing ? 'true' : 'false'}
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: voiceState === 'idle' && (text.includes('\n') || textareaOverflow) ? 'flex-end' : 'center',
                  gap: 6,
                  minHeight: 46,
                  borderRadius: 24,
                  backgroundColor: recording ? C.muted : C.paper,
                  border: `1px solid ${
                    recording || busy || transcribing
                      ? 'color-mix(in srgb, var(--c-ink) 28%, var(--c-line))'
                      : focused
                        ? 'color-mix(in srgb, var(--c-ink) 38%, var(--c-line))'
                        : C.line
                  }`,
                  padding: '4px 6px',
                  transition: 'border-color 180ms ease, background-color 200ms ease',
                }}
              >
                {(busy || transcribing) && (
                  <ShineBorder
                    borderWidth={1.75}
                    duration={transcribing ? 2.1 : 3.0}
                    shineColor={['var(--c-ink)', 'var(--c-soft)', 'var(--c-line)']}
                  />
                )}

                {recording && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: 2,
                      backgroundColor: C.line,
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, Math.max(2, recordProgress))}%`,
                        backgroundColor: C.ink,
                        transition: 'width 160ms linear',
                      }}
                    />
                  </div>
                )}

                {transcribing && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: 2,
                      overflow: 'hidden',
                      backgroundColor: C.line,
                      pointerEvents: 'none',
                    }}
                  >
                    <div
                      className="mu-stt-shimmer"
                      style={{
                        width: '38%',
                        height: '100%',
                        background: 'linear-gradient(90deg, transparent, var(--c-ink), transparent)',
                      }}
                    />
                  </div>
                )}

                <input ref={fileRef} type="file" accept="image/*" onChange={(e) => void pickImage(e)} style={{display: 'none'}} />

                {recording ? (
                  <>
                    <button
                      type="button"
                      onClick={cancelVoice}
                      aria-label="Batalkan rekaman suara"
                      title="Batalkan rekaman"
                      className="bk-press flex shrink-0 items-center justify-center rounded-full border"
                      style={{
                        width: 36,
                        height: 36,
                        backgroundColor: C.card,
                        borderColor: C.line,
                        color: C.soft,
                        zIndex: 1,
                      }}
                    >
                      <X size={16} strokeWidth={2.2} />
                    </button>

                    <div className="flex min-w-0 flex-1 items-center gap-3 px-1" style={{zIndex: 1}} aria-live="polite">
                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="mu-rec-dot h-2 w-2 shrink-0 rounded-full"
                          style={{backgroundColor: '#C46868'}}
                        />
                        <BText variant="caption1" weight={600} tabular color={C.ink} style={{minWidth: 32}}>
                          {formatTimer(recordSeconds)}
                        </BText>
                      </div>

                      <div aria-hidden="true" className="flex h-7 min-w-0 flex-1 items-center justify-center gap-[3px]">
                        {waveLevels.map((lvl, idx) => {
                          const dist = Math.abs(idx - (waveLevels.length - 1) / 2) / ((waveLevels.length - 1) / 2);
                          const idleHeight = Math.round(7 + (1 - dist * 0.65) * 13);
                          return (
                            <span
                              key={idx}
                              className={!hasLiveMeter ? 'mu-voice-bar-idle' : undefined}
                              style={{
                                width: 2.5,
                                height: hasLiveMeter ? `${Math.round(5 + lvl * 20)}px` : `${idleHeight}px`,
                                borderRadius: 999,
                                background: 'linear-gradient(180deg, var(--c-ink) 0%, var(--c-soft) 100%)',
                                opacity: hasLiveMeter ? 0.35 + lvl * 0.65 : 0.72,
                                transition: hasLiveMeter ? 'height 65ms ease-out, opacity 65ms ease-out' : undefined,
                                animationDelay: !hasLiveMeter ? `${Math.round(dist * 320)}ms` : undefined,
                              }}
                            />
                          );
                        })}
                      </div>

                      <BText variant="caption2" weight={500} color={C.soft} className="hidden shrink-0 sm:inline">
                        Mendengarkan
                      </BText>
                    </div>

                    <button
                      type="button"
                      onClick={finishAndSendVoice}
                      aria-label="Selesai dan kirim suara"
                      className="bk-press flex shrink-0 items-center justify-center gap-1 rounded-full border-none px-3"
                      style={{
                        height: 36,
                        backgroundColor: C.ink,
                        color: C.paper,
                        fontSize: 12.5,
                        fontWeight: 600,
                        zIndex: 1,
                      }}
                    >
                      <ArrowUp size={15} strokeWidth={2.4} />
                      <span>Kirim</span>
                    </button>
                  </>
                ) : transcribing ? (
                  <div className="flex flex-1 items-center justify-center gap-2 px-3 py-1" style={{minHeight: 36, zIndex: 1}} aria-live="polite">
                    <Loader2 size={15} color={C.soft} className="animate-spin" />
                    <BText variant="caption1" weight={500} color={C.soft}>
                      Mengubah suara jadi teks…
                    </BText>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      aria-label="Lampirkan foto"
                      disabled={busy || imageBusy}
                      className="bk-press flex shrink-0 items-center justify-center rounded-full border-none"
                      style={{width: 36, height: 36, backgroundColor: 'transparent', color: C.soft, zIndex: 1}}
                    >
                      <ImagePlus size={17} />
                    </button>

                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={text}
                      onFocus={() => setFocused(true)}
                      onBlur={() => setFocused(false)}
                      onChange={(e) => setText(e.target.value)}
                      maxLength={2000}
                      placeholder={busy ? `${assistantName} sedang menjawab…` : `Tanya atau cerita ke ${assistantName}…`}
                      aria-label="Pesan curhat"
                      className="bk-scroll-x-clean"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          send();
                        }
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        background: 'transparent',
                        border: 'none',
                        resize: 'none',
                        fontSize: 14,
                        lineHeight: 1.45,
                        color: C.ink,
                        outline: 'none',
                        minHeight: 24,
                        maxHeight: 96,
                        padding: '6px 2px',
                        margin: 0,
                        display: 'block',
                        overflowY: textareaOverflow ? 'auto' : 'hidden',
                        overflowX: 'hidden',
                        appearance: 'none',
                        WebkitAppearance: 'none',
                        position: 'relative',
                        zIndex: 1,
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => void startVoice()}
                      aria-label="Rekam suara dan kirim langsung"
                      title="Rekam suara — langsung terkirim"
                      disabled={busy || imageBusy}
                      className="bk-press flex shrink-0 items-center justify-center rounded-full border-none"
                      style={{width: 36, height: 36, backgroundColor: 'transparent', color: C.soft, zIndex: 1}}
                    >
                      <Mic size={17} />
                    </button>

                    <button
                      type="button"
                      aria-label="Kirim pesan"
                      disabled={!ready}
                      onClick={() => send()}
                      className="bk-press flex shrink-0 items-center justify-center rounded-full border-none"
                      style={{
                        width: 36,
                        height: 36,
                        backgroundColor: ready ? C.ink : C.muted,
                        color: ready ? C.paper : C.soft,
                        transition: 'background-color 160ms ease',
                        zIndex: 1,
                      }}
                    >
                      <Send size={14.5} style={{marginLeft: 2}} />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 px-4 pb-[calc(6px+env(safe-area-inset-bottom))] md:pb-1.5">
              <BText variant="caption2" color={C.soft} style={{textAlign: 'center', opacity: 0.65, letterSpacing: '0.01em'}}>
                Bukan pengganti diagnosis medis
              </BText>
              {text.length > 1400 && (
                <BText variant="caption2" tabular color={C.soft}>
                  · {text.length}/2000
                </BText>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Kemampuan Asisten Modal */}
      {capsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Kemampuan ${assistantName}`}
          onClick={() => setCapsOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{backgroundColor: 'rgba(20, 18, 16, 0.36)', backdropFilter: 'blur(3px)'}}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bk-scroll w-full max-w-[440px] overflow-y-auto rounded-2xl border p-5"
            style={{
              maxHeight: '84dvh',
              backgroundColor: C.card,
              borderColor: C.line,
              boxShadow: '0 20px 48px -18px rgba(0, 0, 0, 0.28)',
            }}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <BText title variant="callout" weight={700} style={{display: 'block'}}>
                  Kemampuan {assistantName}
                </BText>
                <BText variant="caption1" color={C.soft} style={{display: 'block'}}>
                  Ketuk contoh untuk langsung mencoba
                </BText>
              </div>
              <button
                type="button"
                aria-label={`Tutup Kemampuan ${assistantName}`}
                onClick={() => setCapsOpen(false)}
                className="bk-press flex h-8 w-8 items-center justify-center rounded-lg border"
                style={{backgroundColor: C.paper, borderColor: C.line, color: C.ink}}
              >
                <X size={15} />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {CAPABILITIES.map(({title, desc, prompt, Icon}) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    setCapsOpen(false);
                    onSetSidebarOpen?.(false);
                    send(prompt);
                  }}
                  className="bk-press flex items-start gap-3 rounded-xl border p-3 text-left"
                  style={{backgroundColor: C.paper, borderColor: C.line}}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{backgroundColor: C.muted}}
                  >
                    <Icon size={15} color={C.ink} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <BText variant="caption1" weight={600} color={C.ink} style={{display: 'block'}}>
                      {title}
                    </BText>
                    <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 2, lineHeight: 1.4}}>
                      {desc}
                    </BText>
                    <BText variant="caption2" weight={600} color={C.ink} style={{display: 'block', marginTop: 4, opacity: 0.78}}>
                      Coba: “{prompt}”
                    </BText>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
