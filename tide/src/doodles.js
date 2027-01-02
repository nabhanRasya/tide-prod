import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Dimensions, Easing, Pressable, View, Text } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { onGaze } from './gaze';
import { BText, C } from './theme';

const { sin, cos, min, PI } = Math;

// Daftar tetap maskot: satu karakter = satu bentuk + satu warna + detail khas di tiap ruang.
const LOOKS = {
  empty: { name: 'Binar', colors: ['#F76FC0', '#FFB8CF'], shape: 'clover' }, // Binar: AI, logo, navbar
  haid: { name: 'Rara', colors: ['#FF6B7A', '#FFB3A8'], shape: 'drop' },
  folikular: { name: 'Lumi', colors: ['#32C48F', '#A8EBC9'], shape: 'round' },
  subur: { name: 'Suri', colors: ['#FFAE1F', '#FFDF7E'], shape: 'sun' },
  luteal: { name: 'Mika', colors: ['#6674D6', '#C2CAF8'], shape: 'squircle' },
  telat: { name: 'Tara', colors: ['#3EA6F4', '#AEDCF9'], shape: 'blob' },
  komunitas: { name: 'Sora', colors: ['#1EA896', '#9DE7D8'], shape: 'cloud' },
  misi: { name: 'Bintang', colors: ['#F58A2E', '#FFE08A'], shape: 'star' },
  analisis: { name: 'Nala', colors: ['#7BA3BE', '#CFE4F2'], shape: 'owl' },
  kunci: { name: 'Raka', colors: ['#6674D6', '#C2CAF8'], shape: 'shield' },
};

export const MASCOT_COLORS = LOOKS.empty.colors;

const SHAPES = {
  round: 'M100 24 C144 24 170 72 170 112 C170 152 140 176 100 176 C60 176 30 152 30 112 C30 72 56 24 100 24 Z',
  clover: 'M76 34 C116 18 170 44 178 92 C186 136 158 174 108 176 C62 178 20 156 22 112 C24 76 42 48 76 34 Z',
  blob: 'M100 28 C146 28 172 62 172 108 L172 136 C172 164 154 174 128 174 L72 174 C46 174 28 164 28 136 L28 108 C28 62 54 28 100 28 Z',
  squircle: 'M70 36 C96 26 112 46 136 48 C166 52 180 80 176 114 C170 154 136 174 96 172 C54 170 24 144 24 104 C24 72 42 46 70 36 Z',
  drop: 'M100 24 C118 24 174 68 174 114 C174 152 142 176 100 176 C58 176 26 152 26 114 C26 68 82 24 100 24 Z',
  sun: 'M100.0 23.5 L104.1 24.0 L108.0 25.4 L111.8 27.5 L115.3 30.1 L118.6 32.7 L121.7 35.1 L124.9 37.0 L128.3 38.4 L131.9 39.3 L135.9 39.9 L140.0 40.3 L144.3 41.0 L148.5 42.2 L152.3 44.0 L155.5 46.5 L158.0 49.7 L159.8 53.5 L161.0 57.7 L161.7 62.0 L162.1 66.1 L162.7 70.1 L163.6 73.7 L165.0 77.1 L166.9 80.3 L169.3 83.4 L171.9 86.7 L174.5 90.2 L176.6 94.0 L178.0 97.9 L178.5 102.0 L178.0 106.1 L176.6 110.0 L174.5 113.8 L171.9 117.3 L169.3 120.6 L166.9 123.7 L165.0 126.9 L163.6 130.3 L162.7 133.9 L162.1 137.9 L161.7 142.0 L161.0 146.3 L159.8 150.5 L158.0 154.3 L155.5 157.5 L152.3 160.0 L148.5 161.8 L144.3 163.0 L140.0 163.7 L135.9 164.1 L131.9 164.7 L128.3 165.6 L124.9 167.0 L121.7 168.9 L118.6 171.3 L115.3 173.9 L111.8 176.5 L108.0 178.6 L104.1 180.0 L100.0 180.5 L95.9 180.0 L92.0 178.6 L88.2 176.5 L84.7 173.9 L81.4 171.3 L78.3 168.9 L75.1 167.0 L71.7 165.6 L68.1 164.7 L64.1 164.1 L60.0 163.7 L55.7 163.0 L51.5 161.8 L47.7 160.0 L44.5 157.5 L42.0 154.3 L40.2 150.5 L39.0 146.3 L38.3 142.0 L37.9 137.9 L37.3 133.9 L36.4 130.3 L35.0 126.9 L33.1 123.7 L30.7 120.6 L28.1 117.3 L25.5 113.8 L23.4 110.0 L22.0 106.1 L21.5 102.0 L22.0 97.9 L23.4 94.0 L25.5 90.2 L28.1 86.7 L30.7 83.4 L33.1 80.3 L35.0 77.1 L36.4 73.7 L37.3 70.1 L37.9 66.1 L38.3 62.0 L39.0 57.7 L40.2 53.5 L42.0 49.7 L44.5 46.5 L47.7 44.0 L51.5 42.2 L55.7 41.0 L60.0 40.3 L64.1 39.9 L68.1 39.3 L71.7 38.4 L75.1 37.0 L78.3 35.1 L81.4 32.7 L84.7 30.1 L88.2 27.5 L92.0 25.4 L95.9 24.0 Z',
  cloud: 'M58 166 C32 166 16 146 18 124 C20 104 34 92 50 90 C52 60 74 38 102 38 C130 38 150 60 150 88 C168 90 184 104 182 128 C180 150 164 166 142 166 Z',
  star: 'M80 40 Q100 10 120 40 Q130 56 148 60 Q188 70 166 102 Q154 118 157 138 Q160 178 122 166 Q100 156 78 166 Q40 178 43 138 Q46 118 34 102 Q12 70 52 60 Q70 56 80 40 Z',
  owl: 'M100 40 C150 40 180 66 180 106 C180 146 150 170 100 170 C50 170 20 146 20 106 C20 66 50 40 100 40 Z',
  shield: 'M82 30 Q100 20 118 30 L156 52 Q172 62 172 80 L172 124 Q172 142 156 152 L118 174 Q100 184 82 174 L44 152 Q28 142 28 124 L28 80 Q28 62 44 52 Z',
};

