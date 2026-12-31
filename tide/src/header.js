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
  <IconButton name="trophy" label={`Misi pencapaian, ${count} selesai`} fill={C.card} badge={count} onPress={onPress} />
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
        width: 38,
        height: 38,
        borderRadius: 99,
        borderWidth: 1.5,
        borderColor: active ? C.berry : C.line,
        backgroundColor: active ? C.lilac : C.card,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {safeUrl ? (
        <Image source={{ uri: safeUrl }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <BText title size={18} color={active ? C.berry : C.ink}>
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
          width: 38,
          height: 38,
          borderRadius: 13,
          borderWidth: 1,
          borderColor: open ? C.berry : C.line,
          backgroundColor: open ? C.berry : C.card,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Svg width={18} height={18} viewBox="0 0 20 20">
          {[
            [6, 6],
            [14, 6],
            [6, 14],
            [14, 14],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={2.7} fill={open ? '#FFFFFF' : C.ink} />
          ))}
        </Svg>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(30,18,48,0.28)', alignItems: 'flex-end', paddingTop: 94, paddingHorizontal: 14, paddingBottom: 24 }}>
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
                    <View style={{ paddingHorizontal: 10, paddingTop: 6, paddingBottom: 4 }}>
                      <BText size={11.5} weight={700} color={C.soft} style={{ textTransform: 'uppercase', letterSpacing: 0.6 }}>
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
                      gap: 10,
                      padding: 9,
                      borderRadius: 16,
                      backgroundColor: it.active ? C.lilac : 'transparent',
                    }}
                  >
                    <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: it.tint, alignItems: 'center', justifyContent: 'center' }}>
                      {it.icon}
                    </View>
                    <View style={{ flex: 1 }}>
                      <BText size={15.5} weight={800}>{it.label}</BText>
                      <BText size={12.5} color={C.soft}>{it.hint}</BText>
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 6, minHeight: 50 }}>
        {left}
        <View style={{ flex: 1, minWidth: 0 }}>
          <BText title size={lines > 1 ? 20 : 23} numberOfLines={lines > 1 ? 2 : 1}>
            {title}
          </BText>
          {!!subtitle && (
            <BText
              size={lines > 1 ? 15.5 : 14}
              weight={lines > 1 ? 800 : 600}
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
    <View style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 10, backgroundColor: 'transparent' }}>
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 8,
          paddingVertical: 6,
          backgroundColor: C.card,
          borderWidth: 1,
          borderColor: C.line,
          borderRadius: 24,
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
              style={{ flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center' }}
            >
              <View
                style={{
                  width: 46,
                  height: 34,
                  borderRadius: 13,
                  backgroundColor: active ? C.lilac : 'transparent',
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
                    width: 12,
                    height: 2.5,
                    borderRadius: 99,
                    backgroundColor: C.berry,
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
      <View style={{ flexDirection: 'row', gap: 5 }}>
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
                paddingVertical: 6,
                gap: 1,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <Rough fill={now ? C.berry : C.paper} stroke={now ? 'none' : C.line} radius={16} shadow={now ? 1.8 : 0} />
              <BText size={13} color={now ? C.onBerry : C.soft}>
                {dayName(d).slice(0, 3)}
              </BText>
              <BText size={18} tabular weight={800} color={now ? C.onBerry : C.ink}>
                {Number(d.slice(8))}
              </BText>
              <View
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 3,
                  backgroundColor: now && kind ? C.onBerry : (kind && DOT[kind]) || 'transparent',
                }}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
});
