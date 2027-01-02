import React, { useCallback, useEffect, useRef, useState } from 'react';
import { font } from './font';
import {
  Animated,
  PanResponder,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { fromDay, todayStr, toDay } from './cycle';
import { Mascot, MascotArt, TideLogo } from './doodles';
import { AppIcon } from './icons';
import { Ambient, BText, Box, C, Chip, RoughLine } from './theme';

const INTRO_SLIDES = [
  {
    id: 'welcome',
    title: 'Kenali ritme\ntubuhmu.',
    body: 'Catat siklus haid, keluhan harian, dan perkiraan masa subur dengan tenang.',
    stageBg: '#E8F5EF',
    darkStageBg: '#1A312C',
  },
  {
    id: 'binar',
    title: 'Tanya Binar\nkapan saja.',
    body: 'Ceritakan keluhanmu atau kirim foto label obat untuk penjelasan yang mudah dipahami.',
    stageBg: '#EAF2FA',
    darkStageBg: '#1E2940',
  },
  {
    id: 'privacy',
    title: 'Semua tetap\nprivat di sini.',
    body: 'Catatanmu tersimpan langsung di perangkat sendiri dan bisa dikunci dengan PIN.',
    stageBg: '#FCE8F0',
    darkStageBg: '#3B2231',
  },
];

const GOAL_CARDS = [
  {
    id: 'pantau',
    title: 'Pantau rutin',
    desc: 'Tahu jadwal haid dan fase bulananmu dengan rapi.',
    focusLine: 'Jadwal haid · Kalender fase · Pengingat lembut',
    badgePrimary: '#E1F5ED',
    badgeSecondary: '#36B889',
    selectedBorder: '#28634F',
    selectedBgKey: 'heroFolikular',
  },
  {
    id: 'hamil',
    title: 'Program hamil (TTC)',
    desc: 'Fokus masa subur, ovulasi, dan pencatatan suhu BBT.',
    focusLine: 'Masa subur · Suhu basal (BBT) · Cairan serviks',
    badgePrimary: '#FDE8F1',
    badgeSecondary: '#EE6C9C',
    selectedBorder: '#D45787',
    selectedBgKey: 'heroHaid',
  },
  {
    id: 'sehat',
    title: 'Jaga kesehatan',
    desc: 'Pahami pola mood, tidur, hidrasi, dan keluhan harian.',
    focusLine: 'Mood & energi · Pola tidur · Hidrasi harian',
    badgePrimary: '#EFEAFB',
    badgeSecondary: '#7B61E8',
    selectedBorder: '#6247C9',
    selectedBgKey: 'heroLuteal',
  },
  {
    id: 'hormon',
    title: 'Keseimbangan hormon',
    desc: 'Amati keteraturan siklus dan gejala PMS tiap bulan.',
    focusLine: 'Keteraturan siklus · Gejala PMS · Tren bulanan',
    badgePrimary: '#FFF3DA',
    badgeSecondary: '#E7A538',
    selectedBorder: '#B97827',
    selectedBgKey: 'heroSubur',
  },
];

function GoalEmblem({ card, active, isDark }) {
  return (
    <View
      style={{
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: active ? C.card : (C[card.selectedBgKey] || C.muted),
        alignItems: 'center',
        justifyContent: 'center',
        ...(active
          ? {
              shadowColor: '#1C182B',
              shadowOpacity: 0.1,
              shadowRadius: 8,
              shadowOffset: { width: 0, height: 3 },
              elevation: 2,
            }
          : {}),
      }}
    >
      <Svg width={26} height={26} viewBox="0 0 28 28" fill="none">
        {card.id === 'pantau' && (
          <G>
            <Rect x={4} y={6} width={20} height={17} rx={5.5} fill={card.badgeSecondary} fillOpacity={0.18} />
            <Rect x={4} y={6} width={20} height={6} rx={3} fill={card.badgeSecondary} />
            <Circle cx={9.5} cy={17} r={2} fill={card.badgeSecondary} />
            <Circle cx={14.5} cy={17} r={2} fill={card.badgeSecondary} fillOpacity={0.5} />
            <Circle cx={19.5} cy={17} r={2} fill={card.badgeSecondary} fillOpacity={0.3} />
          </G>
        )}
        {card.id === 'hamil' && (
          <G>
            <Circle cx={14} cy={14} r={9.5} fill={card.badgeSecondary} fillOpacity={0.18} />
            <Circle cx={14} cy={14} r={5} fill={card.badgeSecondary} />
            <Circle cx={20.5} cy={7.5} r={2.8} fill="#FFAB4A" />
            <Circle cx={14} cy={14} r={1.8} fill="#FFFFFF" />
          </G>
        )}
        {card.id === 'sehat' && (
          <G>
            <Path
              d="M14 4.5C16.8 9.2 21 12.6 21 17.2C21 21 17.9 23.8 14 23.8C10.1 23.8 7 21 7 17.2C7 12.6 11.2 9.2 14 4.5Z"
              fill={card.badgeSecondary}
              fillOpacity={0.24}
            />
            <Path
              d="M14 7.8C15.9 11.1 18.6 13.5 18.6 16.8C18.6 19.4 16.6 21.3 14 21.3C11.4 21.3 9.4 19.4 9.4 16.8C9.4 13.5 12.1 11.1 14 7.8Z"
              fill={card.badgeSecondary}
            />
            <Circle cx={12.2} cy={16.2} r={1.4} fill="#FFFFFF" fillOpacity={0.85} />
          </G>
        )}
        {card.id === 'hormon' && (
          <G>
            <Circle cx={14} cy={14} r={9.5} fill={card.badgeSecondary} fillOpacity={0.18} />
            <Path
              d="M5.5 15.5C8 15.5 8.8 10.5 11.8 10.5C14.8 10.5 14.5 18 17.5 18C20.1 18 20.8 13.2 22.8 13.2"
              stroke={card.badgeSecondary}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
            <Circle cx={11.8} cy={10.5} r={2.2} fill={card.badgeSecondary} />
            <Circle cx={17.5} cy={18} r={2.2} fill={card.badgeSecondary} />
          </G>
        )}
      </Svg>
    </View>
  );
}

const ART_INK = '#2D243B';

const star = (r) =>
  `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`;

const ArtChip = ({ w, text, dot }) => (
  <G>
    <Rect x={-w / 2} y={-8} width={w} height={22} rx={11} fill="#3B2A7A" opacity={0.08} />
    <Rect x={-w / 2} y={-11} width={w} height={22} rx={11} fill="#FFFFFF" />
    <Circle cx={-w / 2 + 12} cy={0} r={4} fill={dot} />
    <SvgText x={-w / 2 + 21} y={3.8} fontSize={10.5} {...font(700)} fill={ART_INK}>
      {text}
    </SvgText>
  </G>
);

// Sama dengan ilustrasi web (src/components/EntryIllustrations.tsx), tanpa animasi.
function OnboardingStageArtwork({ step }) {
  const slide = Math.min(step, 2);
  const tint = ['#32C48F', '#3EA6F4', '#F76FC0'][slide];
  const url = (name) => `url(#ob-${name})`;
  const INK = ART_INK;

  return (
    <Svg viewBox="0 0 360 260" preserveAspectRatio="xMidYMax meet" width="100%" height="100%">
      <Defs>
        {[
          ['coral', '#FF6B7A', '#FFB3A8'],
          ['amber', '#FFAE1F', '#FFDF7E'],
          ['mint', '#32C48F', '#A8EBC9'],
          ['rose', '#F76FC0', '#FFB8CF'],
          ['indigo', '#6674D6', '#C2CAF8'],
          ['sky', '#3EA6F4', '#AEDCF9'],
        ].map(([name, from, to]) => (
          <RadialGradient key={name} id={`ob-${name}`} cx="35%" cy="28%" r="75%">
            <Stop offset="0.08" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </RadialGradient>
        ))}
        <RadialGradient id="ob-halo">
          <Stop offset="0.25" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      {/* Latar: pendar, awan, kilau, dan dua lapis bukit sampai ke tepi panggung */}
      <Circle cx={180} cy={118} r={150} fill={url('halo')} />
      <G fill="#FFFFFF">
        <Path d="M22 58 q2 -15 18 -13 q6 -13 22 -8 q12 3 12 15 q12 1 11 10 H20 z" opacity={0.75} />
        <Path d="M262 30 q2 -11 13 -10 q5 -10 16 -6 q9 2 9 11 q9 1 8 8 H261 z" opacity={0.6} />
        {[[128, 22, 7], [336, 96, 6], [24, 128, 5], [236, 214, 5]].map(([x, y, r], i) => (
          <G key={i} transform={`translate(${x} ${y})`}>
            <Path d={star(r)} style={{animationDelay: `${-i * 0.6}s`, transformBox: 'fill-box', transformOrigin: 'center'}} />
          </G>
        ))}
      </G>
      <Path d="M-120 212 Q40 166 170 204 T480 184 V340 H-120 Z" fill={tint} opacity={0.2} />
      <Path d="M-120 232 Q70 192 210 228 T480 212 V340 H-120 Z" fill={tint} opacity={0.34} />

      {slide === 0 && (
        <G>
          {/* Cincin siklus 28 hari */}
          <Circle cx={180} cy={120} r={88} fill="none" stroke="#FFFFFF" strokeWidth={15} opacity={0.85} />
          {Array.from({length: 28}, (_, i) => {
            const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
            const color = i < 5 ? '#FF6B7A' : i < 12 ? '#32C48F' : i < 17 ? '#FFAE1F' : '#6674D6';
            return <Circle key={i} cx={180 + 88 * Math.cos(a)} cy={120 + 88 * Math.sin(a)} r={i === 11 ? 7 : 4} fill={color} stroke={i === 11 ? '#FFFFFF' : 'none'} strokeWidth={3} />;
          })}
          <Ellipse cx={180} cy={174} rx={36} ry={6} fill="#3B2A7A" opacity={0.1} />
          <MascotArt phase="folikular" x={180} y={118} size={116} />

          {/* Tiga maskot fase lain menempel di cincin */}
          <MascotArt phase="haid" x={92} y={66} size={54} />
          <MascotArt phase="subur" x={272} y={84} size={56} />
          <MascotArt phase="luteal" x={112} y={190} size={52} />

          <G transform="translate(56 106) rotate(0)"><ArtChip w={54} text="Haid" dot="#FF6B7A" /></G>
          <G transform="translate(310 126) rotate(0)"><ArtChip w={58} text="Subur" dot="#FFAE1F" /></G>
          <G transform="translate(58 206) rotate(0)"><ArtChip w={62} text="Luteal" dot="#6674D6" /></G>
          <G transform="translate(270 200) rotate(0)"><ArtChip w={72} text="Hari ke-12" dot="#32C48F" /></G>
        </G>
      )}

      {slide === 1 && (
        <G>
          <Ellipse cx={180} cy={194} rx={42} ry={7} fill="#3B2A7A" opacity={0.1} />
          <MascotArt phase="empty" x={180} y={136} size={132} />

          {/* Pertanyaan pengguna */}
          <G transform="translate(90 52) rotate(-3)">
            <G>
              <Path d="M-62 -6 C-62 -17 -53 -22 -42 -22 H44 C56 -22 64 -16 64 -6 C64 5 56 12 44 12 H-34 L-52 22 L-50 10 C-58 7 -62 2 -62 -6 Z" fill={url('indigo')} />
              <SvgText x={1} y={-1} textAnchor="middle" fontSize={11} {...font(700)} fill="#FFFFFF">Perutku kram…</SvgText>
            </G>
          </G>
          {/* Jawaban Binar */}
          <G transform="translate(278 82) rotate(3)">
            <G>
              <Path d="M-56 -8 C-56 -20 -46 -24 -34 -24 H36 C50 -24 58 -17 58 -7 V2 C58 13 50 18 38 18 H-30 L-50 30 L-46 15 C-53 11 -56 6 -56 -2 Z" fill="#FFFFFF" />
              <SvgText x={1} y={-7} textAnchor="middle" fontSize={11} {...font(700)} fill={INK}>Aku temani ya.</SvgText>
              <SvgText x={1} y={8} textAnchor="middle" fontSize={10} {...font(600)} fill="#6B6480">Kompres hangat</SvgText>
            </G>
          </G>
          {/* Foto label obat yang sedang dipindai */}
          <G transform="translate(72 152) rotate(-9)">
            <G>
              <Rect x={-31} y={-36} width={62} height={74} rx={14} fill="#FFFFFF" />
              <Rect x={-11} y={-25} width={22} height={9} rx={3} fill={url('indigo')} />
              <Rect x={-18} y={-17} width={36} height={43} rx={9} fill={url('sky')} />
              <Rect x={-18} y={-4} width={36} height={19} fill="#FFFFFF" fillOpacity={0.92} />
              <Path d="M-3 0 h6 v3.500 h3.500 v6 h-3.500 v3.500 h-6 v-3.500 h-3.500 v-6 h3.500 Z" fill="#FF6B7A" />
              <Path d="M-25 -20 v-9 h9 M25 -20 v-9 h-9 M-25 22 v9 h9 M25 22 v9 h-9" fill="none" stroke="#3EA6F4" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </G>
          </G>
          {/* Sedang mengetik */}
          <G transform="translate(284 170) rotate(0)">
            <G>
              <Rect x={-30} y={-15} width={60} height={30} rx={15} fill={url('rose')} />
              {[-13, 0, 13].map((x, i) => (
                <Circle key={x} cx={x} cy={0} r={4} fill="#FFFFFF" style={{animationDelay: `${i * 0.18}s`}} />
              ))}
            </G>
          </G>
          <G transform="translate(248 36) rotate(0)"><Path d={star(13)} fill={url('amber')} /></G>
        </G>
      )}

      {/* Slide privasi sengaja tanpa maskot */}
      {slide === 2 && (
        <G>
          <Circle cx={180} cy={122} r={98} fill="none" stroke={url('indigo')} strokeWidth={3} strokeDasharray="2 13" strokeLinecap="round" opacity={0.7} />
          <Circle cx={180} cy={122} r={76} fill="#FFFFFF" opacity={0.45} />
          <Ellipse cx={180} cy={212} rx={54} ry={8} fill="#3B2A7A" opacity={0.14} />

          {/* Ponsel sebagai brankas catatan */}
          <G transform="translate(180 122) rotate(0)">
            <G>
              <Rect x={-52} y={-86} width={104} height={170} rx={24} fill={url('indigo')} />
              <Rect x={-44} y={-76} width={88} height={150} rx={17} fill="#FFFFFF" />
              <Rect x={-15} y={-71} width={30} height={7} rx={3.500} fill={INK} opacity={0.85} />
              <Path d="M-14 -24 V-33 C-14 -52 14 -52 14 -33 V-24" fill="none" stroke="#8B97E6" strokeWidth={8} strokeLinecap="round" />
              <Rect x={-25} y={-27} width={50} height={40} rx={13} fill={url('indigo')} />
              <Circle cx={0} cy={-11} r={5} fill="#FFFFFF" />
              <Path d="M-2.500 -9 h5 l1.500 12 h-8 Z" fill="#FFFFFF" />
              {/* Titik PIN */}
              {[-21, -7, 7, 21].map((x, i) => (
                <Circle key={x} cx={x} cy={33} r={4.500} fill={i < 3 ? '#6674D6' : '#DAD7EE'} />
              ))}
              <Rect x={-30} y={50} width={60} height={11} rx={5.500} fill="#ECEAF8" />
            </G>
          </G>

          <G transform="translate(246 62) rotate(8)">
            <G>
              <Path d="M0 -27 C16 -27 28 -19 28 -5 C28 13 16 27 0 33 C-16 27 -28 13 -28 -5 C-28 -19 -16 -27 0 -27 Z" fill={url('mint')} />
              <Path d="M-11 2 L-3 10 L13 -8" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </G>
          </G>
          {/* Kunci */}
          <G transform="translate(82 84) rotate(-24)">
            <G fill={url('amber')}>
              <Path d="M-18 -17 a17 17 0 1 0 0.100 0 Z M-18 -7 a7 7 0 1 1 -0.100 0 Z" fillRule="evenodd" />
              <Path d="M-4 -5 H30 Q35 -5 35 0 V13 H25 V5 H19 V11 H10 V5 H-4 Z" />
            </G>
          </G>
          <G transform="translate(82 178) rotate(0)"><ArtChip w={104} text="Hanya di HP-mu" dot="#32C48F" /></G>
          <G transform="translate(284 160) rotate(0)"><ArtChip w={80} text="Kunci PIN" dot="#6674D6" /></G>
          <G transform="translate(300 214) rotate(0)"><Path d={star(12)} fill={url('amber')} /></G>
          <G transform="translate(58 36) rotate(0)"><Path d={star(9)} fill={url('rose')} /></G>
        </G>
      )}
    </Svg>
  );
}

function StepperRow({ label, value, min, max, onChange }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 }}>
      <BText variant="footnote" weight={600} color={C.ink}>{label}</BText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          onPress={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          accessibilityRole="button"
          accessibilityLabel={`Kurangi ${label}`}
          style={{
            width: 34,
            height: 34,
            borderRadius: 16,
            backgroundColor: C.muted,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: value <= min ? 0.45 : 1,
          }}
        >
          <AppIcon name="minus" size={16} color={C.ink} />
        </Pressable>
        <BText variant="callout" weight={800} tabular style={{ minWidth: 64, textAlign: 'center' }}>
          {value} hari
        </BText>
        <Pressable
          onPress={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          accessibilityRole="button"
          accessibilityLabel={`Tambah ${label}`}
          style={{
            width: 34,
            height: 34,
            borderRadius: 16,
            backgroundColor: C.muted,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: value >= max ? 0.45 : 1,
          }}
        >
          <AppIcon name="plus" size={16} color={C.ink} />
        </Pressable>
      </View>
    </View>
  );
}

