import React from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';
import { usePress } from './motion';

// Nilai warna disalin dari src/index.css (versi web).
const LIGHT_BASE = {
  paper: '#FAF9FE',
  card: '#FFFFFF',
  muted: '#EEEAF6',
  ink: '#211B32',
  soft: '#706A80',
  stroke: '#DCD6E9',
  dot: '#E8E3F0',
  line: '#E9E5F1',
  berry: '#5E42C8',
  berryHover: '#4A2FB1',
  onBerry: '#FFFFFF',
  blush: '#FCEBF3',
  mint: '#E8F5EF',
  leaf: '#28634F',
  sun: '#FFF4DE',
  amberInk: '#795719',
  lilac: '#E9E5F1',
  shadow: '#E6E1EF',
  violet: '#3F2B87',
  peach: '#FCEDE8',
  sky: '#EAF2FA',
  heroHaid: '#FCE8F0',
  heroFolikular: '#E8F5EF',
  heroSubur: '#FFF3DC',
  heroLuteal: '#EEEAF8',
  heroTelat: '#FCEAE5',
  heroEmpty: '#F1EEFA',
};

const DARK_BASE = {
  paper: '#15121F',
  card: '#201B2D',
  muted: '#302A40',
  ink: '#F5F1FF',
  soft: '#B9B1CB',
  stroke: '#514766',
  dot: '#352E45',
  line: '#3C354D',
  berry: '#BAA8FF',
  berryHover: '#CEC0FF',
  onBerry: '#1D1433',
  blush: '#3A2637',
  mint: '#20372F',
  leaf: '#86D9B7',
  sun: '#3C321F',
  amberInk: '#F1CD81',
  lilac: '#3C354D',
  shadow: '#0B0911',
  violet: '#D4C8FF',
  peach: '#3B292D',
  sky: '#25313D',
  heroHaid: '#3C2737',
  heroFolikular: '#20372F',
  heroSubur: '#3C321F',
  heroLuteal: '#302A40',
  heroTelat: '#3D292C',
  heroEmpty: '#302A40',
};

const PALETTE_OVERRIDES = {
  light: {
    lilac: {},
    rose: {
      paper: '#FAF5F7',
      muted: '#F8F0F4',
      line: '#EFE0E7',
      berry: '#B84273',
      berryHover: '#96325C',
      lilac: '#FBEBF2',
      violet: '#C25382',
    },
    sage: {
      paper: '#F4F8F6',
      muted: '#EDF4F0',
      line: '#DCE8E1',
      berry: '#2E7D63',
      berryHover: '#21614C',
      lilac: '#E5F3ED',
      violet: '#3A8D72',
    },
    sun: {
      paper: '#FAF7F1',
      muted: '#F6F0E4',
      line: '#ECE2CE',
      berry: '#B56B1E',
      berryHover: '#915313',
      lilac: '#FBF0DC',
      violet: '#C47A2A',
    },
  },
  dark: {
    lilac: {},
    rose: {
      paper: '#191217',
      card: '#241B22',
      muted: '#2E222B',
      line: '#42303D',
      berry: '#EB7CA8',
      berryHover: '#F294BA',
      lilac: '#372330',
      violet: '#E572A1',
    },
    sage: {
      paper: '#111917',
      card: '#192421',
      muted: '#212F2B',
      line: '#2F423C',
      berry: '#59B997',
      berryHover: '#72CAA9',
      lilac: '#1E342D',
      violet: '#62C2A0',
    },
    sun: {
      paper: '#181410',
      card: '#241F18',
      muted: '#2E271E',
      line: '#43392A',
      berry: '#E4A253',
      berryHover: '#ECB36E',
      lilac: '#362B1D',
      violet: '#DC9848',
    },
  },
};

export const THEME_PALETTE_META = [
  { id: 'lilac', label: 'Bulan Ungu', dot: '#6247C9' },
];

export const C = { ...LIGHT_BASE };

export function applyPalette(_palette = 'lilac', mode = 'light') {
  const safeMode = mode === 'dark' ? 'dark' : 'light';
  const next = {
    ...(safeMode === 'dark' ? DARK_BASE : LIGHT_BASE),
    ...PALETTE_OVERRIDES[safeMode].lilac,
  };
  Object.assign(C, next);
  return next;
}

export const MOOD_RAMP = {
  senang: '#43309B',
  biasa: '#6247C9',
  kesal: '#9178DF',
  sedih: '#B9A8EE',
};

