import React, { useEffect, useMemo, useRef, useState } from 'react';
import { font } from './font';
import { Linking, Modal, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Mascot } from './doodles';
import { AppIcon } from './icons';
import { KeyboardAvoidingView } from './keyboard';
import { FadeIn, TypingDots } from './motion';
import { shareText } from './share';
import { BText, C, Glyph, RoughLine } from './theme';

const DANGER =
  /bunuh diri|ingin mati|pengen mati|mau mati|akhiri hidup|mengakhiri hidup|(menyakiti|sakiti|melukai|lukai) diri|self.?harm/i;

const STARTERS = [
  { say: 'Perutku kram dan lelah', get tint() { return C.muted; }, get ink() { return C.ink; }, icon: 'drop' },
  { say: 'Kemarin aku mulai haid', get tint() { return C.muted; }, get ink() { return C.ink; }, icon: 'plus' },
  { say: 'Cari info cara meredakan nyeri haid alami', get tint() { return C.muted; }, get ink() { return C.ink; }, icon: 'chat' },
  { say: 'Ubah tampilan ke mode gelap', get tint() { return C.muted; }, get ink() { return C.ink; }, icon: 'check' },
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
    icon: 'heart',
  },
  {
    title: 'Siklus & Kalender',
    desc: 'Tandai mulai/selesai haid dan pantau fase siklus serta prediksi masa subur.',
    prompt: 'Haidku mulai hari ini, catat ya',
    icon: 'droplet',
  },
  {
    title: 'Kontrol Penuh Aplikasi & Profil',
    desc: 'Ubah mode terang/gelap, pengingat, hingga bio & tujuan siklus.',
    prompt: 'Aktifkan pengingat minum air tiap 2 jam',
    icon: 'sliders',
  },
  {
    title: 'Riset Web dengan Sumber',
    desc: 'Cari informasi kesehatan menstruasi terkini lengkap dengan tautan sumber web.',
    prompt: 'Cari apakah teh chamomile membantu meredakan kram haid',
    icon: 'globe',
  },
  {
    title: 'Hapus Data Aman (Konfirmasi)',
    desc: 'Menghapus tanggal haid atau reset data selalu meminta persetujuanmu dulu.',
    prompt: 'Hapus catatan haid terakhirku',
    icon: 'shield-alert',
  },
];

function safeSourceLink(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return { href: u.toString(), domain: u.hostname.replace(/^www\./, '') };
  } catch {
    return null;
  }
}

