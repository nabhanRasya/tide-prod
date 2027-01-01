import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Droplets,
  Globe,
  HeartPulse,
  ImagePlus,
  Info,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldAlert,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import {compressChatImage} from '../lib/chatImage';
import {cleanAssistantOutput} from '../lib/groqHelpers';
import {Mascot} from './doodles';
import {HorizontalScrollFade, ShineBorder} from './magicui';
import {FadeIn, TypingDots} from './motion';
import {BText, C} from './theme';

const DANGER =
  /bunuh diri|ingin mati|pengen mati|mau mati|akhiri hidup|mengakhiri hidup|(menyakiti|sakiti|melukai|lukai) diri|self.?harm/i;

type StarterItem = {
  say: string;
  tint: string;
  ink: string;
  Icon: React.ComponentType<{size?: number; color?: string; strokeWidth?: number}>;
};

const STARTERS: StarterItem[] = [
  {
    say: 'Perutku kram dan lelah',
    tint: C.muted,
    ink: C.ink,
    Icon: HeartPulse,
  },
  {
    say: 'Kemarin aku mulai haid',
    tint: C.muted,
    ink: C.ink,
    Icon: Droplets,
  },
  {
    say: 'Cari info cara meredakan nyeri haid alami',
    tint: C.muted,
    ink: C.ink,
    Icon: Globe,
  },
  {
    say: 'Ubah tampilan ke mode gelap',
    tint: C.muted,
    ink: C.ink,
    Icon: Sliders,
  },
];

const QUICK = [
  'Perutku kram',
  'Hari ini minum 500 ml',
  'Tidurku 7 jam',
  'Aku lagi senang',
  'Haidku sudah selesai',
];

const CAPABILITIES = [
  {
    title: 'Auto-Catat Harian & Hidrasi',
    desc: 'Deteksi otomatis mood, gejala, tidur, energi, nyeri, dan air minum dari ceritamu.',
    prompt: 'Tidurku 7 jam, hari ini sudah minum 500 ml, dan perut agak kram',
    Icon: HeartPulse,
    tint: C.muted,
    ink: C.ink,
  },
  {
    title: 'Siklus & Kalender',
    desc: 'Tandai mulai/selesai haid dan pantau fase siklus serta prediksi masa subur.',
    prompt: 'Haidku mulai hari ini, catat ya',
    Icon: Droplets,
    tint: C.muted,
    ink: C.ink,
  },
  {
    title: 'Kontrol Penuh Aplikasi & Profil',
    desc: 'Ubah mode terang/gelap, pengingat, hingga bio & tujuan siklus.',
    prompt: 'Aktifkan pengingat minum air tiap 2 jam',
    Icon: Sliders,
    tint: C.muted,
    ink: C.ink,
  },
  {
    title: 'Riset Web dengan Sumber',
    desc: 'Cari informasi kesehatan menstruasi terkini lengkap dengan tautan sumber web.',
    prompt: 'Cari apakah teh chamomile membantu meredakan kram haid',
    Icon: Globe,
    tint: C.muted,
    ink: C.ink,
  },
  {
    title: 'Hapus Data Aman (Konfirmasi)',
    desc: 'Menghapus tanggal haid atau reset data selalu meminta persetujuanmu dulu.',
    prompt: 'Hapus catatan haid terakhirku',
    Icon: ShieldAlert,
    tint: C.muted,
    ink: C.ink,
  },
];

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
      padding: '10px 14px',
      borderRadius: 18,
      backgroundColor: mine ? C.berry : C.card,
      border: `1px solid ${mine ? C.berry : C.line}`,
      borderBottomRightRadius: mine ? 6 : 18,
      borderBottomLeftRadius: mine ? 18 : 6,
      boxShadow: mine
        ? '0 2px 6px rgba(31, 29, 26, 0.22)'
        : '0 1px 3px rgba(31, 29, 26, 0.05)',
      maxWidth: '100%',
      wordBreak: 'break-word',
    }}
  >
    {children}
  </div>
);

