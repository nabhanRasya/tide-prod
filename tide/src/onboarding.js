import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  View,
} from 'react-native';
import { Logo, Mascot } from './doodles';
import { AppIcon } from './icons';
import { LiveSticker } from './stickers';
import { BText, C } from './theme';

const SLIDES = [
  {
    id: 'welcome',
    kicker: 'Selamat datang',
    title: 'Kenali ritme tubuhmu',
    body: 'Pantau haid, mood, dan keseharian dalam satu ruang yang tenang.',
    phase: 'empty',
    tint: '#FFE3EF',
    accent: '#D83F87',
  },
  {
    id: 'cycle',
    kicker: 'Siklus & kalender',
    title: 'Prediksi akurat setiap bulan',
    body: 'Tandai hari pertama haid untuk melihat fase, ovulasi, dan masa subur.',
    phase: 'haid',
    tint: '#FFF1DC',
    accent: '#D83F87',
  },
  {
    id: 'daily',
    kicker: 'Tubuh & hidrasi',
    title: 'Catatan harian lebih ringan',
    body: 'Target air minum menyesuaikan fase, lengkap dengan tidur dan energi.',
    phase: 'folikular',
    tint: '#FFE8F2',
    accent: '#D83F87',
  },
  {
    id: 'luna',
    kicker: 'Binar & privasi',
    title: 'Curhat ke Binar, aman selalu',
    body: 'Ceritamu otomatis masuk ke jurnal, didukung riset web dan kunci PIN opsional.',
    phase: 'empty',
    tint: '#E7F5EF',
    accent: '#255D4B',
  },
];

const CYCLE_PHASES = [
  { label: 'Haid', days: '1–5', color: '#FF6B98', bg: '#FFE4EE' },
  { label: 'Folikular', days: '6–12', color: '#38A882', bg: '#E4F4EE' },
  { label: 'Subur', days: '13–17', color: '#E0A11B', bg: '#FFF4DC' },
  { label: 'Luteal', days: '18–28', color: '#D86BC0', bg: '#FCE8F6' },
];