function cleanAiBubble(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<(think|thinking|reasoning|analysis|tool_call|function_call|function[^>]*|scratchpad)>[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(?:think|thinking|reasoning|analysis|tool_call|function_call|scratchpad|function=[^>]*)>/gi, '')
    .replace(/```(?:json|tool|function|xml|yaml)?\s*[\s\S]*?```/gi, '')
    .replace(/\b(?:GROQ_API_KEY|GROQ_MODEL|GROQ_BASE_URL|TINYFISH_API_KEY)\b/g, 'pengaturan layanan')
    .replace(/`?(?:cari_web|catat_harian|mulai_haid|selesai_haid|atur_aplikasi|atur_profil|hapus_haid|reset_data)`?/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function Bubble({ mine, children }) {
  return (
    <View
      style={{
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 20,
        backgroundColor: mine ? C.berry : C.card,
        borderWidth: 1.5,
        borderColor: mine ? C.berry : C.line,
        borderBottomRightRadius: mine ? 5 : 18,
        borderBottomLeftRadius: mine ? 18 : 5,
        shadowColor: mine ? C.berryHover : C.shadow,
        shadowOpacity: 0.25,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 2 },
        elevation: 1,
      }}
    >
      {children}
    </View>
  );
}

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
}) {
  const assistantName = 'Binar';
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [capsOpen, setCapsOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('');
  const [quickEdges, setQuickEdges] = useState({ left: false, right: false });
  const quickMetricsRef = useRef({ x: 0, vw: 0, cw: 0 });
  const scrollRef = useRef(null);
  const copyTimerRef = useRef(null);
  const recognitionRef = useRef(null);
  const voiceBaseRef = useRef('');

  const updateQuickEdges = () => {
    const { x, vw, cw } = quickMetricsRef.current;
    const max = Math.max(0, cw - vw);
    const left = x > 4;
    const right = max - x > 4;
    setQuickEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  };

  const speechSupported = useMemo(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
    return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }, []);

  const shown = messages.filter(
    (m) => !m.hidden && (m.role === 'tool' || Boolean(m.content) || Boolean(m.pendingAction)),
  );
  const danger = messages.some((m) => m.role === 'user' && DANGER.test(m.content || ''));
  const ready = Boolean(text.trim()) && !busy;

  useEffect(() => {
    const t = setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 60);
    return () => clearTimeout(t);
  }, [shown.length, busy]);

  useEffect(() => () => {
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    try {
      recognitionRef.current?.abort?.();
    } catch {
      // ignore
    }
  }, []);

  const toggleVoice = () => {
    if (listening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    if (!speechSupported) {
      setVoiceHint(
        Platform.OS === 'web'
          ? 'Input suara belum didukung browser ini.'
          : 'Gunakan tombol mikrofon di keyboardmu untuk dikte suara.',
      );
      return;
    }
    setVoiceHint('');
    try {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SpeechRec();
      rec.lang = 'id-ID';
      rec.interimResults = true;
      rec.continuous = false;
      voiceBaseRef.current = text.trim();
      rec.onresult = (ev) => {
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
      rec.onerror = () => {
        setVoiceHint('Input suara terputus atau izin mikrofon ditolak.');
        setListening(false);
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setVoiceHint('Tidak dapat memulai input suara.');
      setListening(false);
    }
  };

  const send = (value = text) => {
    const trimmed = value.trim();
    if (!trimmed || busy) return;
    if (listening) {
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // ignore
      }
      setListening(false);
    }
    setVoiceHint('');
    onSend(trimmed);
    setText('');
  };

  const handleCopy = async (content, idx) => {
    try {
      await shareText(content);
      setCopiedIdx(idx);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      style={{ flex: 1 }}
    >
      <View style={{ flex: 1, position: 'relative' }}>
        <Pressable
          onPress={() => setCapsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={`Kemampuan ${assistantName}`}
          style={{
            position: 'absolute',
            top: 10,
            left: 12,
            zIndex: 20,
            width: 32,
            height: 32,
            borderRadius: 16,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: C.card,
            borderWidth: 1,
            borderColor: C.line,
            shadowColor: '#1C182B',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.1,
            shadowRadius: 6,
            elevation: 3,
          }}
        >
          <AppIcon name="info" size={16} color={C.violet} />
        </Pressable>

        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 12,
            paddingTop: 48,
            paddingBottom: 12,
            gap: 8,
            justifyContent: shown.length ? 'flex-end' : 'center',
          }}
        >
        {shown.length === 0 ? (
          <FadeIn style={{ alignItems: 'center', gap: 8, paddingVertical: 6 }}>
            <Mascot phase="empty" size={106} />
            <View style={{ alignItems: 'center', maxWidth: 320 }}>
              <BText title variant="title3" style={{ textAlign: 'center', letterSpacing: -0.4 }}>
                {name ? `Hai ${name}, aku ${assistantName}` : `Hai, aku ${assistantName}`}
              </BText>
            </View>

            <View style={{ width: '100%', gap: 8, marginTop: 8 }}>
              {STARTERS.map((item) => (
                <Pressable
                  key={item.say}
                  onPress={() => send(item.say)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    backgroundColor: C.card,
                    borderWidth: 1,
                    borderColor: C.line,
                    borderRadius: 16,
                    paddingHorizontal: 12,
                    paddingVertical: 12,
                  }}
                >
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 12,
                      backgroundColor: item.tint,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Glyph name={item.icon} size={15} color={item.ink} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BText variant="footnote" weight={600} color={C.ink}>{item.say}</BText>
                  </View>
                  <Glyph name="next" size={14} color={C.soft} />
                </Pressable>
              ))}
            </View>
          </FadeIn>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 4 }}>
              <RoughLine style={{ flex: 1 }} />
              <BText variant="caption1" color={C.soft}>Obrolan hari ini · Tersimpan otomatis</BText>
              <RoughLine style={{ flex: 1 }} />
            </View>

            {shown.map((m, i) => {
              if (m.role === 'tool') {
                const ok = !String(m.content).startsWith('Gagal');
                return (
                  <FadeIn key={i} scale={0.96} style={{ alignSelf: 'flex-start', maxWidth: '92%' }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        paddingVertical: 8,
                        paddingHorizontal: 12,
                        borderRadius: 12,
                        backgroundColor: ok ? C.mint : C.blush,
                        borderWidth: 1,
                        borderColor: ok ? `${C.leaf}44` : `${C.berry}44`,
                      }}
                    >
                      <Glyph name={ok ? 'check' : 'alert'} size={15} color={ok ? C.leaf : C.berry} />
                      <BText variant="footnote" weight={700} color={ok ? C.leaf : C.berry} style={{ flexShrink: 1 }}>
                        {ok ? `Tersimpan: ${m.content}` : m.content}
                      </BText>
                    </View>
                  </FadeIn>
                );
              }

              const mine = m.role === 'user';
              const lastInGroup = shown[i + 1]?.role !== m.role;
              const copied = copiedIdx === i;
              const validSources = Array.isArray(m.sources)
                ? m.sources
                    .map((s) => {
                      const safe = safeSourceLink(s?.url);
                      if (!safe) return null;
                      return { title: String(s?.title || safe.domain), ...safe };
                    })
                    .filter(Boolean)
                : [];

              return (
                <FadeIn
                  key={i}
                  x={mine ? 12 : -12}
                  y={4}
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    marginBottom: lastInGroup ? 6 : 0,
                    alignItems: mine ? 'flex-end' : 'flex-start',
                    gap: 4,
                  }}
                >
                  {!!m.content && (
                    <Bubble mine={mine}>
                      <BText variant="footnote" weight={600} color={mine ? '#FFFFFF' : C.ink}>
                        {mine ? m.content : cleanAiBubble(m.content) || m.content}
                      </BText>
                    </Bubble>
                  )}

                  {!mine && validSources.length > 0 && (
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {validSources.map((src) => (
                        <Pressable
                          key={src.href}
                          onPress={() => void Linking.openURL(src.href).catch(() => {})}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            backgroundColor: C.card,
                            borderWidth: 1,
                            borderColor: C.line,
                            borderRadius: 999,
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            maxWidth: 220,
                          }}
                        >
                          <AppIcon name="globe" size={12} color={C.violet} />
                          <BText variant="caption2" weight={600} color={C.ink} numberOfLines={1} style={{ flexShrink: 1 }}>
                            {src.title}
                          </BText>
                          <BText variant="caption2" color={C.soft}>· {src.domain}</BText>
                        </Pressable>
                      ))}
                    </View>
                  )}

                  {!mine && m.pendingAction && (
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 12,
                        borderRadius: 16,
                        backgroundColor: C.card,
                        borderWidth: 1,
                        borderColor: m.pendingAction.status === 'pending' ? C.berry : C.line,
                        gap: 8,
                        maxWidth: 300,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <AppIcon
                          name="shield-alert"
                          size={15}
                          color={m.pendingAction.status === 'confirmed' ? C.leaf : C.berry}
                        />
                        <BText variant="footnote" weight={700} color={C.ink} style={{ flex: 1 }}>
                          {m.pendingAction.label}
                        </BText>
                      </View>
                      {m.pendingAction.status === 'pending' ? (
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <Pressable
                            onPress={() => onConfirmAction?.(m.pendingAction.id)}
                            style={{
                              flex: 1,
                              minHeight: 34,
                              borderRadius: 12,
                              backgroundColor: C.berry,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <BText variant="caption1" weight={700} color="#FFFFFF">Konfirmasi</BText>
                          </Pressable>
                          <Pressable
                            onPress={() => onCancelAction?.(m.pendingAction.id)}
                            style={{
                              flex: 1,
                              minHeight: 34,
                              borderRadius: 12,
                              backgroundColor: C.paper,
                              borderWidth: 1,
                              borderColor: C.line,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <BText variant="caption1" weight={600} color={C.ink}>Batal</BText>
                          </Pressable>
                        </View>
                      ) : (
                        <BText
                          variant="caption1"
                          weight={700}
                          color={m.pendingAction.status === 'confirmed' ? C.leaf : C.soft}
                        >
                          {m.pendingAction.status === 'confirmed'
                            ? 'Terkonfirmasi & dijalankan'
                            : 'Dibatalkan'}
                        </BText>
                      )}
                    </View>
                  )}

                  {!mine && lastInGroup && !!m.content && (
                    <Pressable
                      onPress={() => void handleCopy(String(m.content || ''), i)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4, paddingVertical: 2 }}
                    >
                      <Glyph name={copied ? 'check' : 'copy'} size={12} color={copied ? C.leaf : C.soft} />
                      <BText variant="caption2" color={copied ? C.leaf : C.soft}>
                        {copied ? 'Dibagikan' : 'Bagikan'}
                      </BText>
                    </Pressable>
                  )}
                </FadeIn>
              );
            })}
          </>
        )}

        {danger && (
          <View
            style={{
              marginVertical: 6,
              padding: 12,
              borderRadius: 16,
              backgroundColor: C.sun,
              borderWidth: 1,
              borderColor: `${C.amberInk}33`,
              flexDirection: 'row',
              gap: 12,
              alignItems: 'flex-start',
            }}
          >
            <Glyph name="alert" size={18} color={C.amberInk} />
            <BText variant="footnote" color={C.amberInk} style={{ flex: 1 }}>
              Kamu tidak harus menanggung ini sendirian. Telepon 119 lalu tekan 8 (konseling), atau 112 kalau sedang dalam bahaya.
            </BText>
          </View>
        )}

        {busy && (
          <FadeIn x={-12} y={4} style={{ alignSelf: 'flex-start' }}>
            <Bubble>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TypingDots color={C.berry} />
                <BText variant="caption1" color={C.soft}>{assistantName} menyiapkan jawaban…</BText>
              </View>
            </Bubble>
          </FadeIn>
        )}

        {!!error && (
          <View style={{ backgroundColor: C.blush, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, marginTop: 4 }}>
            <BText variant="footnote" color={C.berry} style={{ textAlign: 'center' }}>{error}</BText>
          </View>
        )}
      </ScrollView>
      </View>

      {/* Bottom Docked Quick Prompts & Compact Voice Composer */}
      <View style={{ borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card }}>
        {shown.length > 0 && (
          <View style={{ position: 'relative' }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onLayout={(e) => {
                quickMetricsRef.current.vw = e.nativeEvent.layout.width;
                updateQuickEdges();
              }}
              onContentSizeChange={(cw) => {
                quickMetricsRef.current.cw = cw;
                updateQuickEdges();
              }}
              onScroll={(e) => {
                quickMetricsRef.current.x = e.nativeEvent.contentOffset.x;
                updateQuickEdges();
              }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 2, gap: 6, alignItems: 'center' }}
            >
              {QUICK.map((q) => (
                <Pressable
                  key={q}
                  disabled={busy}
                  onPress={() => send(q)}
                  style={{
                    backgroundColor: C.paper,
                    borderWidth: 1,
                    borderColor: C.line,
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                  }}
                >
                  <BText variant="caption1" weight={600} color={C.ink}>{q}</BText>
                </Pressable>
              ))}
              {onResetChat && !busy && (
                <Pressable
                  onPress={onResetChat}
                  style={{
                    backgroundColor: C.lilac,
                    borderRadius: 999,
                    paddingHorizontal: 12,
                    paddingVertical: 4,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Glyph name="renew" size={12} color={C.violet} />
                  <BText variant="caption1" weight={700} color={C.violet}>Baru</BText>
                </Pressable>
              )}
            </ScrollView>
            {quickEdges.left && (
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 22, flexDirection: 'row' }}
              >
                <View style={{ width: 10, backgroundColor: C.card, opacity: 0.94 }} />
                <View style={{ width: 7, backgroundColor: C.card, opacity: 0.65 }} />
                <View style={{ width: 5, backgroundColor: C.card, opacity: 0.25 }} />
              </View>
            )}
            {quickEdges.right && (
              <View
                pointerEvents="none"
                style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 22, flexDirection: 'row' }}
              >
                <View style={{ width: 5, backgroundColor: C.card, opacity: 0.25 }} />
                <View style={{ width: 7, backgroundColor: C.card, opacity: 0.65 }} />
                <View style={{ width: 10, backgroundColor: C.card, opacity: 0.94 }} />
              </View>
            )}
          </View>
        )}

        {!!voiceHint && (
          <View
            style={{
              marginHorizontal: 12,
              marginTop: 6,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 12,
              backgroundColor: C.lilac,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <BText variant="caption1" weight={600} color={C.violet} style={{ flex: 1 }}>{voiceHint}</BText>
            <Pressable onPress={() => setVoiceHint('')} hitSlop={8}>
              <AppIcon name="x" size={13} color={C.violet} />
            </Pressable>
          </View>
        )}

        <View style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              gap: 6,
              borderRadius: 24,
              backgroundColor: C.paper,
              borderWidth: 1,
              borderColor: listening ? C.berry : focused ? C.violet : C.line,
              paddingHorizontal: 6,
              paddingVertical: 6,
            }}
          >
            <Pressable
              onPress={toggleVoice}
              accessibilityRole="button"
              accessibilityLabel={listening ? 'Hentikan rekam suara' : 'Input suara'}
              style={{
                width: 34,
                height: 34,
                borderRadius: 16,
                backgroundColor: listening ? C.berry : C.muted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name={listening ? 'mic-off' : 'mic'} size={16} color={listening ? '#FFFFFF' : C.ink} />
            </Pressable>

            <TextInput
              multiline
              maxLength={2000}
              value={text}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChangeText={setText}
              placeholder={listening ? 'Mendengarkan…' : `Cerita atau tanya ${assistantName}…`}
              placeholderTextColor={C.soft}
              style={{
                flex: 1,
                fontSize: 14.5,
                ...font(600),
                color: C.ink,
                minHeight: 22,
                maxHeight: 96,
                paddingVertical: 6,
                paddingHorizontal: 4,
              }}
            />

            <Pressable
              disabled={!ready}
              onPress={() => send()}
              accessibilityRole="button"
              accessibilityLabel="Kirim pesan"
              style={{
                width: 34,
                height: 34,
                borderRadius: 16,
                backgroundColor: ready ? C.berry : C.line,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="send" size={15} color={ready ? '#FFFFFF' : C.soft} />
            </Pressable>
          </View>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'center', paddingBottom: 8, gap: 6 }}>
          <BText variant="caption2" color={C.soft} style={{ opacity: 0.68 }}>Bukan pengganti diagnosis medis</BText>
          {text.length > 1400 && (
            <BText variant="caption2" tabular color={C.berry}>{text.length}/2000</BText>
          )}
        </View>
      </View>

      {/* Kemampuan Binar Modal */}
      <Modal visible={capsOpen} transparent animationType="fade" onRequestClose={() => setCapsOpen(false)}>
        <Pressable
          onPress={() => setCapsOpen(false)}
          style={{
            flex: 1,
            backgroundColor: 'rgba(30, 18, 48, 0.36)',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: C.card,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: C.line,
              padding: 16,
              maxHeight: '84%',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <View>
                <BText title variant="body" weight={800}>Kemampuan {assistantName}</BText>
                <BText variant="caption1" color={C.soft}>Ketuk contoh untuk langsung mencoba</BText>
              </View>
              <Pressable
                onPress={() => setCapsOpen(false)}
                accessibilityLabel={`Tutup Kemampuan ${assistantName}`}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 12,
                  backgroundColor: C.paper,
                  borderWidth: 1,
                  borderColor: C.line,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="x" size={16} color={C.ink} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ gap: 12 }}>
              {CAPABILITIES.map((cap) => (
                <Pressable
                  key={cap.title}
                  onPress={() => {
                    setCapsOpen(false);
                    send(cap.prompt);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: 12,
                    padding: 12,
                    borderRadius: 16,
                    backgroundColor: C.paper,
                    borderWidth: 1,
                    borderColor: C.line,
                  }}
                >
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 12,
                      backgroundColor: C.muted,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <AppIcon name={cap.icon} size={16} color={C.ink} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BText variant="footnote" weight={700} color={C.ink}>{cap.title}</BText>
                    <BText variant="caption1" color={C.soft} style={{ marginTop: 2 }}>{cap.desc}</BText>
                    <BText variant="caption1" weight={700} color={C.berry} style={{ marginTop: 4 }}>
                      Coba: “{cap.prompt}”
                    </BText>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}