export const CARD_THEMES = {
  rose: {
    id: 'rose',
    label: 'Mawar Senja',
    bgTop: '#4A1850',
    bgMid: '#B8336E',
    bgBottom: '#FF9DBB',
    accent: '#D2306A',
    accentSoft: '#FCE4E8',
    inkDark: '#3A2B3D',
    moon: '#FFF0C2',
    chipFill: '#FCE4E8',
  },
  lilac: {
    id: 'lilac',
    label: 'Bulan Ungu',
    bgTop: '#271765',
    bgMid: '#6A45C4',
    bgBottom: '#C9B5FF',
    accent: '#7551E0',
    accentSoft: '#EBE4F4',
    inkDark: '#322645',
    moon: '#FFEBA8',
    chipFill: '#EBE4F4',
  },
  sage: {
    id: 'sage',
    label: 'Teh Sage',
    bgTop: '#1A3E31',
    bgMid: '#3C7A61',
    bgBottom: '#B8DCCB',
    accent: '#235C45',
    accentSoft: '#DDEEE4',
    inkDark: '#1E3A2F',
    moon: '#FFF3C9',
    chipFill: '#DDEEE4',
  },
  sun: {
    id: 'sun',
    label: 'Madu Pagi',
    bgTop: '#5B3712',
    bgMid: '#B97827',
    bgBottom: '#F6D792',
    accent: '#8B5710',
    accentSoft: '#FDEBC0',
    inkDark: '#472E10',
    moon: '#FFF8DF',
    chipFill: '#FDEBC0',
  },
};

export const R = 17;
export const GAP = 12;

// Kabut pastel lima lapis, sama dengan latar web.
const AMBIENT = {
  light: [['196,178,245', 0.25], ['252,198,222', 0.24], ['195,218,250', 0.17], ['182,228,220', 0.21], ['255,224,198', 0.2]],
  dark: [['154,130,232', 0.14], ['226,138,178', 0.11], ['128,162,220', 0.09], ['112,192,180', 0.09], ['214,170,138', 0.08]],
};
const SPOTS = [[10, 8, 58, 52], [90, 12, 54, 48], [50, 42, 52, 46], [16, 92, 58, 52], [88, 88, 56, 50]];

export function Ambient({ dark = false }) {
  const tones = AMBIENT[dark ? 'dark' : 'light'];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
      <Svg width="100%" height="100%">
        <Defs>
          {tones.map(([rgb, alpha], i) => (
            <RadialGradient key={i} id={`amb-${i}`}>
              <Stop offset="0" stopColor={`rgb(${rgb})`} stopOpacity={alpha} />
              <Stop offset="1" stopColor={`rgb(${rgb})`} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {SPOTS.map(([x, y, w, h], i) => (
          <Ellipse key={i} cx={`${x}%`} cy={`${y}%`} rx={`${w * 0.68}%`} ry={`${h * 0.68}%`} fill={`url(#amb-${i})`} />
        ))}
      </Svg>
    </View>
  );
}

export const Rough = React.memo(function Rough({
  fill = 'none',
  stroke = C.line,
  radius = R,
  width = 1,
  shadow = 0,
  dashed = false,
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFillObject,
        {
          borderRadius: radius,
          backgroundColor: fill === 'none' ? 'transparent' : fill,
          borderColor: stroke === 'none' ? 'transparent' : stroke,
          borderWidth: stroke === 'none' ? 0 : width,
          borderStyle: dashed ? 'dashed' : 'solid',
          ...(shadow > 0
            ? {
                shadowColor: '#1C182B',
                shadowOpacity: 0.07,
                shadowRadius: Math.round(shadow * 3.5),
                shadowOffset: { width: 0, height: Math.round(shadow * 1.5) },
                elevation: Math.min(4, Math.round(shadow)),
              }
            : {}),
        },
      ]}
    />
  );
});

export const RoughLine = React.memo(function RoughLine({ color = C.line, opacity = 1, style }) {
  return (
    <View
      pointerEvents="none"
      style={[{ height: 1, width: '100%', backgroundColor: color, opacity }, style]}
    />
  );
});

// Skala tipografi sama dengan web (src/components/theme.tsx).
function resolveTypeSize(size) {
  if (size >= 38) return 27;
  if (size >= 32) return 23;
  if (size >= 26) return 20;
  if (size >= 22) return 17.5;
  if (size >= 19) return 15.5;
  if (size >= 17) return 14;
  if (size >= 15) return 13;
  if (size >= 13.5) return 12;
  return 11.5;
}