const SAYS = {
  haid: ['Peluk dulu!', 'Istirahat ya', 'Kamu hebat'],
  folikular: ['Semangat!', 'Yuk mulai!', 'Segar nih'],
  subur: ['Lagi bersinar!', 'Hai cantik!', 'Ceria yaa'],
  luteal: ['Pelan-pelan ya', 'Ngeteh yuk', 'Aku temani'],
  telat: ['Tenang dulu', 'Aku di sini', 'Cek lagi ya'],
  empty: ['Halo!', 'Salam kenal!', 'Yuk catat!'],
  komunitas: ['Yuk cerita!', 'Saling dukung', 'Kamu tak sendiri'],
  misi: ['Terus lanjut!', 'Keren banget!', 'Buka stiker yuk'],
  analisis: ['Baca polamu', 'Cek tren yuk', 'Data rapi!'],
  kunci: ['Aman terjaga', 'Privat selalu', 'Masukkan PIN'],
};

let glowSeq = 0;

// Gerak Binar mengikuti versi web: mengambang, berkedip, melompat saat diketuk, dan menoleh ke sentuhan.
function useLife(enabled, size, taps) {
  const host = useRef(null);
  const [v] = useState(() => ({
    eye: new Animated.ValueXY(),
    lean: new Animated.ValueXY(),
    float: new Animated.Value(0),
    blink: new Animated.Value(1),
    hop: new Animated.Value(0),
  }));
  const [calm, setCalm] = useState(true);

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => alive && setCalm(on)).catch(() => alive && setCalm(false));
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!enabled || calm) return undefined;
    const ease = Easing.inOut(Easing.ease);
    const step = (value, toValue, duration) => Animated.timing(value, { toValue, duration, easing: ease, useNativeDriver: true });
    const float = Animated.loop(Animated.sequence([step(v.float, -1, 1900), step(v.float, 0, 1900)]));
    const blink = Animated.loop(Animated.sequence([Animated.delay(3900), step(v.blink, 0.12, 110), step(v.blink, 1, 110), Animated.delay(80)]));
    float.start();
    blink.start();

    let rest = null;
    const move = (value, x, y, duration) =>
      Animated.timing(value, { toValue: { x, y }, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    const look = (x, y) => {
      move(v.eye, x, y, 380);
      move(v.lean, x, y, 850);
    };
    const off = onGaze((px, py) => {
      host.current?.measureInWindow?.((left, top, w, h) => {
        if (!w || top + h < 0 || top > Dimensions.get('window').height) return;
        const dx = px - (left + w / 2);
        const dy = py - (top + h / 2);
        const far = Math.hypot(dx, dy);
        const pull = far ? Math.min(1, far / 220) / far : 0;
        look(dx * pull, dy * pull);
        clearTimeout(rest);
        rest = setTimeout(() => look(0, 0), 2600);
      });
    });
    return () => {
      off();
      clearTimeout(rest);
      float.stop();
      blink.stop();
      look(0, 0);
    };
  }, [enabled, calm, v]);

  useEffect(() => {
    if (!taps || calm) return;
    v.hop.setValue(0);
    Animated.timing(v.hop, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [taps, calm, v]);

  const unit = size / 200;
  const span = (value, out) => value.interpolate({ inputRange: [-1, 1], outputRange: [-out, out] });
  return {
    host,
    body: {
      transformOrigin: '50% 75%',
      transform: [
        { translateY: Animated.multiply(v.float, 4) },
        { translateY: v.hop.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [0, -10, -2, 0] }) },
        { scale: v.hop.interpolate({ inputRange: [0, 0.3, 0.6, 1], outputRange: [1, 1.04, 0.99, 1] }) },
        { translateX: span(v.lean.x, 6 * unit) },
        { translateY: span(v.lean.y, 5 * unit) },
        { rotate: v.lean.x.interpolate({ inputRange: [-1, 1], outputRange: ['-5deg', '5deg'] }) },
      ],
    },
    eyes: {
      position: 'absolute',
      left: 0,
      top: 0,
      transformOrigin: '50% 48%',
      transform: [{ translateX: span(v.eye.x, 17 * unit) }, { translateY: span(v.eye.y, 14 * unit) }],
    },
    blink: v.blink,
  };
}

