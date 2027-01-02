import React, { useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { dayKindWithStats, fmt, fromDay, stats, toDay } from './cycle';
import { TabIcon } from './doodles';
import { Pop } from './motion';
import { safeProfilePhotoUrl } from './photo';
import { BText, C, IconButton, Rough } from './theme';

export const TABS = ['Beranda', 'Komunitas', 'Curhat', 'Kalender', 'Riwayat', 'Atur'];
export const NAV_TABS = TABS.filter((t) => t !== 'Atur');

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const dayName = (d) => HARI[new Date(toDay(d) * 864e5).getUTCDay()];

export const TrophyButton = ({ count, onPress }) => (
  <IconButton name="trophy" label={`Misi pencapaian, ${count} selesai`} fill={C.card} size={34} badge={count} onPress={onPress} />
);

export const ProfileButton = ({ name, photoURL, active, onPress }) => {
  const safeUrl = safeProfilePhotoUrl(photoURL);
  const initial = (name || 'T').slice(0, 1).toUpperCase();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Buka profil"
      style={{
        width: 34,
        height: 34,
        borderRadius: 99,
        borderWidth: 1.5,
        borderColor: active ? C.ink : C.line,
        backgroundColor: active ? C.muted : C.card,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {safeUrl ? (
        <Image source={{ uri: safeUrl }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <BText title variant="subheadline" color={C.ink}>
          {initial}
        </BText>
      )}
    </Pressable>
  );
};

export function MoreMenu({ items }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ position: 'relative' }}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityLabel="Lainnya"
        style={{
          width: 34,
          height: 34,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: open ? C.ink : C.line,
          backgroundColor: open ? C.ink : C.card,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width={16} height={16} viewBox="0 0 20 20">
          {[
            [6, 6],
            [14, 6],
            [6, 14],
            [14, 14],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={2.7} fill={open ? C.paper : C.ink} />
          ))}
        </Svg>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(30,18,48,0.28)', alignItems: 'flex-end', paddingTop: 84, paddingHorizontal: 12, paddingBottom: 24 }}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              width: 256,
              maxHeight: '85%',
              padding: 8,
              borderRadius: 24,
              backgroundColor: C.card,
              borderWidth: 1.5,
              borderColor: C.line,
              shadowColor: '#241C40',
              shadowOpacity: 0.2,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 8,
            }}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {items.map((it) => (
                <React.Fragment key={it.id}>
                  {it.sectionLabel && (
                    <View style={{ paddingHorizontal: 12, paddingTop: 6, paddingBottom: 4 }}>
                      <BText variant="caption2" weight={700} color={C.soft} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
                        {it.sectionLabel}
                      </BText>
                    </View>
                  )}
                  <Pressable
                    onPress={() => {
                      setOpen(false);
                      it.onPress();
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      padding: 8,
                      borderRadius: 16,
                      backgroundColor: it.active ? C.lilac : 'transparent',
                    }}
                  >
                    <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: it.tint, alignItems: 'center', justifyContent: 'center' }}>
                      {it.icon}
                    </View>
                    <View style={{ flex: 1 }}>
                      <BText variant="subheadline" weight={700}>{it.label}</BText>
                      <BText variant="caption1" color={C.soft}>{it.hint}</BText>
                    </View>
                  </Pressable>
                  {it.dividerAfter && (
                    <View style={{ height: 1, backgroundColor: C.line, marginVertical: 6, marginHorizontal: 8 }} />
                  )}
                </React.Fragment>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function AppBar({ left, title, subtitle, right, lines = 1 }) {
  return (
    <View style={{ backgroundColor: 'transparent', paddingBottom: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 6, minHeight: 48 }}>
        {left}
        <View style={{ flex: 1, minWidth: 0 }}>
          <BText title variant={lines > 1 ? 'callout' : 'callout'} numberOfLines={lines > 1 ? 2 : 1}>
            {title}
          </BText>
          {!!subtitle && (
            <BText
              variant="caption1"
              weight={lines > 1 ? 700 : 500}
              color={lines > 1 ? C.ink : C.soft}
              numberOfLines={1}
            >
              {subtitle}
            </BText>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{right}</View>
      </View>
    </View>
  );
}

export function BottomNav({ activeTab, missionsOpen, onSelectTab }) {
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 12, backgroundColor: 'transparent' }}>
      <View
        style={{
          flexDirection: 'row',
          width: '100%',
          maxWidth: 332,
          alignSelf: 'center',
          paddingHorizontal: 6,
          paddingVertical: 4,
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 20,
          shadowColor: '#1F1B2E',
          shadowOpacity: 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
          elevation: 4,
        }}
      >
        {NAV_TABS.map((t) => {
          const active = activeTab === t && !missionsOpen;
          return (
            <Pressable
              key={t}
              onPress={() => onSelectTab(t)}
              accessibilityRole="tab"
              accessibilityLabel={t}
              accessibilityState={{ selected: active }}
              style={{ flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' }}
            >
              <View
                style={{
                  width: 40,
                  height: 30,
                  borderRadius: 12,
                  backgroundColor: active ? C.muted : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Pop on={active}>
                  <TabIcon name={t} on={active} />
                </Pop>
              </View>
              {active && t !== 'Curhat' && (
                <View
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    width: 10,
                    height: 2,
                    borderRadius: 99,
                    backgroundColor: C.ink,
                  }}
                />
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const DOT = {
  period: '#B0527C',
  predicted: '#F58BB0',
  fertile: '#3B8A70',
  ovulation: '#8C7230',
};

const KIND_NAME = {
  period: 'haid',
  predicted: 'prediksi haid',
  fertile: 'masa subur',
  ovulation: 'ovulasi',
};

export const WeekStrip = React.memo(function WeekStrip({ data, today, onPress, compact = false }) {
  const days = useMemo(() => {
    const t = toDay(today);
    const monday = t - ((new Date(t * 864e5).getUTCDay() + 6) % 7);
    const s = stats(data.periods, data.settings);
    return Array.from({ length: 7 }, (_, i) => {
      const d = fromDay(monday + i);
      return { d, kind: dayKindWithStats(d, s, today) };
    });
  }, [data.periods, data.settings, today]);

  return (
    <View accessibilityLabel="Kalender minggu ini" style={{ paddingHorizontal: compact ? 0 : 10, paddingBottom: compact ? 0 : 6 }}>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {days.map(({ d, kind }) => {
          const now = d === today;
          return (
            <Pressable
              key={d}
              onPress={() => onPress(d)}
              accessibilityRole="button"
              accessibilityLabel={`Buka kalender ${fmt(d)}${kind ? `, ${KIND_NAME[kind]}` : ''}`}
              style={({ pressed }) => ({
                flex: 1,
                position: 'relative',
                alignItems: 'center',
                paddingVertical: 4,
                gap: 2,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Rough fill={now ? C.ink : C.card} stroke={now ? 'none' : C.line} radius={11} shadow={now ? 1 : 0} />
              <BText variant="caption2" color={now ? C.paper : C.soft}>
                {dayName(d).slice(0, 3)}
              </BText>
              <BText variant="footnote" tabular weight={700} color={now ? C.paper : C.ink}>
                {Number(d.slice(8))}
              </BText>
              <View
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: 4,
                  backgroundColor: now && kind ? C.paper : (kind && DOT[kind]) || 'transparent',
                }}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});
