import React from 'react';
import {GROUPS, missions} from '../lib/achievements';
import {Mascot} from './doodles';
import {FadeIn, GrowBar} from './motion';
import {LiveSticker, Sticker, STICKERS} from './stickers';
import {BText, Button, C, GAP, Glyph, Sketch} from './theme';

export function Missions({
  data,
  onBack,
}: {
  data: any;
  onBack: () => void;
}) {
  const list: any[] = missions(data);
  const got = list.filter((m) => m.got).length;
  const next = list
    .filter((m) => !m.got)
    .sort((a, b) => b.value / b.target - a.value / a.target)[0];

  return (
    <FadeIn style={{display: 'flex', flexDirection: 'column', gap: GAP + 6}}>
      <div className="hidden items-center justify-between md:flex">
        <div>
          <BText title variant="title2" weight={700} style={{display: 'block'}}>
            Misi pencapaian
          </BText>
          <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 2}}>
            Selesaikan misi untuk membuka {list.length} stiker lucu.
          </BText>
        </div>
        <Button label="Kembali" size="sm" onPress={onBack} />
      </div>

      <Sketch fill={C.card} pad={22}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
          <Mascot phase="misi" size={80} />
          <div style={{flex: 1}}>
            <BText title variant="title2" weight={700} tabular style={{display: 'block'}}>
              {got} dari {list.length}
            </BText>
            <BText variant="footnote" style={{display: 'block', marginBottom: 8}}>misi stiker selesai</BText>
            <GrowBar fraction={got / list.length} color={C.berry} height={9} />
          </div>
        </div>
        {!!next && (
          <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 12}}>
            Paling dekat: {next.how.toLowerCase()} untuk stiker {STICKERS[next.art]?.[0]}.
          </BText>
        )}
      </Sketch>

      {data.example && (
        <BText variant="footnote" color={C.soft}>
          Data contoh tidak dihitung. Mulai catat untuk membuka stiker.
        </BText>
      )}

      {GROUPS.map((group: string) => (
        <section key={group} style={{display: 'flex', flexDirection: 'column', gap: 12}}>
          <BText title variant="body" weight={700}>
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
                      <BText variant="callout" weight={700} style={{display: 'block'}}>
                        {m.name}
                      </BText>
                      <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 2}}>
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
                      <BText variant="footnote" weight={600} color={C.soft} tabular style={{flexShrink: 0}}>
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