function toIsoDate(text) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text);
  if (!m) return undefined;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  if (fromDay(toDay(iso)) !== iso || toDay(iso) > toDay(todayStr())) return undefined;
  return iso;
}

export function Onboarding({
  initialName = '',
  initialGoal,
  initialCycle = 28,
  initialPeriod = 5,
  initialMode = 'light',
  onThemeChange,
  onCompleteSetup,
  onSignIn,
  onDone,
}) {
  const { height: screenHeight } = useWindowDimensions();
  const [step, setStep] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState(initialGoal || null);
  const [name, setName] = useState(initialName || '');
  const [lastStart, setLastStart] = useState('');
  const [dateError, setDateError] = useState('');
  const [cycle, setCycle] = useState(initialCycle);
  const [period, setPeriod] = useState(initialPeriod);
  const [colorMode, setColorMode] = useState(initialMode === 'dark' ? 'dark' : 'light');

  const fade = useRef(new Animated.Value(1)).current;
  const slideX = useRef(new Animated.Value(0)).current;
  const stepRef = useRef(0);
  stepRef.current = step;

  const isIntro = step <= 2;
  const isGoalStep = step === 3;
  const isProfileStep = step === 4;
  const isDark = colorMode === 'dark';

  const next = useCallback(() => {
    if (step < 3) setStep((s) => s + 1);
    else if (step === 3 && selectedGoal) setStep(4);
  }, [step, selectedGoal]);

  const prev = useCallback(() => {
    if (step > 0) setStep((s) => s - 1);
  }, [step]);

  useEffect(() => {
    fade.setValue(0);
    slideX.setValue(16);
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.spring(slideX, { toValue: 0, friction: 9, tension: 85, useNativeDriver: true }),
    ]).start();
  }, [step, fade, slideX]);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        stepRef.current <= 2 && Math.abs(gs.dx) > 18 && Math.abs(gs.dx) > Math.abs(gs.dy),
      onPanResponderRelease: (_, gs) => {
        if (stepRef.current > 2) return;
        if (gs.dx <= -48 && stepRef.current < 2) {
          setStep((s) => Math.min(2, s + 1));
        } else if (gs.dx >= 48 && stepRef.current > 0) {
          setStep((s) => Math.max(0, s - 1));
        }
      },
    }),
  ).current;

  const finishSetup = () => {
    if (lastStart) {
      const iso = toIsoDate(lastStart);
      if (!iso) {
        setDateError('Tanggal belum pas. Gunakan format HH-BB-TTTT.');
        return;
      }
      if (onCompleteSetup) {
        onCompleteSetup({
          ...(name.trim() ? { name: name.trim() } : {}),
          cycleGoal: selectedGoal || 'pantau',
          lastStart: iso,
          cycle,
          period,
          colorMode,
        });
        return;
      }
    }
    if (onCompleteSetup) {
      onCompleteSetup({
        ...(name.trim() ? { name: name.trim() } : {}),
        cycleGoal: selectedGoal || 'pantau',
        cycle,
        period,
        colorMode,
      });
    } else {
      onDone?.();
    }
  };

  const activeIntro = isIntro ? INTRO_SLIDES[step] : null;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={C.paper} />
      <Ambient dark={isDark} />

      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top bar */}
        {isIntro ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
            <TideLogo size={22} />
            {step < 2 ? (
              <Pressable onPress={() => setStep(3)} hitSlop={10} style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
                <BText variant="footnote" weight={600} color={C.ink}>Lewati</BText>
              </Pressable>
            ) : (
              <View style={{ width: 48 }} />
            )}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 40 }}>
            <Pressable
              onPress={prev}
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: C.muted,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AppIcon name="arrow-left" size={18} color={C.ink} />
            </Pressable>
            <TideLogo size={20} />
            <BText variant="caption1" weight={600} color={C.soft} tabular>
              {isGoalStep ? '1 / 2' : '2 / 2'}
            </BText>
          </View>
        )}

        {/* Center stage */}
        <Animated.View
          {...panResponder.panHandlers}
          style={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingVertical: 16,
            opacity: fade,
            transform: [{ translateX: slideX }],
          }}
        >
          {isIntro && activeIntro && (
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  width: '100%',
                  height: Math.max(232, Math.min(340, Math.round(screenHeight * 0.37))),
                  borderRadius: 24,
                  backgroundColor: isDark ? activeIntro.darkStageBg : activeIntro.stageBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  padding: 0,
                }}
              >
                <OnboardingStageArtwork step={step} />
              </View>

              {/* Segmented pill indicators */}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16 }}>
                {INTRO_SLIDES.map((s, idx) => {
                  const active = idx === step;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => setStep(idx)}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      style={{ paddingVertical: 8, paddingHorizontal: 2 }}
                    >
                      <View
                        style={{
                          width: active ? 24 : 6,
                          height: 5,
                          borderRadius: 99,
                          backgroundColor: active ? C.ink : C.stroke,
                        }}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <BText
                title
                variant="title1"
                weight={800}
                style={{ textAlign: 'center', lineHeight: 36, marginTop: 8 }}
              >
                {activeIntro.title}
              </BText>
              <BText
                variant="footnote"
                color={C.soft}
                style={{ textAlign: 'center', marginTop: 12, lineHeight: 22, maxWidth: 310 }}
              >
                {activeIntro.body}
              </BText>
            </View>
          )}

          {isGoalStep && (
            <View>
              <BText title variant="title2" weight={800} style={{ lineHeight: 35 }}>
                Kenali tujuanmu
              </BText>
              <BText variant="footnote" color={C.soft} style={{ marginTop: 6, marginBottom: 16, lineHeight: 21 }}>
                Pilih fokus utama agar Tide menyesuaikan ringkasan dan pencatatan harian untukmu.
              </BText>
              <View style={{ gap: 12 }}>
                {GOAL_CARDS.map((card) => {
                  const active = selectedGoal === card.id;
                  const activeBg = C[card.selectedBgKey] || C.heroFolikular;
                  return (
                    <Pressable
                      key={card.id}
                      onPress={() => setSelectedGoal(card.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        minHeight: 82,
                        padding: 16,
                        borderRadius: 24,
                        backgroundColor: active ? activeBg : C.card,
                        borderWidth: active ? 1.5 : 1,
                        borderColor: active ? card.selectedBorder : C.line,
                        ...(active
                          ? {
                              shadowColor: '#1C182B',
                              shadowOpacity: 0.08,
                              shadowRadius: 12,
                              shadowOffset: { width: 0, height: 4 },
                              elevation: 2,
                            }
                          : {}),
                      }}
                    >
                      <GoalEmblem card={card} active={active} isDark={isDark} />
                      <View style={{ flex: 1 }}>
                        <BText variant="callout" weight={800} color={C.ink}>{card.title}</BText>
                        <BText variant="caption1" color={C.soft} style={{ marginTop: 2, lineHeight: 18 }}>{card.desc}</BText>
                        {active && (
                          <BText variant="caption2" weight={600} color={C.ink} style={{ marginTop: 8, lineHeight: 16 }}>
                            {card.focusLine}
                          </BText>
                        )}
                      </View>
                      <View
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: active ? C.ink : 'transparent',
                          borderWidth: 1.5,
                          borderColor: active ? C.ink : C.stroke,
                        }}
                      >
                        {active && <AppIcon name="check" size={14} color={C.paper} />}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <BText variant="caption1" color={C.soft} style={{ textAlign: 'center', marginTop: 12 }}>
                {selectedGoal
                  ? 'Fokus ini bisa diganti kapan saja di Pengaturan.'
                  : 'Pilih satu tujuan untuk melanjutkan.'}
              </BText>
            </View>
          )}

          {isProfileStep && (
            <View>
              <BText title variant="title2" weight={800} style={{ lineHeight: 33 }}>
                Atur profil & siklus
              </BText>
              <BText variant="footnote" color={C.soft} style={{ marginTop: 6, marginBottom: 16 }}>
                Semua pengaturan ini bisa diubah kapan saja nanti.
              </BText>

              <View style={{ gap: 12 }}>
                <View style={{ gap: 6 }}>
                  <BText variant="caption1" weight={600} color={C.soft}>Nama panggilan</BText>
                  <Box
                    value={name}
                    onChangeText={setName}
                    maxLength={30}
                    placeholder="Contoh: Nadia"
                  />
                </View>

                <View style={{ gap: 6 }}>
                  <BText variant="caption1" weight={600} color={C.soft}>Hari pertama haid terakhir (opsional)</BText>
                  <Box
                    value={lastStart}
                    onChangeText={(v) => {
                      const d = v.replace(/\D/g, '').slice(0, 8);
                      setLastStart([d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('-'));
                      if (dateError) setDateError('');
                    }}
                    keyboardType="number-pad"
                    placeholder="HH-BB-TTTT"
                  />
                  {!!dateError && <BText variant="caption1" color={C.berry}>{dateError}</BText>}
                </View>

                <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, paddingVertical: 4 }}>
                  <StepperRow label="Panjang siklus" value={cycle} min={21} max={45} onChange={setCycle} />
                  <RoughLine />
                  <StepperRow label="Lama haid" value={period} min={2} max={10} onChange={setPeriod} />
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <BText variant="footnote" weight={700}>Tampilan</BText>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Chip
                      label="Terang"
                      on={colorMode === 'light'}
                      fill={C.lilac}
                      onPress={() => {
                        setColorMode('light');
                        onThemeChange?.({ colorMode: 'light' });
                      }}
                    />
                    <Chip
                      label="Gelap"
                      on={colorMode === 'dark'}
                      fill={C.lilac}
                      onPress={() => {
                        setColorMode('dark');
                        onThemeChange?.({ colorMode: 'dark' });
                      }}
                    />
                  </View>
                </View>
              </View>
            </View>
          )}
        </Animated.View>

        {/* Footer actions */}
        <View style={{ paddingTop: 8 }}>
          {isIntro && step < 2 && (
            <Pressable
              onPress={next}
              accessibilityRole="button"
              style={{
                minHeight: 52,
                borderRadius: 999,
                backgroundColor: C.berry,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BText variant="subheadline" weight={700} color={C.onBerry}>Lanjut</BText>
            </Pressable>
          )}

          {isIntro && step === 2 && (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={onSignIn || onDone}
                accessibilityRole="button"
                style={{
                  minHeight: 52,
                  minWidth: 110,
                  borderRadius: 999,
                  backgroundColor: C.muted,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 16,
                }}
              >
                <BText variant="subheadline" weight={700} color={C.ink}>Masuk</BText>
              </Pressable>
              <Pressable
                onPress={next}
                accessibilityRole="button"
                style={{
                  flex: 1,
                  minHeight: 52,
                  borderRadius: 999,
                  backgroundColor: C.berry,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 20,
                }}
              >
                <BText variant="subheadline" weight={700} color={C.onBerry}>Mulai sekarang</BText>
              </Pressable>
            </View>
          )}

          {isGoalStep && (
            <View>
              <Pressable
                disabled={!selectedGoal}
                onPress={next}
                accessibilityRole="button"
                style={{
                  minHeight: 52,
                  borderRadius: 999,
                  backgroundColor: selectedGoal ? C.berry : C.muted,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BText variant="subheadline" weight={700} color={selectedGoal ? C.onBerry : C.soft}>
                  {selectedGoal ? 'Lanjut ke profil' : 'Pilih tujuan dulu'}
                </BText>
              </Pressable>
              {onSignIn && (
                <Pressable onPress={onSignIn} style={{ alignItems: 'center', paddingTop: 12 }}>
                  <BText variant="caption1" color={C.soft}>
                    Sudah punya akun?{' '}
                    <BText variant="caption1" weight={700} color={C.ink}>Masuk</BText>
                  </BText>
                </Pressable>
              )}
            </View>
          )}

          {isProfileStep && (
            <View>
              <Pressable
                onPress={finishSetup}
                accessibilityRole="button"
                style={{
                  minHeight: 52,
                  borderRadius: 999,
                  backgroundColor: C.berry,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BText variant="subheadline" weight={700} color={C.onBerry}>Simpan dan mulai</BText>
              </Pressable>
              <Pressable onPress={onDone} style={{ alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
                <BText variant="caption1" weight={600} color={C.soft}>Lewati dulu</BText>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
