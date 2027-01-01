import React from 'react';
import { Text } from 'react-native';

let FeatherIcon = null;
try {
  // React Native Vector Icons (Feather set)
  FeatherIcon = require('react-native-vector-icons/Feather').default;
} catch {
  FeatherIcon = null;
}

const FALLBACK_GLYPH = {
  droplet: '💧',
  bell: '🔔',
  'bell-off': '🔕',
  check: '✓',
  plus: '+',
  minus: '−',
  'rotate-ccw': '↺',
  'chevron-down': '▾',
  'chevron-up': '▴',
  'arrow-right': '→',
  'arrow-left': '←',
  sun: '☀',
  moon: '☾',
  'message-circle': '💬',
  heart: '♥',
  clock: '◷',
  send: '➤',
  sparkles: '✦',
  calendar: '▦',
  users: '👥',
  lock: '🔒',
  shield: '🛡',
  x: '✕',
  'file-text': '📄',
  'help-circle': '?',
  info: 'ⓘ',
  'chevron-right': '›',
  mic: '🎙',
  'mic-off': '🔇',
  globe: '🌐',
  sliders: '⚙',
  'external-link': '↗',
  'shield-alert': '⚠',
  thermometer: '🌡',
  zap: '⚡',
  activity: '〰',
};

export function AppIcon({ name, size = 18, color = '#1C182B', style }) {
  if (FeatherIcon) {
    return <FeatherIcon name={name} size={size} color={color} style={style} />;
  }
  return (
    <Text style={[{ fontSize: size * 0.9, color, lineHeight: size * 1.1 }, style]}>
      {FALLBACK_GLYPH[name] || '•'}
    </Text>
  );
}