export const Mascot = React.memo(function Mascot({ phase = 'empty', size = 160, animate = true }) {
  const [taps, setTaps] = useState(0);
  const [tapped, setTapped] = useState(false);
  const timerRef = useRef(null);
  const key = LOOKS[phase] ? phase : 'empty';
  const { name, colors, shape } = LOOKS[key];
  const [glowId] = useState(() => `luna-${++glowSeq}`);

  const life = useLife(animate, size, taps);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const sayHi = () => {
    setTaps((c) => c + 1);
    setTapped(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setTapped(false), 1500);
  };

  const mood = tapped ? (taps - 1) % 3 : -1;
  const rest = key === 'haid' || key === 'telat' || key === 'kunci' ? 'rest' : 'open';
  const left = mood === 0 ? 'happy' : mood === 2 ? 'squeeze' : rest;
  const right = mood === 0 || mood === 1 ? 'happy' : mood === 2 ? 'squeeze' : rest;

  const renderEye = (x, kind) => (
    <G key={x} transform={`translate(${x}, 96) rotate(-14)`}>
      {kind === 'open' || kind === 'rest' ? (
        <Rect
          x={-8.5}
          y={kind === 'rest' ? -12 : -17}
          width={15}
          height={kind === 'rest' ? 25 : 34}
          rx={7.5}
          fill="#FFFFFF"
        />
      ) : (
        <Path
          d={kind === 'happy' ? 'M-11 5 Q0 -13 11 5' : x < 100 ? 'M-7 -10 L7 0 L-7 10' : 'M7 -10 L-7 0 L7 10'}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth={9}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </G>
  );

  const open = left === 'open' || left === 'rest';
  const eyes = (
    <>
      {renderEye(82, left)}
      {renderEye(118, right)}
      {key === 'analisis' && (
        <G fill="none" stroke="#FFFFFF" strokeOpacity={0.78} strokeWidth={3.8} strokeLinecap="round">
          <Circle cx={79} cy={96} r={19.5} />
          <Circle cx={121} cy={96} r={19.5} />
          <Path d="M98.5 95 Q100 91 101.5 95" />
        </G>
      )}
    </>
  );
  const body = (
    <>
      <Defs>
        <RadialGradient id={glowId} cx="82" cy="55" r="135" gradientUnits="userSpaceOnUse">
          <Stop offset="0.1" stopColor={colors[0]} />
          <Stop offset="1" stopColor={colors[1]} />
        </RadialGradient>
      </Defs>
      <Path d={SHAPES[shape]} fill={`url(#${glowId})`} />
      {key === 'komunitas' && (
        <G fill="#FFFFFF" fillOpacity={0.34}>
          <Ellipse cx={60} cy={121} rx={10} ry={6} />
          <Ellipse cx={140} cy={121} rx={10} ry={6} />
        </G>
      )}
      {key === 'misi' && (
        <Path d="M160 28 Q162 40 174 42 Q162 44 160 56 Q158 44 146 42 Q158 40 160 28 Z" fill="#FFF7D1" />
      )}
    </>
  );

  // Maskot diam cukup satu SVG; yang hidup dipisah badan dan mata agar bisa digerakkan sendiri.
  const svg = !animate ? (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      {body}
      {eyes}
    </Svg>
  ) : (
    <View ref={life.host} collapsable={false} style={{ width: size, height: size }}>
      <Animated.View style={life.body}>
        <Svg width={size} height={size} viewBox="0 0 200 200">{body}</Svg>
        <Animated.View style={life.eyes}>
          <Animated.View style={{ transformOrigin: '50% 48%', transform: [{ scaleY: open ? life.blink : 1 }] }}>
            <Svg width={size} height={size} viewBox="0 0 200 200">{eyes}</Svg>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );

  if (!animate || size < 100) return svg;

  return (
    <Pressable onPress={sayHi} accessibilityRole="button" accessibilityLabel={`Sapa ${name}`} style={{ position: 'relative', alignItems: 'center' }}>
      {svg}
      {tapped && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -10,
            backgroundColor: C.card,
            borderColor: C.line,
            borderWidth: 1.5,
            borderRadius: 999,
            paddingHorizontal: 10,
            paddingVertical: 4,
            shadowColor: '#241C40',
            shadowOpacity: 0.14,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 3 },
          }}
        >
          <BText variant="caption1" weight={800} color={C.ink}>
            {SAYS[key][(taps - 1) % 3]}
          </BText>
        </View>
      )}
    </Pressable>
  );
});

