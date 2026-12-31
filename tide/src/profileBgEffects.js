import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useLoop } from './motion';

const useSvgId = () => `g${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;

/** Gradien penuh di belakang konten. stops: [offset, warna, opacity]. */
export function Gradient({ stops, vertical = false }) {
  const id = useSvgId();
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2="1">
            {stops.map(([offset, color, opacity = 1]) => (
              <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** Cahaya bulat lembut. spots: [cx, cy, radius, warna, opacity]. */
function Glows({ spots }) {
  const id = useSvgId();
  return (
    <Svg width="100%" height="100%" style={StyleSheet.absoluteFillObject}>
      <Defs>
        {spots.map(([cx, cy, r, color, opacity], i) => (
          <RadialGradient key={i} id={`${id}${i}`} cx={cx} cy={cy} r={r} fx={cx} fy={cy}>
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      {spots.map((_, i) => (
        <Rect key={i} x="0" y="0" width="100%" height="100%" fill={`url(#${id}${i})`} />
      ))}
    </Svg>
  );
}

function Drift({ duration, delay = 0, active, from, to, style, children }) {
  const v = useLoop(duration, delay, active);
  const mix = (a, b) => (a === undefined ? undefined : v.interpolate({ inputRange: [0, 1], outputRange: [a, b] }));
  return (
    <Animated.View
      style={[style, {
        opacity: mix(from.opacity ?? 1, to.opacity ?? 1),
        transform: [
          { translateX: mix(from.x ?? 0, to.x ?? 0) },
          { translateY: mix(from.y ?? 0, to.y ?? 0) },
          { scale: mix(from.scale ?? 1, to.scale ?? 1) },
          { rotate: mix(from.rotate ?? '0deg', to.rotate ?? '0deg') },
        ],
      }]}
    >
      {children}
    </Animated.View>
  );
}

export const ProfileBgEffectLayer = React.memo(function ProfileBgEffectLayer({ effect = 'classic', compact = false }) {
  if (!effect || effect === 'classic') return null;

  if (effect === 'twinkle') {
    const stars = compact
      ? [
          { left: '16%', top: '22%', s: 10 },
          { left: '74%', top: '26%', s: 12 },
          { left: '46%', top: '66%', s: 9 },
        ]
      : [
          { left: '10%', top: '18%', s: 14 },
          { left: '25%', top: '70%', s: 10 },
          { left: '50%', top: '16%', s: 12 },
          { left: '72%', top: '74%', s: 14 },
          { left: '86%', top: '22%', s: 15 },
        ];
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { overflow: 'hidden' }]}>
        <Glows spots={[['84%', '22%', '45%', '#FFF4C4', 0.28], ['14%', '82%', '40%', '#FFE8F8', 0.2]]} />
        {stars.map((st, idx) => (
          <Drift key={idx} duration={3200} delay={idx * 300} active={!compact} from={{ scale: 0.85, opacity: 0.55 }} to={{ scale: 1.15, opacity: 1, rotate: '12deg' }} style={{ position: 'absolute', left: st.left, top: st.top }}>
            <Svg width={st.s} height={st.s} viewBox="0 0 24 24">
              <Path d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1 Z" fill="#FFF9DF" />
            </Svg>
          </Drift>
        ))}
      </View>
    );
  }

  if (effect === 'aurora') {
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { overflow: 'hidden' }]}>
        <Drift duration={9000} active={!compact} from={{ x: -10, y: -4, opacity: 0.85 }} to={{ x: 12, y: 6, scale: 1.06 }} style={{ position: 'absolute', left: -30, right: -30, top: -30, bottom: -30 }}>
          <Glows spots={[['22%', '32%', '40%', '#A4F5DF', 0.46], ['78%', '28%', '40%', '#D4BCFF', 0.48], ['52%', '84%', '36%', '#FFCEE8', 0.38]]} />
        </Drift>
        <Svg width="100%" height="100%" viewBox="0 0 400 120" preserveAspectRatio="none" style={[StyleSheet.absoluteFillObject, { opacity: 0.3 }]}>
          <Path d="M0 78 Q90 30 190 66 T400 44 L400 120 L0 120 Z" fill="rgba(255,253,251,0.32)" />
          <Path d="M0 95 Q110 56 225 84 T400 72 L400 120 L0 120 Z" fill="rgba(182,250,229,0.3)" />
        </Svg>
      </View>
    );
  }

  if (effect === 'blossom') {
    const petals = compact
      ? [
          { left: '14%', top: '18%', r: '-18deg', s: 12 },
          { left: '72%', top: '24%', r: '22deg', s: 13 },
          { left: '46%', top: '65%', r: '10deg', s: 11 },
        ]
      : [
          { left: '12%', top: '16%', r: '-18deg', s: 14 },
          { left: '28%', top: '66%', r: '26deg', s: 12 },
          { left: '54%', top: '16%', r: '14deg', s: 13 },
          { left: '72%', top: '70%', r: '-24deg', s: 14 },
          { left: '86%', top: '22%', r: '30deg', s: 13 },
        ];
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { overflow: 'hidden' }]}>
        <Glows spots={[['86%', '18%', '44%', '#FFDEEB', 0.32], ['12%', '84%', '42%', '#FFEDE0', 0.22]]} />
        {petals.map((p, idx) => (
          <View key={idx} style={{ position: 'absolute', left: p.left, top: p.top, transform: [{ rotate: p.r }] }}>
            <Drift duration={5200} delay={idx * 350} active={!compact} from={{ y: -2, rotate: '-10deg', opacity: 0.7 }} to={{ x: 6, y: 8, rotate: '14deg' }}>
            <Svg width={p.s} height={p.s} viewBox="0 0 24 24">
              <Path d="M12 2 C17 5 20 11 16 18 C14 21 12 22 12 22 C12 22 10 21 8 18 C4 11 7 5 12 2 Z" fill="rgba(255,240,246,0.82)" />
            </Svg>
            </Drift>
          </View>
        ))}
      </View>
    );
  }

  if (effect === 'lunar') {
    const sz = compact ? 76 : 160;
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { overflow: 'hidden' }]}>
        <View style={{ position: 'absolute', right: compact ? -18 : -16, top: compact ? -18 : -28, opacity: 0.55 }}>
          <Svg width={sz} height={sz} viewBox="0 0 180 180">
            <Circle cx="90" cy="90" r="68" fill="none" stroke="#FFF8DE" strokeWidth="1.8" strokeDasharray="4 6" />
            <Circle cx="90" cy="22" r="4.5" fill="#FFF8DE" />
            <Circle cx="32" cy="126" r="3" fill="#FFF8DE" />
          </Svg>
        </View>
      </View>
    );
  }

  // 'prism'
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, { overflow: 'hidden' }]}>
      <Drift duration={7500} active={!compact} from={{ x: -18, opacity: 0.78 }} to={{ x: 18 }} style={{ position: 'absolute', left: -40, right: -40, top: 0, bottom: 0 }}>
        <Gradient stops={[[0.12, '#FFDCF2', 0.08], [0.32, '#FFFAD6', 0.34], [0.52, '#C4F8EE', 0.3], [0.72, '#E0D2FF', 0.32], [0.9, '#FFDCF2', 0.08]]} />
      </Drift>
    </View>
  );
});
