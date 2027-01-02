import React from 'react';
import { Pressable, View } from 'react-native';
import { GROUPS, missions, profileBgMissions } from './achievements';
import { Mascot } from './doodles';
import { FadeIn, GrowBar } from './motion';
import { ProfileBgEffectLayer } from './profileBgEffects';
import { LiveSticker, Sticker, STICKERS } from './stickers';
import { BText, C, CARD_THEMES, GAP, Glyph, Sketch } from './theme';

export function Missions({
  data,
  themeMood = 'rose',
  activeBg = 'classic',
  onUseBg,
  onGoTab,
  onShareApp,
}) {
  const list = missions(data);
  const got = list.filter((m) => m.got).length;
  const next = list.filter((m) => !m.got).sort((a, b) => b.value / b.target - a.value / a.target)[0];
  const bgList = profileBgMissions(data, got);
  const bgUnlockedCount = bgList.filter((b) => b.got).length;
  const theme = CARD_THEMES[themeMood] || CARD_THEMES.rose;

  const triggerAction = (actionTab) => {
    if (!actionTab) return;
    if (actionTab === 'share_app') onShareApp?.();
    else if (['Beranda', 'Komunitas', 'Curhat'].includes(actionTab)) onGoTab?.(actionTab);
  };

  return (
    <FadeIn style={{ gap: GAP + 6 }}>
      <BText variant="footnote" color={C.soft}>
        Selesaikan misi untuk membuka {list.length} stiker lucu & efek latar profil spesial.
      </BText>

      <Sketch fill={C.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mascot phase="misi" size={84} />
          <View style={{ flex: 1 }}>
            <BText title variant="title2" tabular>{got} dari {list.length}</BText>
            <BText style={{ marginBottom: 6 }}>misi stiker selesai</BText>
            <GrowBar fraction={got / list.length} color={C.berry} height={9} />
          </View>
        </View>
        {!!next && (
          <BText variant="subheadline" color={C.soft} style={{ marginTop: 8 }}>
            Paling dekat: {next.how.toLowerCase()} untuk stiker {STICKERS[next.art]?.[0]}.
          </BText>
        )}
      </Sketch>

      {data.example && (
        <BText variant="subheadline" color={C.soft}>
          Data contoh tidak dihitung. Mulai catat untuk membuka stiker.
        </BText>
      )}

      {/* Efek Latar Profil Spesial */}
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Glyph name="trophy" size={20} color={C.berry} />
            <BText title variant="title3">Efek latar profil spesial</BText>
          </View>
          <BText variant="footnote" color={C.soft} tabular>{bgUnlockedCount}/{bgList.length} efek terbuka</BText>
        </View>

        {bgList.map((item) => {
          const isEquipped = activeBg === item.id;
          const actionLabel =
            item.actionTab === 'Komunitas'
              ? 'Buat utas'
              : item.actionTab === 'share_app'
                ? 'Bagikan Tide'
                : item.actionTab === 'Curhat'
                  ? 'Sapa Binar'
                  : 'Mulai catat';

          return (
            <Sketch key={item.id} pad={12} lift={2} fill={C.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 66,
                    height: 66,
                    borderRadius: 16,
                    overflow: 'hidden',
                    backgroundColor: theme.bgMid,
                    borderWidth: 1.5,
                    borderColor: C.line,
                    opacity: item.got ? 1 : 0.72,
                  }}
                >
                  <ProfileBgEffectLayer effect={item.id} compact />
                  {!item.got && (
                    <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(28,16,42,0.42)', alignItems: 'center', justifyContent: 'center' }}>
                      <Glyph name="lock" size={18} color="#FFFFFF" />
                    </View>
                  )}
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <BText variant="callout" weight={800}>{item.name}</BText>
                    {isEquipped && item.got && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.muted, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
                        <Glyph name="check" size={11} color={C.leaf} width={3} />
                        <BText variant="caption2" weight={800} color={C.leaf}>Dipakai</BText>
                      </View>
                    )}
                  </View>
                  <BText variant="footnote" color={C.soft}>{item.how}</BText>

                  <View style={{ marginTop: 8, alignSelf: 'flex-start' }}>
                    {item.got ? (
                      onUseBg && (
                        <Pressable
                          onPress={onUseBg}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor: C.line,
                            backgroundColor: C.muted,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                          }}
                        >
                          <BText variant="caption1" weight={800} color={C.ink}>
                            {isEquipped ? 'Lihat di profil' : 'Pakai di profil'}
                          </BText>
                        </Pressable>
                      )
                    ) : (
                      item.actionTab && (
                        <Pressable
                          onPress={() => triggerAction(item.actionTab)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            borderRadius: 999,
                            borderWidth: 1,
                            borderColor: C.line,
                            backgroundColor: C.muted,
                            paddingHorizontal: 12,
                            paddingVertical: 6,
                          }}
                        >
                          <BText variant="caption1" weight={800} color={C.ink}>{actionLabel}</BText>
                        </Pressable>
                      )
                    )}
                  </View>
                </View>
              </View>
            </Sketch>
          );
        })}
      </View>

      {GROUPS.map((group) => (
        <View key={group} style={{ gap: 12 }}>
          <BText title variant="title3">{group}</BText>
          {list.filter((m) => m.group === group).map((m) => (
            <Sketch key={m.id} pad={11} lift={2} fill={C.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ width: 48, alignItems: 'center', justifyContent: 'center' }}>
                  {m.got ? <LiveSticker id={m.art} size={46} /> : <Sticker id={m.art} size={46} locked />}
                </View>
                <View style={{ flex: 1 }}>
                  <BText variant="body" weight={800}>{m.name}</BText>
                  <BText variant="subheadline" color={C.soft}>{m.how}</BText>
                  {!m.got && (
                    <View style={{ marginTop: 6 }}>
                      <GrowBar fraction={m.value / m.target} color={C.berry} height={8} />
                    </View>
                  )}
                </View>
                {m.got ? (
                  <Glyph name="check" color={C.leaf} size={22} width={3.2} />
                ) : (
                  <BText variant="subheadline" color={C.soft} tabular>{m.value}/{m.target}</BText>
                )}
              </View>
            </Sketch>
          ))}
        </View>
      ))}
    </FadeIn>
  );
}