export const Logo = ({ size = 44 }) => (
  <Svg width={size} height={size} viewBox="0 0 200 200">
    <Defs>
      <LinearGradient id="tide-logo-bg" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="#FFE8F2" />
        <Stop offset="100%" stopColor="#F3EEFF" />
      </LinearGradient>
      <LinearGradient id="tide-logo-accent" x1="0.15" y1="0.1" x2="0.85" y2="0.9">
        <Stop offset="0%" stopColor="#EC5FA9" />
        <Stop offset="100%" stopColor="#6247C9" />
      </LinearGradient>
    </Defs>
    <Rect width={200} height={200} rx={52} fill="url(#tide-logo-bg)" />
    <Path
      d="M114 52 C88 52 67 73 67 99 C67 125 88 146 114 146 C122 146 130 144 136 140 C120 139 107 122 107 100 C107 78 120 61 136 60 C130 55 122 52 114 52 Z"
      fill="url(#tide-logo-accent)"
    />
    <Path
      d="M46 132 Q73 116 100 132 T154 132"
      fill="none"
      stroke="url(#tide-logo-accent)"
      strokeWidth={11}
      strokeLinecap="round"
    />
    <Path
      d="M58 154 Q79 142 100 154 T142 154"
      fill="none"
      stroke="#EC5FA9"
      strokeOpacity={0.55}
      strokeWidth={8.5}
      strokeLinecap="round"
    />
  </Svg>
);