export function BText({
  children,
  size = 18,
  color = C.ink,
  title = false,
  tabular = false,
  weight,
  style,
  numberOfLines,
  selectable,
  accessibilityLabel,
}) {
  const scaled = resolveTypeSize(size);
  const w = weight ?? (title ? 700 : 500);
  const weightName = w >= 800 ? '800ExtraBold' : w >= 700 ? '700Bold' : w >= 600 ? '600SemiBold' : '500Medium';
  // Judul memakai Urbanist, teks isi Manrope, sama seperti web.
  const fontFamily = title ? `Urbanist_${weightName}` : `Manrope_${weightName}`;

  return (
    <Text
      numberOfLines={numberOfLines}
      selectable={selectable}
      accessibilityLabel={accessibilityLabel}
      style={[
        {
          fontFamily,
          fontSize: scaled,
          color,
          lineHeight: Math.round(scaled * (title ? 1.24 : 1.5)),
          ...(title ? { letterSpacing: -0.35 } : {}),
          ...(tabular ? { fontVariant: ['tabular-nums'] } : {}),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export const Sketch = React.memo(function Sketch({
  children,
  fill = C.card,
  stroke = C.line,
  style,
  pad = 18,
  lift = 2,
  radius = R,
}) {
  return (
    <View style={[{ position: 'relative' }, style]}>
      <Rough fill={fill} stroke={stroke} radius={radius} shadow={lift} />
      <View style={{ padding: pad }}>{children}</View>
    </View>
  );
});

export function Button({
  label,
  onPress,
  fill = C.card,
  color = C.ink,
  stroke,
  size = 'md',
  disabled = false,
  style,
}) {
  const press = usePress();
  const padY = size === 'sm' ? 5 : size === 'lg' ? 8 : 7;
  const padX = size === 'sm' ? 11 : size === 'lg' ? 18 : 14;
  const fontSize = size === 'sm' ? 13 : size === 'lg' ? 15.5 : 14;
  const minHeight = size === 'sm' ? 32 : size === 'lg' ? 40 : 36;
  const resolvedStroke = fill === C.berry ? 'none' : stroke ?? (fill === C.card ? C.line : 'none');

  return (
    <Animated.View style={[press.style, { opacity: disabled ? 0.52 : 1 }, style]}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={{
          minHeight,
          paddingVertical: padY,
          paddingHorizontal: padX,
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <Rough
          fill={fill}
          stroke={resolvedStroke}
          radius={size === 'lg' ? 13 : 11}
          shadow={size === 'lg' ? 2.5 : 1.5}
        />
        <BText size={fontSize} color={color} weight={700}>
          {label}
        </BText>
      </Pressable>
    </Animated.View>
  );
}

export function Chip({ label, on, fill = C.lilac, onPress }) {
  const press = usePress();
  return (
    <Animated.View style={press.style}>
      <Pressable
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        accessibilityRole="button"
        accessibilityState={{ selected: !!on }}
        style={{
          minHeight: 40,
          paddingVertical: 7,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          position: 'relative',
        }}
      >
        <Rough
          fill={on ? fill : C.card}
          stroke={on ? C.violet : C.line}
          width={on ? 1.5 : 1}
          radius={12}
          shadow={on ? 1 : 0}
        />
        {on && <Glyph name="check" size={12} color={C.ink} width={3} />}
        <BText size={15.5} color={on ? C.ink : C.soft} weight={on ? 700 : 600}>
          {label}
        </BText>
      </Pressable>
    </Animated.View>
  );
}

const GLYPHS = {
  target: 'M16 5 a11 11 0 1 0 0.1 0 M16 11 a5 5 0 1 0 0.1 0 M16 15.9 h.2',
  palette: 'M16 5 C9 5 5 10 5 16 C5 22 10 27 16 27 C19 27 19 25 18 23 C17 21 18 19 21 19 H24 C26 19 27 17.5 27 16 C27 10 22 5 16 5 Z M11 14 h.2 M16 11 h.2 M21 14 h.2',
  info: 'M16 5 a11 11 0 1 0 0.1 0 M16 15 V22 M16 10.5 h.1',
  phone: 'M10 4 H22 V28 H10 Z M15 23.5 h2',
  users: 'M12 14 a4 4 0 1 0 0.1 0 M4 26 C4 21 8 19 12 19 C16 19 20 21 20 26 M22 9 a4 4 0 0 1 0 8 M23 19.5 C26 20.5 28 23 28 26',
  userPlus: 'M13 14 a4.5 4.5 0 1 0 0.1 0 M4 27 C4 22 8 19.5 13 19.5 C18 19.5 22 22 22 27 M25 9 V17 M21 13 H29',
  userMinus: 'M13 14 a4.5 4.5 0 1 0 0.1 0 M4 27 C4 22 8 19.5 13 19.5 C18 19.5 22 22 22 27 M21 13 H29',
  userCheck: 'M13 14 a4.5 4.5 0 1 0 0.1 0 M4 27 C4 22 8 19.5 13 19.5 C18 19.5 22 22 22 27 M21 13 L24 16 L29 10',
  clock: 'M16 5 a11 11 0 1 0 0.1 0 M16 10 V16 L20 19',
  award: 'M16 4 a8 8 0 1 0 0.1 0 M12 19 L10 28 L16 25 L22 28 L20 19',
  trophy: 'M10 6 H22 V12 C22 17 19 20 16 20 C13 20 10 17 10 12 Z M10 8 H6 C6 13 8 15 11 15 M22 8 H26 C26 13 24 15 21 15 M16 20 V25 M11 27 H21',
  back: 'M19 8 L11 16 L19 24',
  next: 'M13 8 L21 16 L13 24',
  renew: 'M24 12 C22 8 19 7 16 7 C11 7 7 11 7 16 C7 21 11 25 16 25 C20 25 23 23 24.5 19 M25 6 V12.5 H18.5',
  send: 'M5 15 L27 6 L20 27 L15 18 Z M15 18 L27 6',
  lock: 'M9 15 H23 V26 H9 Z M12 15 V11 C12 5 20 5 20 11 V15 M16 19 V22',
  check: 'M7 17 L13 23 L25 9',
  trash: 'M8 10 H24 M12 10 V7 H20 V10 M10 10 L11 26 H21 L22 10 M14 14 V22 M18 14 V22',
  alert: 'M16 6 L28 26 H4 Z M16 13 V19 M16 23 h.1',
  plus: 'M16 7 V25 M7 16 H25',
  close: 'M9 9 L23 23 M23 9 L9 23',
  search: 'M14 22 a8 8 0 1 0 0 -16 a8 8 0 0 0 0 16 M20 20 L27 27',
  camera: 'M5 11 H27 V25 H5 Z M11 11 L13 7 H19 L21 11 M16 14 a4 4 0 1 0 0.1 0',
  share: 'M22 8 a3 3 0 1 0 0.1 0 M10 16 a3 3 0 1 0 0.1 0 M22 24 a3 3 0 1 0 0.1 0 M12.6 14.7 L19.4 9.3 M12.6 17.3 L19.4 22.7',
  cloud: 'M9 24 H23 C26 24 28 21.5 28 19 C28 16.5 26 14.5 23.5 14.5 C23 10.5 19.5 8 15.5 8 C11.5 8 8.5 11 8 15 C5.5 15.5 4 17.5 4 19.5 C4 22 6 24 9 24 Z',
  edit: 'M6 26 L8 19 L21 6 L26 11 L13 24 Z M18 9 L23 14',
  flag: 'M7 27 V6 M7 7 H24 L21 12 L24 17 H7',
  up: 'M16 6 L6 17 H12 V26 H20 V17 H26 Z',
  down: 'M16 26 L6 15 H12 V6 H20 V15 H26 Z',
  chat: 'M6 8 H26 V21 H14 L8 26 V21 H6 Z',
  copy: 'M10 10 H24 V26 H10 Z M7 20 H6 V6 H19 V9',
  user: 'M16 14 a4.5 4.5 0 1 0 0.1 0 M7 26 C7 21 11 18.5 16 18.5 C21 18.5 25 21 25 26',
  sparkles: 'M16 4 L18 12 L26 14 L18 16 L16 24 L14 16 L6 14 L14 12 Z',
};

export function Glyph({ name, size = 18, color = C.ink, width = 2.4, fill = 'none' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path
        d={GLYPHS[name] || GLYPHS.check}
        fill={fill}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function IconButton({
  name,
  label,
  onPress,
  fill = C.card,
  color = C.ink,
  badge,
  size = 40,
  disabled = false,
}) {
  const press = usePress();
  return (
    <Animated.View style={[press.style, { opacity: disabled ? 0.5 : 1 }]}>
      <Pressable
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        style={{
          width: size,
          height: size,
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
        }}
      >
        <Rough fill={fill} stroke={fill === C.card ? C.line : 'none'} radius={13} shadow={1} />
        <Glyph name={name} size={Math.round(size * 0.45)} color={color} width={2.2} />
        {badge !== undefined && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -4,
              top: -4,
              minWidth: 18,
              height: 18,
              borderRadius: 9,
              paddingHorizontal: 4,
              backgroundColor: C.berry,
              borderWidth: 1.5,
              borderColor: C.card,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BText size={12} color="#FFFFFF" weight={700} tabular>
              {badge}
            </BText>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const HEAD_ICONS = {
  mood: 'M16 4 a12 12 0 1 0 .1 0 M11 19 q5 5 10 0 M11.5 13 h.1 M20.5 13 h.1',
  drop: 'M16 4 C21 11 25 15 25 20 a9 9 0 0 1 -18 0 C7 15 11 11 16 4 Z',
  bolt: 'M18 3 L7 18 H15 L13 29 L25 13 H17 Z',
  star: 'M16 4 L19.5 12 L28 12.5 L21.5 18 L24 27 L16 22 L8 27 L10.5 18 L4 12.5 L12.5 12 Z',
  pen: 'M6 26 L8 19 L21 6 L26 11 L13 24 Z M18 9 L23 14',
};

export function Heading({ children }) {
  return (
    <BText title size={20} weight={700}>
      {children}
    </BText>
  );
}

export function Tabs({ items, value, onChange }) {
  const [edges, setEdges] = React.useState({ left: false, right: false });
  const metricsRef = React.useRef({ x: 0, vw: 0, cw: 0 });

  const recompute = React.useCallback(() => {
    const { x, vw, cw } = metricsRef.current;
    const max = Math.max(0, cw - vw);
    const left = x > 4;
    const right = max - x > 4;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  return (
    <View style={{ position: 'relative', borderRadius: 15, backgroundColor: C.lilac, overflow: 'hidden' }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(e) => {
          metricsRef.current.vw = e.nativeEvent.layout.width;
          recompute();
        }}
        onContentSizeChange={(cw) => {
          metricsRef.current.cw = cw;
          recompute();
        }}
        onScroll={(e) => {
          metricsRef.current.x = e.nativeEvent.contentOffset.x;
          recompute();
        }}
        contentContainerStyle={{
          flexGrow: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          padding: 4,
        }}
      >
        {items.map((it) => {
          const on = it.id === value;
          return (
            <Pressable
              key={it.id}
              onPress={() => onChange(it.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={{
                flexGrow: 1,
                minHeight: 40,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                borderRadius: 11,
                backgroundColor: on ? C.card : 'transparent',
                paddingHorizontal: 14,
                ...(on
                  ? {
                      shadowColor: '#1F1B2E',
                      shadowOpacity: 0.08,
                      shadowRadius: 4,
                      shadowOffset: { width: 0, height: 1 },
                      elevation: 1,
                    }
                  : {}),
              }}
            >
              <BText size={14.5} weight={on ? 700 : 600} color={on ? C.ink : C.soft}>
                {it.label}
              </BText>
              {it.filled && (
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.berry }} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      {edges.left && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 22, flexDirection: 'row' }}
        >
          <View style={{ width: 10, backgroundColor: C.lilac, opacity: 0.92 }} />
          <View style={{ width: 7, backgroundColor: C.lilac, opacity: 0.62 }} />
          <View style={{ width: 5, backgroundColor: C.lilac, opacity: 0.25 }} />
        </View>
      )}
      {edges.right && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 22, flexDirection: 'row' }}
        >
          <View style={{ width: 5, backgroundColor: C.lilac, opacity: 0.25 }} />
          <View style={{ width: 7, backgroundColor: C.lilac, opacity: 0.62 }} />
          <View style={{ width: 10, backgroundColor: C.lilac, opacity: 0.92 }} />
        </View>
      )}
    </View>
  );
}


export function Box({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  secureTextEntry = false,
  editable = true,
  maxLength,
  keyboardType,
  autoCapitalize,
  style,
  inputStyle,
  onSubmitEditing,
}) {
  return (
    <View style={[{ position: 'relative' }, style]}>
      <Rough fill={C.card} stroke={C.line} radius={16} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={C.soft}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        editable={editable}
        maxLength={maxLength}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        onSubmitEditing={onSubmitEditing}
        style={[
          {
            paddingHorizontal: 12,
            paddingVertical: multiline ? 10 : 9,
            minHeight: multiline ? 76 : 42,
            fontSize: 14.5,
            fontFamily: 'Manrope_600SemiBold',
            color: C.ink,
            textAlignVertical: multiline ? 'top' : 'center',
          },
          inputStyle,
        ]}
      />
    </View>
  );
}
