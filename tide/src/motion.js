import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const native = Platform.OS !== 'web';

let reduced = false;
AccessibilityInfo.isReduceMotionEnabled().then((v) => { reduced = v; }).catch(() => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (v) => { reduced = v; });

export function useEnter(delay = 0, duration = 420) {
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) {
      v.setValue(1);
      return;
    }
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: native });
    a.start();
    return () => a.stop();
  }, [delay, duration, v]);
  return v;
}

export function FadeIn({ children, delay = 0, x = 0, y = 14, scale = 1, style }) {
  const v = useEnter(delay);
  const mix = (from, to) => v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateX: mix(x, 0) }, { translateY: mix(y, 0) }, { scale: mix(scale, 1) }] }]}>
      {children}
    </Animated.View>
  );
}

export const Stagger = ({ children, style }) => (
  <View style={style}>
    {React.Children.toArray(children).map((c, i) => (
      <FadeIn key={c.key ?? i} delay={Math.min(i, 6) * 70}>{c}</FadeIn>
    ))}
  </View>
);

export function Pop({ on, children }) {
  const v = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!on || reduced) return;
    v.setValue(0.65);
    Animated.spring(v, { toValue: 1, friction: 4, tension: 170, useNativeDriver: native }).start();
  }, [on, v]);
  return <Animated.View style={{ transform: [{ scale: v }] }}>{children}</Animated.View>;
}

export function usePress() {
  const v = useRef(new Animated.Value(1)).current;
  const to = (toValue) => {
    if (!reduced) {
      Animated.spring(v, { toValue, friction: 5, tension: 220, useNativeDriver: native }).start();
    }
  };
  return {
    style: { transform: [{ scale: v }] },
    onPressIn: () => to(0.95),
    onPressOut: () => to(1),
  };
}

export function GrowBar({ fraction, color, height = 9, delay = 0 }) {
  const v = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  const clamped = Math.max(0, Math.min(1, Number(fraction) || 0));
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 600, delay, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [delay, v]);
  return (
    <View style={{ height, borderRadius: 999, backgroundColor: '#ECE8FA', overflow: 'hidden' }}>
      <Animated.View
        style={{
          height: '100%',
          borderRadius: 999,
          backgroundColor: color,
          width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', `${clamped * 100}%`] }),
        }}
      />
    </View>
  );
}

export function TypingDots({ color }) {
  const dots = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;
  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.stagger(
        150,
        dots.map((d) =>
          Animated.sequence([
            Animated.timing(d, { toValue: -5, duration: 240, useNativeDriver: native }),
            Animated.timing(d, { toValue: 0, duration: 240, useNativeDriver: native }),
          ]),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [dots]);
  return (
    <View accessibilityLabel="Sedang mengetik" style={{ flexDirection: 'row', gap: 6, paddingVertical: 4 }}>
      {dots.map((d, i) => (
        <Animated.View
          key={i}
          style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, transform: [{ translateY: d }] }}
        />
      ))}
    </View>
  );
}

export function Slider({ index, count, color }) {
  const [width, setWidth] = useState(0);
  const v = useRef(new Animated.Value(index)).current;
  useEffect(() => {
    if (reduced) {
      v.setValue(index);
      return;
    }
    Animated.spring(v, { toValue: index, friction: 8, tension: 90, useNativeDriver: native }).start();
  }, [index, v]);
  const tab = width / Math.max(1, count);
  return (
    <View pointerEvents="none" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ position: 'absolute', left: 0, right: 0, top: 7, height: 34 }}>
      {width > 0 && (
        <Animated.View
          style={{
            position: 'absolute',
            left: tab / 2 - 28,
            transform: [{ translateX: v.interpolate({ inputRange: [0, Math.max(1, count - 1)], outputRange: [0, tab * Math.max(1, count - 1)] }) }],
          }}
        >
          <Svg width={56} height={32} viewBox="0 0 62 36">
            <Path d="M17 3 C28 1 45 2 52 6 C62 11 62 25 51 31 C41 36 20 35 11 31 C1 25 1 11 11 6 C17 3 25 2 33 3" fill={color} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

export function useLoop(duration, delay = 0, active = true) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active || reduced) return;
    const step = (toValue) => Animated.timing(v, { toValue, duration: duration / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: native });
    const loop = Animated.loop(Animated.sequence([step(1), step(0)]));
    const timer = setTimeout(() => loop.start(), delay);
    return () => { clearTimeout(timer); loop.stop(); };
  }, [active, delay, duration, v]);
  return v;
}

export function useClock(active = true, fps = 24) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!active) return;
    let frame;
    let last = 0;
    const start = Date.now();
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const now = Date.now();
      if (reduced || now - last < 1000 / fps) return;
      last = now;
      setT((now - start) / 1000);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, fps]);
  return t;
}

export const touch = { x: 0, y: 0, at: 0 };
const track = (x, y) => { touch.x = x; touch.y = y; touch.at = Date.now(); };
export const touchProps = {
  onTouchStart: (e) => track(e.nativeEvent.pageX, e.nativeEvent.pageY),
  onTouchMove: (e) => track(e.nativeEvent.pageX, e.nativeEvent.pageY),
};
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  ['pointerdown', 'pointermove'].forEach((n) => window.addEventListener(n, (e) => track(e.clientX, e.clientY), { passive: true }));
  window.addEventListener('touchmove', (e) => e.touches?.[0] && track(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
}