export const TideLogo = ({ size = 22 }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Mascot phase="empty" size={Math.round(size * 1.25)} animate={false} />
    <Text style={{ fontFamily: 'Urbanist_800ExtraBold', fontSize: size, lineHeight: Math.round(size * 1.24), letterSpacing: -0.6, color: C.ink }}>
      tide
    </Text>
  </View>
);

export const MOODS = [
  {id: 'senang', label: 'Senang', ...LOOKS.subur},
  {id: 'biasa', label: 'Biasa', ...LOOKS.folikular},
  {id: 'sedih', label: 'Sedih', ...LOOKS.telat},
  {id: 'kesal', label: 'Kesal', ...LOOKS.haid},
];

export const Face = ({ mood, on }) => (
  <Svg width={44} height={44} viewBox="0 0 40 40" style={{ opacity: on ? 1 : 0.65 }}>
    <Defs>
      <LinearGradient id={`mood-${mood.id}`} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={mood.colors[0]} />
        <Stop offset="1" stopColor={mood.colors[1]} />
      </LinearGradient>
    </Defs>
    <Path d={SHAPES[mood.shape]} transform="translate(-3 -3) scale(0.23)" fill={`url(#mood-${mood.id})`} />
    {mood.id === 'senang' ? (
      <Path d="M9 21 q4 -7 8 0 M23 21 q4 -7 8 0" fill="none" stroke="#FFFFFF" strokeWidth={3.5} strokeLinecap="round" />
    ) : (
      [13.5, 26.5].map((x, i) => (
        <Rect
          key={x}
          x={x - 2.6}
          y={13}
          width={5.2}
          height={mood.id === 'biasa' ? 13 : 11}
          rx={2.6}
          fill="#FFFFFF"
          transform={`rotate(${mood.id === 'kesal' ? (i ? 50 : -50) : mood.id === 'sedih' ? (i ? -35 : 35) : -12} ${x} 19)`}
        />
      ))
    )}
    {mood.id === 'sedih' && <Path d="M29 25 q4 5 0 7 q-4 -2 0 -7 Z" fill="#FFFFFF" />}
  </Svg>
);

export function CycleRing({ kinds, current, children, size = 216 }) {
  const colors = {
    period: '#FF6B98',
    predicted: '#FFC1D5',
    fertile: '#6FE3B6',
    ovulation: '#FFCB45',
  };
  const len = Math.max(1, kinds.length);
  const idx = Math.max(0, Math.min(len - 1, current));
  const spot = (i) => {
    const a = (i / len) * 2 * PI - PI / 2;
    return [145 + 132 * cos(a), 145 + 132 * sin(a)];
  };
  const [cx, cy] = spot(idx);
  const r = min(5, 220 / len - 2);
  const now = kinds[idx];

  return (
    <View style={{ position: 'relative', width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg style={{ position: 'absolute', left: 0, top: 0 }} width={size} height={size} viewBox="0 0 290 290">
        <Circle cx={145} cy={145} r={132} fill="none" stroke={C.ink} strokeWidth={14} opacity={0.03} />
        {kinds.map((k, i) => {
          const [x, y] = spot(i);
          return <Circle key={i} cx={x} cy={y} r={k ? r : r * 0.72} fill={(k && colors[k]) || '#D6CCE2'} />;
        })}
      </Svg>
      {children}
      <Svg pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0 }} width={size} height={size} viewBox="0 0 290 290">
        <Circle cx={cx} cy={cy} r={13} fill="#FFFFFF" opacity={0.85} />
        <Circle cx={cx} cy={cy} r={10} fill={(now && colors[now]) || '#6247C9'} stroke="#FFFFFF" strokeWidth={4} />
      </Svg>
    </View>
  );
}