export function Onboarding({ initialMode = 'light', onDone }) {
  const [step, setStep] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slideX = useRef(new Animated.Value(0)).current;
  const stepRef = useRef(0);
  stepRef.current = step;

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  useEffect(() => {
    fade.setValue(0);
    slideX.setValue(18);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.spring(slideX, { toValue: 0, friction: 8, tension: 80, useNativeDriver: true }),
    ]).start();
  }, [step, fade, slideX]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 18 && Math.abs(gs.dx) > Math.abs(gs.dy),
      onPanResponderRelease: (_, gs) => {
        if (gs.dx <= -48 && stepRef.current < SLIDES.length - 1) {
          setStep((s) => Math.min(SLIDES.length - 1, s + 1));
        } else if (gs.dx >= 48 && stepRef.current > 0) {
          setStep((s) => Math.max(0, s - 1));
        }
      },
    }),
  ).current;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar barStyle={initialMode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={C.paper} />

      {/* Top header */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 18,
          paddingTop: 10,
          paddingBottom: 6,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Logo size={30} />
          <BText title size={22} weight={800} color={C.berry}>Tide</BText>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BText size={13} weight={700} color={C.soft} tabular>
            {step + 1} / {SLIDES.length}
          </BText>
          {!isLast && (
            <Pressable onPress={onDone} hitSlop={10} style={{ paddingHorizontal: 6, paddingVertical: 6 }}>
              <BText size={13.5} weight={700} color={C.soft}>Lewati</BText>
            </Pressable>
          )}
        </View>
      </View>

      {/* Main guided slide card */}
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 18,
          paddingVertical: 12,
        }}
      >
        <View
          {...panResponder.panHandlers}
          style={{
            borderRadius: 30,
            backgroundColor: C.card,
            borderWidth: 1,
            borderColor: C.line,
            overflow: 'hidden',
            shadowColor: '#F76FC0',
            shadowOpacity: 0.16,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 10 },
            elevation: 4,
          }}
        >
          {/* Progress bar */}
          <View style={{ height: 3, backgroundColor: C.line, width: '100%' }}>
            <View
              style={{
                height: '100%',
                width: `${((step + 1) / SLIDES.length) * 100}%`,
                backgroundColor: '#F76FC0',
              }}
            />
          </View>

          <Animated.View
            style={{
              alignItems: 'center',
              paddingHorizontal: 22,
              paddingVertical: 28,
              minHeight: 332,
              justifyContent: 'center',
              opacity: fade,
              transform: [{ translateX: slideX }],
            }}
          >
            <View
              pointerEvents="none"
              style={{
                width: 140,
                height: 140,
                borderRadius: 70,
                backgroundColor: slide.tint,
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 18,
              }}
            >
              <Mascot phase={slide.phase} size={114} animate={false} />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <AppIcon name="sun" size={13} color={slide.accent} />
              <BText size={12.5} weight={700} color={slide.accent}>
                {slide.kicker}
              </BText>
            </View>

            <BText title size={24} weight={800} style={{ textAlign: 'center', lineHeight: 30 }}>
              {slide.title}
            </BText>
            <BText
              size={14.5}
              color={C.soft}
              style={{ textAlign: 'center', marginTop: 10, lineHeight: 22, maxWidth: 300 }}
            >
              {slide.body}
            </BText>

            {slide.id === 'welcome' && (
              <View
                style={{
                  width: '100%',
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginTop: 22,
                  paddingTop: 16,
                  borderTopWidth: 1,
                  borderTopColor: C.line,
                  gap: 6,
                }}
              >
                {[
                  { label: 'Prediksi', sub: 'Siklus & subur' },
                  { label: 'Harian', sub: 'Mood & air' },
                  { label: 'Privat', sub: 'Aman di perangkat' },
                ].map((item) => (
                  <View key={item.label} style={{ flex: 1, alignItems: 'center' }}>
                    <BText size={13} weight={700} color={C.ink}>{item.label}</BText>
                    <BText size={11.5} color={C.soft} style={{ textAlign: 'center', marginTop: 2 }}>
                      {item.sub}
                    </BText>
                  </View>
                ))}
              </View>
            )}

            {slide.id === 'cycle' && (
              <View style={{ width: '100%', flexDirection: 'row', gap: 6, marginTop: 22 }}>
                {CYCLE_PHASES.map((p) => (
                  <View
                    key={p.label}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingVertical: 9,
                      paddingHorizontal: 4,
                      borderRadius: 14,
                      backgroundColor: p.bg,
                      borderWidth: 1,
                      borderColor: `${p.color}33`,
                      gap: 3,
                    }}
                  >
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: p.color }} />
                    <BText size={11.5} weight={700} color={C.ink}>{p.label}</BText>
                    <BText size={10.5} color={C.soft} tabular>Hr {p.days}</BText>
                  </View>
                ))}
              </View>
            )}

            {slide.id === 'daily' && (
              <View style={{ width: '100%', flexDirection: 'row', gap: 8, marginTop: 22 }}>
                {[
                  { icon: 'droplet', label: 'Hidrasi per fase', bg: '#E8EFFA', ink: '#1E5288' },
                  { icon: 'moon', label: 'Tidur, energi & nyeri', bg: '#FCE8F6', ink: '#B84273' },
                ].map((item) => (
                  <View
                    key={item.label}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 10,
                      borderRadius: 14,
                      backgroundColor: C.paper,
                      borderWidth: 1,
                      borderColor: C.line,
                    }}
                  >
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 9,
                        backgroundColor: item.bg,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <AppIcon name={item.icon} size={15} color={item.ink} />
                    </View>
                    <BText size={12} weight={700} color={C.ink} style={{ flex: 1 }}>
                      {item.label}
                    </BText>
                  </View>
                ))}
              </View>
            )}

            {slide.id === 'luna' && (
              <View style={{ width: '100%', alignItems: 'center', gap: 12, marginTop: 20 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 14 }}>
                  <LiveSticker id="tetes" size={36} />
                  <LiveSticker id="teh" size={40} />
                  <LiveSticker id="hati" size={36} />
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: C.paper,
                    borderWidth: 1,
                    borderColor: C.line,
                  }}
                >
                  <AppIcon name="lock" size={14} color="#255D4B" />
                  <BText size={12} weight={600} color={C.ink}>
                    Privasi terjaga · PIN & cadangan
                  </BText>
                </View>
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>

      {/* Bottom pagination & action controls */}
      <View style={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {SLIDES.map((s, idx) => {
            const active = idx === step;
            return (
              <Pressable
                key={s.id}
                onPress={() => setStep(idx)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{
                  width: active ? 26 : 8,
                  height: 8,
                  borderRadius: 99,
                  backgroundColor: active ? '#E04A95' : C.line,
                }}
              />
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          {step > 0 && (
            <Pressable
              onPress={() => setStep((s) => Math.max(0, s - 1))}
              accessibilityRole="button"
              accessibilityLabel="Slide sebelumnya"
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: C.line,
                backgroundColor: C.card,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="arrow-left" size={19} color={C.ink} />
            </Pressable>
          )}
          <Pressable
            onPress={() => (isLast ? onDone() : setStep((s) => s + 1))}
            accessibilityRole="button"
            style={{
              flex: 1,
              minHeight: 48,
              borderRadius: 16,
              backgroundColor: '#E04A95',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <BText size={15.5} weight={700} color="#FFFFFF">
              {isLast ? 'Mulai sekarang' : 'Lanjut'}
            </BText>
            <AppIcon name="arrow-right" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
