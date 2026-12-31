import {Check, Lock, Share2, Palette} from 'lucide-react';
import React from 'react';
import {GROUPS, missions, profileBgMissions} from '../lib/achievements';
import type {ProfileBgEffect, ThemeMood} from '../lib/firebase';
import {Mascot} from './doodles';
import {FadeIn, GrowBar} from './motion';
import {ProfileBgEffectLayer} from './ProfileBgEffectLayer';
import {CARD_THEMES} from '../lib/profileThemes';
import {LiveSticker, Sticker, STICKERS} from './stickers';
import {BText, Button, C, GAP, Glyph, Sketch} from './theme';

export function Missions({
  data,
  onBack,
  themeMood = 'rose',
  activeBg = 'classic',
  onUseBg,
  onGoTab,
  onShareApp,
}: {
  data: any;
  onBack: () => void;
  themeMood?: ThemeMood;
  activeBg?: ProfileBgEffect;
  onUseBg?: () => void;
  onGoTab?: (tab: 'Beranda' | 'Komunitas' | 'Curhat') => void;
  onShareApp?: () => Promise<void>;
}) {
  const list: any[] = missions(data);
  const got = list.filter((m) => m.got).length;
  const next = list
    .filter((m) => !m.got)
    .sort((a, b) => b.value / b.target - a.value / a.target)[0];

  const bgList = profileBgMissions(data, got);
  const bgUnlockedCount = bgList.filter((b: any) => b.got).length;
  const theme = CARD_THEMES[themeMood] || CARD_THEMES.rose;

  const triggerAction = (actionTab: string | null) => {
    if (!actionTab) return;
    if (actionTab === 'share_app') {
      void onShareApp?.();
    } else if (actionTab === 'Beranda' || actionTab === 'Komunitas' || actionTab === 'Curhat') {
      onGoTab?.(actionTab);
    }
  };

  return (
    <FadeIn style={{display: 'flex', flexDirection: 'column', gap: GAP + 6}}>
      <div className="hidden items-center justify-between md:flex">
        <div>
          <BText title size={28} weight={700} style={{display: 'block'}}>
            Misi pencapaian
          </BText>
          <BText size={14.5} color={C.soft} style={{display: 'block', marginTop: 2}}>
            Selesaikan misi untuk membuka {list.length} stiker lucu & efek latar profil spesial.
          </BText>
        </div>
        <Button label="Kembali" size="sm" onPress={onBack} />
      </div>

      <Sketch fill={C.card} pad={22}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
          <Mascot phase="misi" size={80} />
          <div style={{flex: 1}}>
            <BText title size={26} weight={700} tabular style={{display: 'block'}}>
              {got} dari {list.length}
            </BText>
            <BText size={14.5} style={{display: 'block', marginBottom: 8}}>misi stiker selesai</BText>
            <GrowBar fraction={got / list.length} color={C.berry} height={9} />
          </div>
        </div>
        {!!next && (
          <BText size={14} color={C.soft} style={{display: 'block', marginTop: 10}}>
            Paling dekat: {next.how.toLowerCase()} untuk stiker {STICKERS[next.art]?.[0]}.
          </BText>
        )}
      </Sketch>

      {data.example && (
        <BText size={14} color={C.soft}>
          Data contoh tidak dihitung. Mulai catat untuk membuka stiker.
        </BText>
      )}

      {/* Special Profile Background Effects Missions */}
      <section style={{display: 'flex', flexDirection: 'column', gap: 12}}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BText title size={20} weight={700}>
            Efek latar profil spesial
          </BText>
          <BText size={13.5} color={C.soft} tabular>
            {bgUnlockedCount}/{bgList.length} efek terbuka
          </BText>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {bgList.map((item: any) => {
            const isEquipped = activeBg === item.id;
            const actionLabel =
              item.actionTab === 'Komunitas'
                ? 'Buat utas'
                : item.actionTab === 'share_app'
                  ? 'Bagikan Tide'
                  : item.actionTab === 'Curhat'
                    ? 'Sapa Luna'
                    : 'Mulai catat';

            return (
              <Sketch
                key={item.id}
                pad={16}
                lift={1}
                fill={C.card}
              >
                <div className="flex items-center gap-3.5">
                  {/* Live mini preview thumbnail */}
                  <div
                    className="relative shrink-0 overflow-hidden rounded-[14px]"
                    style={{
                      width: 68,
                      height: 68,
                      background: `linear-gradient(135deg, ${theme.bgTop} 0%, ${theme.bgMid} 60%, ${theme.bgBottom} 100%)`,
                      border: `1px solid ${item.got ? C.line : C.line}`,
                      opacity: item.got ? 1 : 0.72,
                    }}
                  >
                    <ProfileBgEffectLayer effect={item.id as ProfileBgEffect} compact />
                    {!item.got && (
                      <div
                        className="absolute inset-0 flex items-center justify-center"
                        style={{backgroundColor: 'rgba(28,16,42,0.42)'}}
                      >
                        <Lock size={18} color="#FFFFFF" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <BText size={16.5} weight={700} style={{display: 'block'}}>
                        {item.name}
                      </BText>
                      {isEquipped && item.got && (
                        <span
                          className="inline-flex items-center gap-1 text-[12px] font-bold"
                          style={{color: C.leaf}}
                        >
                          <Check size={12} strokeWidth={2.8} />
                          Dipakai
                        </span>
                      )}
                    </div>
                    <BText size={13.5} color={C.soft} style={{display: 'block', marginTop: 2}}>
                      {item.how}
                    </BText>

                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {item.got ? (
                        onUseBg && (
                          <button
                            type="button"
                            onClick={onUseBg}
                            className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1"
                            style={{
                              border: `1px solid ${C.line}`,
                              backgroundColor: C.muted,
                              color: C.ink,
                            }}
                          >
                            <Palette size={13} />
                            <BText size={12.5} weight={600} color={C.ink}>
                              {isEquipped ? 'Lihat di profil' : 'Pakai di profil'}
                            </BText>
                          </button>
                        )
                      ) : (
                        item.actionTab && (
                          <button
                            type="button"
                            onClick={() => triggerAction(item.actionTab)}
                            className="bk-press inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1"
                            style={{
                              border: `1px solid ${C.line}`,
                              backgroundColor: C.muted,
                              color: C.ink,
                            }}
                          >
                            {item.actionTab === 'share_app' && <Share2 size={13} />}
                            <BText size={12.5} weight={600} color={C.ink}>
                              {actionLabel}
                            </BText>
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </Sketch>
            );
          })}
        </div>
      </section>

      {GROUPS.map((group: string) => (
        <section key={group} style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          <BText title size={20} weight={700}>
            {group}
          </BText>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {list
              .filter((m) => m.group === group)
              .map((m) => (
                <Sketch key={m.id} pad={16} lift={1} fill={C.card}>
                  <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                    <div
                      style={{
                        width: 48,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {m.got ? (
                        <LiveSticker id={m.art} size={44} speed={0.55} />
                      ) : (
                        <Sticker id={m.art} size={44} locked />
                      )}
                    </div>
                    <div style={{flex: 1, minWidth: 0}}>
                      <BText size={16} weight={700} style={{display: 'block'}}>
                        {m.name}
                      </BText>
                      <BText size={13.5} color={C.soft} style={{display: 'block', marginTop: 1}}>
                        {m.how}
                      </BText>
                      {!m.got && (
                        <div style={{marginTop: 8}}>
                          <GrowBar fraction={m.value / m.target} color={C.berry} height={7} />
                        </div>
                      )}
                    </div>
                    {m.got ? (
                      <span
                        aria-label="Didapat"
                        style={{display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0}}
                      >
                        <Glyph name="check" color={C.leaf} size={22} width={3} />
                      </span>
                    ) : (
                      <BText size={14} weight={600} color={C.soft} tabular style={{flexShrink: 0}}>
                        {m.value}/{m.target}
                      </BText>
                    )}
                  </div>
                </Sketch>
              ))}
          </div>
        </section>
      ))}
    </FadeIn>
  );
}