/** Maskot sebagai elemen SVG, untuk ditempel di dalam ilustrasi. */
export function MascotArt({ phase, x, y, size }) {
  const key = LOOKS[phase] ? phase : 'empty';
  const { colors, shape } = LOOKS[key];
  const id = `art-${key}-${size}`;
  const short = key === 'haid';
  return (
    <G transform={`translate(${x - size / 2}, ${y - size / 2}) scale(${size / 200})`}>
      <Defs>
        <RadialGradient id={id} cx="82" cy="55" r="135" gradientUnits="userSpaceOnUse">
          <Stop offset="0.1" stopColor={colors[0]} />
          <Stop offset="1" stopColor={colors[1]} />
        </RadialGradient>
      </Defs>
      <Path d={SHAPES[shape]} fill={`url(#${id})`} />
      {[82, 118].map((ex) => (
        <G key={ex} transform={`translate(${ex}, 96) rotate(-14)`}>
          <Rect x={-8.5} y={short ? -12 : -17} width={15} height={short ? 25 : 34} rx={7.5} fill="#FFFFFF" />
        </G>
      ))}
    </G>
  );
}

export const TabIcon = ({ name, on }) => {
  if (name === 'Curhat') {
    return (
      <View style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.86 }}>
        <Mascot phase="empty" size={26} animate={false} />
      </View>
    );
  }

  const activeColor = C.ink;
  const idleColor = C.soft;
  const strokeW = 1.75;

  if (name === 'Beranda') {
    return (
      <Svg width={19} height={19} viewBox="0 0 24 24">
        {on ? (
          <Path
            d="M12 3.2 L3.5 10.2 C3.15 10.5 3 10.9 3 11.4 V19.5 C3 20.6 3.9 21.5 5 21.5 H9.4 V15.6 C9.4 14.3 10.5 13.3 12 13.3 C13.5 13.3 14.6 14.3 14.6 15.6 V21.5 H19 C20.1 21.5 21 20.6 21 19.5 V11.4 C21 10.9 20.85 10.5 20.5 10.2 L12 3.2 Z"
            fill={activeColor}
          />
        ) : (
          <Path
            d="M3.8 10.4 L12 3.5 L20.2 10.4 V19.2 C20.2 20.2 19.4 21 18.4 21 H14.4 V15.5 C14.4 14.3 13.3 13.4 12 13.4 C10.7 13.4 9.6 14.3 9.6 15.5 V21 H5.6 C4.6 21 3.8 20.2 3.8 19.2 Z"
            fill="none"
            stroke={idleColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </Svg>
    );
  }

  if (name === 'Komunitas') {
    return (
      <Svg width={19} height={19} viewBox="0 0 24 24">
        {on ? (
          <>
            <Circle cx={16.8} cy={8.6} r={2.7} fill={activeColor} opacity={0.72} />
            <Path
              d="M15.4 13.2 C16 13 16.6 12.9 17.3 12.9 C19.8 12.9 21.5 14.6 21.5 17.5 C21.5 18.2 21 18.7 20.3 18.7 H16.6 C16.4 16.5 15.9 14.7 15.4 13.2 Z"
              fill={activeColor}
              opacity={0.72}
            />
            <Circle cx={9.5} cy={8.2} r={3.4} fill={activeColor} />
            <Path
              d="M3.2 18.5 C3.2 14.9 6 12.8 9.5 12.8 C13 12.8 15.8 14.9 15.8 18.5 C15.8 19.3 15.2 19.9 14.4 19.9 H4.6 C3.8 19.9 3.2 19.3 3.2 18.5 Z"
              fill={activeColor}
            />
          </>
        ) : (
          <>
            <Circle cx={16.8} cy={8.6} r={2.5} stroke={idleColor} strokeWidth={strokeW} fill="none" />
            <Path
              d="M16.2 13.3 C18.8 13.3 20.8 14.9 20.8 18 C20.8 18.5 20.4 18.9 19.9 18.9 H16.7"
              stroke={idleColor}
              strokeWidth={strokeW}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={9.5} cy={8.2} r={3.2} stroke={idleColor} strokeWidth={strokeW} fill="none" />
            <Path
              d="M3.6 18.4 C3.6 15.1 6.2 13.1 9.5 13.1 C12.8 13.1 15.4 15.1 15.4 18.4 C15.4 19 14.9 19.5 14.3 19.5 H4.7 C4.1 19.5 3.6 19 3.6 18.4 Z"
              stroke={idleColor}
              strokeWidth={strokeW}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        )}
      </Svg>
    );
  }

  if (name === 'Kalender') {
    return (
      <Svg width={19} height={19} viewBox="0 0 24 24">
        {on ? (
          <>
            <Path d="M8 2.8 V5.6 M16 2.8 V5.6" stroke={activeColor} strokeWidth={2.2} strokeLinecap="round" />
            <Path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M6.4 5 H17.6 C19.5 5 21 6.5 21 8.4 V17.6 C21 19.5 19.5 21 17.6 21 H6.4 C4.5 21 3 19.5 3 17.6 V8.4 C3 6.5 4.5 5 6.4 5 Z M5.2 9.4 V10.8 H18.8 V9.4 H5.2 Z M8.5 13.4 A1.2 1.2 0 1 0 8.5 15.8 A1.2 1.2 0 1 0 8.5 13.4 Z M15.5 13.4 A1.2 1.2 0 1 0 15.5 15.8 A1.2 1.2 0 1 0 15.5 13.4 Z"
              fill={activeColor}
            />
          </>
        ) : (
          <>
            <Rect x={3.6} y={5} width={16.8} height={15.6} rx={3.4} stroke={idleColor} strokeWidth={strokeW} fill="none" />
            <Path d="M3.6 9.8 H20.4 M8 3 V6 M16 3 V6" stroke={idleColor} strokeWidth={strokeW} strokeLinecap="round" />
            <Circle cx={8.8} cy={14.5} r={1} fill={idleColor} />
            <Circle cx={15.2} cy={14.5} r={1} fill={idleColor} />
          </>
        )}
      </Svg>
    );
  }

  if (name === 'Riwayat') {
    return (
      <Svg width={19} height={19} viewBox="0 0 24 24">
        {on ? (
          <>
            <Path
              d="M3.2 6.2 C3.2 5.1 4.2 4.3 5.4 4.5 C7.6 4.8 9.7 5.7 11.2 7 V19.8 C9.7 18.6 7.5 17.9 5.1 17.8 C4 17.8 3.2 17 3.2 15.9 V6.2 Z"
              fill={activeColor}
            />
            <Path
              d="M20.8 6.2 C20.8 5.1 19.8 4.3 18.6 4.5 C16.4 4.8 14.3 5.7 12.8 7 V19.8 C14.3 18.6 16.5 17.9 18.9 17.8 C20 17.8 20.8 17 20.8 15.9 V6.2 Z"
              fill={activeColor}
            />
          </>
        ) : (
          <Path
            d="M12 6.8 C9.8 5 7 4.4 4.4 4.8 C3.8 4.9 3.4 5.4 3.4 6 V17.2 C3.4 17.9 4 18.4 4.7 18.4 C7.2 18.3 9.9 19 12 20.4 C14.1 19 16.8 18.3 19.3 18.4 C20 18.4 20.6 17.9 20.6 17.2 V6 C20.6 5.4 20.2 4.9 19.6 4.8 C17 4.4 14.2 5 12 6.8 Z M12 6.8 V20.4"
            stroke={idleColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
      </Svg>
    );
  }

  return (
    <Svg width={19} height={19} viewBox="0 0 24 24">
      {on ? (
        <>
          <Path d="M4 8 H20 M4 16 H20" stroke={activeColor} strokeWidth={2.3} strokeLinecap="round" />
          <Circle cx={9} cy={8} r={3.1} fill={activeColor} />
          <Circle cx={15} cy={16} r={3.1} fill={activeColor} />
        </>
      ) : (
        <>
          <Path d="M4 8 H6.2 M11.8 8 H20 M4 16 H12.2 M17.8 16 H20" stroke={idleColor} strokeWidth={strokeW} strokeLinecap="round" />
          <Circle cx={9} cy={8} r={2.6} stroke={idleColor} strokeWidth={strokeW} fill="none" />
          <Circle cx={15} cy={16} r={2.6} stroke={idleColor} strokeWidth={strokeW} fill="none" />
        </>
      )}
    </Svg>
  );
};