export function Curhat({
  name,
  phase = 'empty',
  cycleDay,
  messages,
  busy,
  error,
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
  onSend: (msg: string, image?: string) => void;
  onResetChat: () => void;
  onConfirmAction?: (actionId: string) => void;
  onCancelAction?: (actionId: string) => void;
}) {
  const assistantName = 'Binar';
  const isDefaultBinar = true;
  const [text, setText] = useState('');
  const [image, setImage] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [capsOpen, setCapsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [textareaOverflow, setTextareaOverflow] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);
  const voiceBaseRef = useRef('');

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as any;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const shown = messages.filter(
    (m) => !m.hidden && (m.role === 'tool' || Boolean(m.content) || Boolean(m.pendingAction)),
  );
  const danger = messages.some((m) => m.role === 'user' && DANGER.test(m.content || ''));
  const ready = (!!text.trim() || !!image) && !busy && !imageBusy;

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

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // ignore cleanup abort errors
      }
    };
  }, []);

  useEffect(() => {
    if (!capsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCapsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [capsOpen]);

  // Auto-resize composer textarea cleanly and avoid tiny scroll arrows on single lines
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(96, Math.max(24, el.scrollHeight));
    el.style.height = `${nextHeight}px`;
    setTextareaOverflow(el.scrollHeight > 96);
  }, [text]);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore stop errors
    }
    setListening(false);
  };

  const toggleVoice = () => {
    if (listening) {
      stopListening();
      return;
    }
    if (!speechSupported) {
      setVoiceHint('Input suara belum didukung browser ini. Gunakan Chrome/Safari atau dikte keyboard.');
      return;
    }
    setVoiceHint('');
    try {
      const w = window as any;
      const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
      const rec = new SpeechRec();
      rec.lang = 'id-ID';
      rec.interimResults = true;
      rec.continuous = false;
      voiceBaseRef.current = text.trim();

      rec.onresult = (ev: any) => {
        let finalSeg = '';
        let interimSeg = '';
        for (let i = 0; i < ev.results.length; i++) {
          const res = ev.results[i];
          const chunk = res[0]?.transcript || '';
          if (res.isFinal) finalSeg += chunk;
          else interimSeg += chunk;
        }
        const spoken = `${finalSeg}${interimSeg}`.trim();
        const prefix = voiceBaseRef.current;
        setText(prefix && spoken ? `${prefix} ${spoken}` : spoken || prefix);
      };

      rec.onerror = (ev: any) => {
        const errCode = ev?.error || '';
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          setVoiceHint('Izin mikrofon ditolak. Aktifkan izin mikrofon di browser.');
        } else if (errCode === 'no-speech') {
          setVoiceHint('Suara belum terdengar. Coba dekatkan ke mikrofon.');
        } else if (errCode !== 'aborted') {
          setVoiceHint('Input suara terputus. Coba ketuk mikrofon lagi.');
        }
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setVoiceHint('Tidak dapat memulai input suara di perangkat ini.');
      setListening(false);
    }
  };

  const send = (value = text) => {
    // Foto hanya ikut dikirim dari kolom ketik, bukan dari tombol contoh.
    const photo = value === text ? image : '';
    if ((value.trim() || photo) && !busy && !imageBusy) {
      if (listening) {
        try {
          recognitionRef.current?.abort?.();
        } catch {
          // ignore
        }
        setListening(false);
      }
      setVoiceHint('');
      onSend(value.trim() || 'Tolong jelaskan foto ini.', photo || undefined);
      setText('');
      if (photo) setImage('');
      if (textareaRef.current) {
        textareaRef.current.style.height = '22px';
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

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-[820px] flex-1 flex-col md:px-4 md:py-3 lg:max-w-[860px] lg:px-6 lg:py-4">
      <div
        className="flex min-h-0 flex-1 flex-col overflow-hidden bg-transparent md:rounded-[22px] md:border md:bg-[var(--c-card)] md:shadow-[0_10px_28px_-14px_rgba(31, 29, 26,0.14)] lg:rounded-[24px]"
        style={{
          borderColor: C.line,
        }}
      >
        {/* Desktop & Tablet Stationery Chat Header */}
        <div
          className="hidden shrink-0 items-center justify-between gap-4 border-b px-5 py-2.5 md:flex lg:px-6 lg:py-3"
          style={{
            borderColor: C.line,
            backgroundColor: C.card,
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex min-w-0 items-baseline gap-2.5">
              <BText title size={18} weight={700} style={{display: 'block'}}>
                {assistantName}
              </BText>
              <BText
                size={12.5}
                color={C.soft}
                weight={500}
                style={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {busy ? 'Menyiapkan balasan…' : 'Curhat · Jurnal · Kontrol Tide'}
              </BText>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {shown.length > 0 && !busy && (
              <button
                type="button"
                onClick={onResetChat}
                className="bk-press inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5"
                style={{
                  minHeight: 34,
                  border: `1px solid ${C.line}`,
                  backgroundColor: C.paper,
                  color: C.ink,
                }}
              >
                <RotateCcw size={13.5} color={C.soft} />
                <BText size={13} weight={600} color={C.ink}>
                  Baru
                </BText>
              </button>
            )}
          </div>
        </div>

        {/* Chat Area wrapper with floating top-left icon-only Info button */}
        <div className="relative flex min-h-0 flex-1 flex-col">
          <button
            type="button"
            onClick={() => setCapsOpen(true)}
            aria-label={`Kemampuan ${assistantName}`}
            title={`Kemampuan ${assistantName}`}
            className="bk-press absolute top-3 left-3 z-20 flex items-center justify-center rounded-full backdrop-blur-md"
            style={{
              width: 32,
              height: 32,
              backgroundColor: 'var(--c-card-glass)',
              border: `1px solid ${C.line}`,
              color: C.violet,
              boxShadow: '0 4px 12px -4px var(--c-drop-shadow)',
            }}
          >
            <Info size={16} color={C.violet} strokeWidth={2.2} />
          </button>

          {/* Scrollable Conversation Area */}
          <div
            className="bk-scroll flex-1 overflow-y-auto px-4 pt-12 pb-4 sm:px-6 sm:pt-12 sm:pb-5 md:bg-[var(--c-surface-muted)]"
            style={{minHeight: 0}}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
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
                  padding: '8px 0 12px',
                }}
              >
                <Mascot phase="empty" size={104} />

                <div style={{textAlign: 'center', maxWidth: 380, marginTop: 4}}>
                  <BText
                    title
                    size={24}
                    weight={700}
                    style={{display: 'block', textWrap: 'balance', letterSpacing: '-0.02em'}}
                  >
                    {name ? `Hai ${name}, aku ${assistantName}` : `Hai, aku ${assistantName}`}
                  </BText>
                </div>

                <div className="mt-4 grid w-full max-w-[540px] grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTERS.map((item) => {
                    const {say, tint, ink, Icon} = item;
                    return (
                      <button
                        key={say}
                        type="button"
                        onClick={() => send(say)}
                        className="bk-press group flex items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors"
                        style={{
                          backgroundColor: C.card,
                          border: `1px solid ${C.line}`,
                          boxShadow: '0 2px 6px rgba(31, 29, 26, 0.04)',
                          minHeight: 52,
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 10,
                            backgroundColor: tint,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={16} color={ink} strokeWidth={2.2} />
                        </span>
                        <span style={{flex: 1, minWidth: 0}}>
                          <BText size={13.5} weight={600} color={C.ink} style={{display: 'block', lineHeight: 1.35}}>
                            {say}
                          </BText>
                        </span>
                        <ArrowUpRight size={14} color={C.soft} style={{flexShrink: 0, opacity: 0.65}} />
                      </button>
                    );
                  })}
                </div>
              </FadeIn>
            ) : (
              <>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    margin: '2px 0 6px',
                  }}
                >
                  <div style={{flex: 1, height: 1, backgroundColor: C.line}} />
                  <BText size={12} color={C.soft}>
                    Obrolan hari ini · Tersimpan otomatis
                  </BText>
                  <div style={{flex: 1, height: 1, backgroundColor: C.line}} />
                </div>

                {shown.map((m, i) => {
                  if (m.role === 'tool') {
                    const ok = !String(m.content).startsWith('Gagal');
                    return (
                      <FadeIn key={i} scale={0.96} style={{maxWidth: 440}}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '7px 12px',
                            borderRadius: 13,
                            backgroundColor: ok ? C.mint : C.blush,
                            border: `1px solid ${ok ? `color-mix(in srgb, ${C.leaf} 27%, transparent)` : `color-mix(in srgb, ${C.berry} 27%, transparent)`}`,
                          }}
                        >
                          {ok ? (
                            <CheckCircle2 size={15} color={C.leaf} strokeWidth={2.4} style={{flexShrink: 0}} />
                          ) : (
                            <AlertTriangle size={15} color={C.berry} strokeWidth={2.4} style={{flexShrink: 0}} />
                          )}
                          <BText size={13.5} weight={700} color={ok ? C.leaf : C.berry} style={{flex: 1}}>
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
                      x={mine ? 12 : -12}
                      y={4}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: 8,
                        alignSelf: mine ? 'flex-end' : 'flex-start',
                        maxWidth: '88%',
                        marginBottom: lastInGroup ? 6 : 0,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: mine ? 'flex-end' : 'flex-start',
                          gap: 5,
                          minWidth: 0,
                        }}
                      >
                        {!!m.image && (
                          <img
                            src={m.image}
                            alt="Foto yang kamu kirim"
                            style={{maxWidth: 220, maxHeight: 220, borderRadius: 16, objectFit: 'cover', border: `1px solid ${C.line}`}}
                          />
                        )}
                        {!!m.content && (
                          <Bubble mine={mine}>
                            <p
                              style={{
                                margin: 0,
                                fontSize: 14.5,
                                lineHeight: 1.55,
                                fontWeight: 500,
                                color: mine ? C.onBerry : C.ink,
                                whiteSpace: 'pre-wrap',
                              }}
                            >
                              {mine ? m.content : cleanAssistantOutput(m.content) || m.content}
                            </p>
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
                                className="bk-press inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 no-underline"
                                style={{
                                  backgroundColor: C.card,
                                  border: `1px solid ${C.line}`,
                                  maxWidth: 230,
                                }}
                              >
                                <Globe size={12} color={C.violet} style={{flexShrink: 0}} />
                                <BText
                                  size={11.5}
                                  weight={600}
                                  color={C.ink}
                                  style={{
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {src.title}
                                </BText>
                                <BText size={11} color={C.soft} style={{flexShrink: 0}}>
                                  · {src.domain}
                                </BText>
                                <ArrowUpRight size={11} color={C.soft} style={{flexShrink: 0}} />
                              </a>
                            ))}
                          </div>
                        )}

                        {!mine && m.pendingAction && (
                          <div
                            style={{
                              padding: '10px 12px',
                              borderRadius: 16,
                              backgroundColor: C.card,
                              border: `1px solid ${m.pendingAction.status === 'pending' ? C.berry : C.line}`,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 8,
                              maxWidth: 320,
                            }}
                          >
                            <div style={{display: 'flex', alignItems: 'center', gap: 7}}>
                              <ShieldAlert
                                size={15}
                                color={m.pendingAction.status === 'confirmed' ? C.leaf : C.berry}
                                style={{flexShrink: 0}}
                              />
                              <BText size={13.5} weight={700} color={C.ink}>
                                {m.pendingAction.label}
                              </BText>
                            </div>
                            {m.pendingAction.status === 'pending' ? (
                              <div style={{display: 'flex', gap: 8}}>
                                <button
                                  type="button"
                                  onClick={() => onConfirmAction?.(m.pendingAction.id)}
                                  className="bk-press flex-1 rounded-xl border-none px-3 py-1.5"
                                  style={{
                                    minHeight: 34,
                                    backgroundColor: C.berry,
                                    color: C.onBerry,
                                    fontSize: 13,
                                    fontWeight: 700,
                                  }}
                                >
                                  Konfirmasi
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCancelAction?.(m.pendingAction.id)}
                                  className="bk-press flex-1 rounded-xl px-3 py-1.5"
                                  style={{
                                    minHeight: 34,
                                    backgroundColor: C.paper,
                                    border: `1px solid ${C.line}`,
                                    color: C.ink,
                                    fontSize: 13,
                                    fontWeight: 600,
                                  }}
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <BText
                                size={12.5}
                                weight={700}
                                color={m.pendingAction.status === 'confirmed' ? C.leaf : C.soft}
                              >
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
                            style={{color: copied ? C.leaf : C.soft}}
                          >
                            {copied ? <Check size={12} color={C.leaf} /> : <Copy size={12} color={C.soft} />}
                            <BText size={11.5} color={copied ? C.leaf : C.soft}>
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
                  margin: '8px 0',
                  padding: '12px 14px',
                  borderRadius: 16,
                  backgroundColor: C.sun,
                  border: `1px solid color-mix(in srgb, ${C.amberInk} 20%, transparent)`,
                  display: 'flex',
                  gap: 10,
                  alignItems: 'flex-start',
                }}
              >
                <AlertTriangle size={18} color={C.amberInk} style={{flexShrink: 0, marginTop: 2}} />
                <BText size={14} color={C.amberInk}>
                  Kamu tidak harus menanggung ini sendirian. Telepon <strong>119</strong> lalu tekan{' '}
                  <strong>8</strong> (konseling), atau <strong>112</strong> kalau sedang dalam bahaya.
                </BText>
              </div>
            )}

            {busy && (
              <FadeIn x={-12} y={4} style={{display: 'flex', alignItems: 'flex-end', gap: 8}}>
                <div style={{position: 'relative', display: 'inline-flex', borderRadius: 18}}>
                  <Bubble>
                    <div className="flex items-center gap-2 py-0.5">
                      <TypingDots color={C.berry} />
                      <BText size={13} color={C.soft}>
                        {assistantName} menyiapkan jawaban…
                      </BText>
                    </div>
                  </Bubble>
                  <ShineBorder borderWidth={1.5} duration={3} shineColor={[C.berry, C.violet]} />
                </div>
              </FadeIn>
            )}

            {!!error && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  margin: '4px auto 0',
                  padding: '8px 12px',
                  borderRadius: 12,
                  backgroundColor: C.blush,
                  border: `1px solid color-mix(in srgb, ${C.berry} 20%, transparent)`,
                  maxWidth: 460,
                }}
              >
                <AlertTriangle size={15} color={C.berry} style={{flexShrink: 0}} />
                <BText size={13} weight={600} color={C.berry}>
                  {error}
                </BText>
              </div>
            )}
            <div ref={endRef} />
          </div>
        </div>
        </div>

        {/* Bottom Docked Quick Prompts & Compact Voice Composer */}
        <div
          style={{
            flexShrink: 0,
            backgroundColor: C.card,
            borderTop: `1px solid ${C.line}`,
          }}
        >
          {shown.length > 0 && (
            <HorizontalScrollFade
              fadeColor={C.card}
              fadeWidth={28}
              contentClassName="flex items-center gap-1.5 px-4 pt-2 pb-0.5 sm:px-5"
            >
              {QUICK.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={busy}
                  onClick={() => send(q)}
                  className="bk-press shrink-0 rounded-full px-3 py-1"
                  style={{
                    minHeight: 30,
                    backgroundColor: C.paper,
                    border: `1px solid ${C.line}`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <BText size={12.5} weight={600} color={C.ink}>
                    {q}
                  </BText>
                </button>
              ))}
            </HorizontalScrollFade>
          )}

          {!!voiceHint && (
            <div className="mx-4 mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 sm:mx-5" style={{backgroundColor: C.line}}>
              <BText size={12} weight={600} color={C.violet}>
                {voiceHint}
              </BText>
              <button
                type="button"
                aria-label="Tutup info suara"
                onClick={() => setVoiceHint('')}
                className="bk-press border-none bg-transparent p-0.5"
                style={{color: C.violet}}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {(image || imageBusy) && (
            <div className="flex items-center gap-3 px-4 pt-2 sm:px-5">
              {image ? (
                <img src={image} alt="Pratinjau foto" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
              ) : (
                <div className="h-14 w-14 shrink-0 animate-pulse rounded-xl" style={{backgroundColor: C.muted}} />
              )}
              <p className="m-0 min-w-0 flex-1 text-[12px] leading-[1.45]" style={{color: C.soft}}>
                {imageBusy
                  ? 'Menyiapkan foto…'
                  : 'Foto dikirim ke layanan AI untuk dibaca. Hindari wajah, data identitas, dan foto area intim.'}
              </p>
              {image && (
                <button type="button" aria-label="Hapus foto" onClick={() => setImage('')} className="bk-press flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-none" style={{backgroundColor: C.muted, color: C.ink}}>
                  <X size={15} />
                </button>
              )}
            </div>
          )}

          <div className="px-3.5 py-2 sm:px-5">
            <div
              style={{
                display: 'flex',
                alignItems: text.includes('\n') || textareaOverflow ? 'flex-end' : 'center',
                gap: 8,
                borderRadius: 24,
                backgroundColor: C.paper,
                border: `1px solid ${listening ? C.berry : focused ? C.violet : C.line}`,
                padding: '5px 6px 5px 7px',
                transition: 'border-color 160ms ease',
              }}
            >
              <input ref={fileRef} type="file" accept="image/*" onChange={(e) => void pickImage(e)} style={{display: 'none'}} />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Lampirkan foto"
                disabled={busy || imageBusy}
                className="bk-press flex shrink-0 items-center justify-center rounded-full border-none"
                style={{width: 34, height: 34, backgroundColor: C.muted, color: C.ink}}
              >
                <ImagePlus size={16} />
              </button>

              <button
                type="button"
                onClick={toggleVoice}
                aria-label={listening ? 'Hentikan rekam suara' : 'Input suara'}
                aria-pressed={listening}
                disabled={busy}
                className={`bk-press flex shrink-0 items-center justify-center rounded-full border-none${listening ? ' bk-ping' : ''}`}
                style={{
                  width: 34,
                  height: 34,
                  backgroundColor: listening ? C.berry : C.muted,
                  color: listening ? C.onBerry : C.ink,
                }}
              >
                {listening ? <MicOff size={16} /> : <Mic size={16} />}
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={text}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChange={(e) => setText(e.target.value)}
                maxLength={2000}
                placeholder={listening ? 'Mendengarkan… silakan bicara' : `Cerita atau tanya ${assistantName}…`}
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
                  fontSize: 14.5,
                  lineHeight: 1.45,
                  color: C.ink,
                  outline: 'none',
                  minHeight: 24,
                  maxHeight: 96,
                  padding: '5px 4px',
                  margin: 0,
                  display: 'block',
                  overflowY: textareaOverflow ? 'auto' : 'hidden',
                  overflowX: 'hidden',
                  appearance: 'none',
                  WebkitAppearance: 'none',
                }}
              />

              <button
                type="button"
                aria-label="Kirim pesan"
                disabled={!ready}
                onClick={() => send()}
                className="bk-press flex shrink-0 items-center justify-center rounded-full border-none"
                style={{
                  width: 34,
                  height: 34,
                  backgroundColor: ready ? C.berry : C.line,
                  color: ready ? C.onBerry : C.soft,
                  transition: 'background-color 160ms ease',
                }}
              >
                <Send size={15} style={{marginLeft: 1}} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 px-4 pb-[calc(6px+env(safe-area-inset-bottom))] md:pb-1.5">
            <BText size={9.5} color={C.soft} style={{textAlign: 'center', opacity: 0.68, letterSpacing: '0.01em'}}>
              Bukan pengganti diagnosis medis
            </BText>
            {text.length > 1400 && (
              <BText size={9.5} tabular color={C.berry}>
                · {text.length}/2000
              </BText>
            )}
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
          style={{backgroundColor: 'rgba(31, 29, 26, 0.36)', backdropFilter: 'blur(4px)'}}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bk-scroll w-full max-w-[460px] overflow-y-auto rounded-[28px] p-5 sm:p-6"
            style={{
              maxHeight: '86dvh',
              backgroundColor: C.card,
              border: `1px solid ${C.line}`,
              boxShadow: '0 22px 54px -18px rgba(31, 29, 26, 0.32)',
            }}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <BText title size={20} weight={800} style={{display: 'block'}}>
                  Kemampuan {assistantName}
                </BText>
                <BText size={12.5} color={C.soft} style={{display: 'block'}}>
                  Ketuk contoh untuk langsung mencoba
                </BText>
              </div>
              <button
                type="button"
                aria-label={`Tutup Kemampuan ${assistantName}`}
                onClick={() => setCapsOpen(false)}
                className="bk-press flex h-9 w-9 items-center justify-center rounded-xl"
                style={{backgroundColor: C.paper, border: `1px solid ${C.line}`, color: C.ink}}
              >
                <X size={17} />
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {CAPABILITIES.map(({title, desc, prompt, Icon, tint, ink}) => (
                <button
                  key={title}
                  type="button"
                  onClick={() => {
                    setCapsOpen(false);
                    send(prompt);
                  }}
                  className="bk-press flex items-start gap-3 rounded-2xl p-3 text-left"
                  style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{backgroundColor: tint}}
                  >
                    <Icon size={17} color={ink} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <BText size={14} weight={700} color={C.ink} style={{display: 'block'}}>
                      {title}
                    </BText>
                    <BText size={12.5} color={C.soft} style={{display: 'block', marginTop: 2, lineHeight: 1.4}}>
                      {desc}
                    </BText>
                    <BText size={12} weight={700} color={C.berry} style={{display: 'block', marginTop: 5}}>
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
