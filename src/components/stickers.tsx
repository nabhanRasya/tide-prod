import React, {useId} from 'react';
import {STICKER_IDS} from '../lib/stickerIds';
import {Pop} from './motion';
import {BText, C, Rough} from './theme';

export {STICKER_IDS};

// Gaya stiker mengikuti maskot: badan gradasi lembut tanpa garis tinta, mata kapsul putih miring,
// kilap di kiri atas, dan tepi die-cut putih.
const TONES = {
  coral: ['#FF6B7A', '#FFB3A8'],
  amber: ['#FFAE1F', '#FFDF7E'],
  mint: ['#32C48F', '#A8EBC9'],
  rose: ['#F76FC0', '#FFB8CF'],
  indigo: ['#6674D6', '#C2CAF8'],
  sky: ['#3EA6F4', '#AEDCF9'],
  teal: ['#1EA896', '#9DE7D8'],
  orange: ['#F58A2E', '#FFD08A'],
  cocoa: ['#8A5A48', '#C99A7E'],
} as const;

type Layer =
  | ['g', string, keyof typeof TONES] // badan bergradasi
  | ['f', string, string, number?] // detail isi datar
  | ['l', string, string, number?] // garis membulat
  | ['e', number, number]; // sepasang mata maskot

export const STICKERS: Record<string, [string, Layer[]]> = {
  hati: ['Hati', [
    ['g', 'M20 35 C9 28 3 20 5 13 C8 4 17 5 20 11 C23 5 32 4 35 13 C37 20 31 28 20 35 Z', 'rose'],
    ['e', 20, 19],
  ]],
  bunga: ['Bunga', [
    ['g', 'M20 10 C22 3 34 4 32 14 C39 15 39 26 32 27 C33 35 23 37 20 30 C17 37 7 35 8 27 C1 26 1 15 8 14 C6 4 18 3 20 10 Z', 'rose'],
    ['e', 20, 20],
  ]],
  bintang: ['Bintang', [
    ['g', 'M16.4 9 Q20 2 23.600 9 Q25.500 13 30 13.600 Q36 15.400 32 21 Q29.700 24.500 30.200 29.500 Q30.800 35.500 24.400 33 Q20 31.400 15.600 33 Q9.200 35.500 9.800 29.500 Q10.300 24.500 8 21 Q4 15.400 10 13.600 Q14.500 13 16.400 9 Z', 'amber'],
    ['e', 20, 22],
  ]],
  teh: ['Teh hangat', [
    ['l', 'M30 20 q8 0 5 7 q-2 4 -8 3', '#32C48F', 3.4],
    ['l', 'M15 11 q-3 -4 0 -8 M24 11 q-3 -4 0 -8', '#A8EBC9', 2.6],
    ['g', 'M7 16 H31 C32 29 27 36 19 36 C11 36 6 29 7 16 Z', 'mint'],
    ['e', 19, 25],
  ]],
  mahkota: ['Mahkota', [
    ['g', 'M8 33 C6 26 4 15 5 11 C6 8 9 10 13 17 L18 8 C19 6 21 6 22 8 L27 17 C31 10 34 8 35 11 C36 15 34 26 32 33 C24 36 16 36 8 33 Z', 'amber'],
    ['e', 20, 25],
  ]],
  permata: ['Permata', [
    ['g', 'M12 7 H28 Q30 7 32 10 L36 16 Q37 18 35 20 L23 34 Q20 37 17 34 L5 20 Q3 18 4 16 L8 10 Q10 7 12 7 Z', 'sky'],
    ['f', 'M12 7 H28 L33 15 H7 Z', '#FFFFFF', 0.3],
    ['e', 20, 21],
  ]],
  matahari: ['Matahari', [
    ['g', 'M33.600 20 Q35.600 26.400 29.600 29.600 Q26.400 35.600 20 33.600 Q13.600 35.600 10.400 29.600 Q4.400 26.400 6.400 20 Q4.400 13.600 10.400 10.400 Q13.600 4.400 20 6.400 Q26.400 4.400 29.600 10.400 Q35.600 13.600 33.600 20 Z', 'amber'],
    ['e', 20, 20],
  ]],
  pelangi: ['Pelangi', [
    ['g', 'M3 30 C3 2 37 2 37 30 H30 C30 14 10 14 10 30 Z', 'coral'],
    ['g', 'M8 30 C8 9 32 9 32 30 H27 C27 17 13 17 13 30 Z', 'amber'],
    ['g', 'M12 30 C12 13 28 13 28 30 Z', 'mint'],
    ['e', 20, 25],
  ]],
  roket: ['Roket', [
    ['g', 'M13 22 C7 25 6 30 7 34 C11 33 14 31 15 29 Z M27 22 C33 25 34 30 33 34 C29 33 26 31 25 29 Z', 'coral'],
    ['g', 'M16 31 Q20 40 24 31 Z', 'orange'],
    ['g', 'M20 3 C29 9 31 22 26 32 H14 C9 22 11 9 20 3 Z', 'indigo'],
    ['e', 20, 19],
  ]],
  kompres: ['Kompres', [
    ['g', 'M15 4 H25 Q26 4 26 6 V10 Q33 13 33 20 V29 Q33 36 20 36 Q7 36 7 29 V20 Q7 13 14 10 V6 Q14 4 15 4 Z', 'coral'],
    ['f', 'M20 33 c-7 -4 -3.500 -9 0 -5 c3.500 -4 7 1 0 5 Z', '#FFFFFF', 0.75],
    ['e', 20, 20],
  ]],
  tidur: ['Tidur', [
    ['g', 'M24 5 C12 4 4 13 5 22 C6 31 13 36 21 36 C28 36 33 32 35 26 C24 29 15 20 24 5 Z', 'indigo'],
    ['l', 'M28 8 h6 l-6 7 h6', '#6674D6', 2.4],
    ['l', 'M9 22 q2.500 2.500 5 0 M17 26 q2.500 2.500 5 0', '#FFFFFF', 2],
  ]],
  stroberi: ['Stroberi', [
    ['g', 'M20 36 C9 31 4 20 7 14 C10 9 16 10 20 12 C24 10 30 9 33 14 C36 20 31 31 20 36 Z', 'coral'],
    ['g', 'M20 14 C15 14 12 12 10 9 C14 8 16 8 18 9 C18 6 19 4 20 3 C21 4 22 6 22 9 C24 8 26 8 30 9 C28 12 25 14 20 14 Z', 'mint'],
    ['e', 20, 22],
  ]],
  cokelat: ['Cokelat', [
    ['g', 'M12 4 H28 Q32 4 32 8 V32 Q32 36 28 36 H12 Q8 36 8 32 V8 Q8 4 12 4 Z', 'cocoa'],
    ['l', 'M20 7 V15 M12 12 H28', '#E8C9B5', 1.6],
    ['g', 'M8 19 Q20 16 32 19 V32 Q32 36 28 36 H12 Q8 36 8 32 Z', 'indigo'],
    ['e', 20, 27],
  ]],
  daun: ['Daun', [
    ['g', 'M7 33 C3 17 15 4 35 5 C37 24 24 38 7 33 Z', 'mint'],
    ['l', 'M7 33 Q11 29 13 27', '#32C48F', 2.6],
    ['e', 21, 19],
  ]],
  kucing: ['Kucing', [
    ['g', 'M7 8 Q7 4 11 6 L16 11 Q20 10 24 11 L29 6 Q33 4 33 8 L34 22 Q34 35 20 35 Q6 35 6 22 Z', 'orange'],
    ['f', 'M9.500 10 L13 13 L10 15 Z M30.500 10 L27 13 L30 15 Z', '#FFFFFF', 0.55],
    ['e', 20, 22],
    ['l', 'M8 25 l5 1 M8 30 l5 -2 M32 25 l-5 1 M32 30 l-5 -2', '#FFFFFF', 1.2],
  ]],
  balon: ['Balon', [
    ['l', 'M20 31 q-4 3 0 6', '#6674D6', 1.8],
    ['g', 'M20 3 C32 3 35 16 28 24 C25 28 22 29 20 29 C18 29 15 28 12 24 C5 16 8 3 20 3 Z', 'indigo'],
    ['g', 'M20 28 l-3 4 h6 Z', 'indigo'],
    ['e', 20, 16],
  ]],
  awan: ['Awan', [
    ['l', 'M13 33 l-1.500 3 M21 33 l-1.500 3 M29 33 l-1.500 3', '#3EA6F4', 2.6],
    ['g', 'M11 29 C3 29 2 17 11 16 C12 5 28 4 30 15 C39 14 40 29 30 29 Z', 'sky'],
    ['e', 20, 20],
  ]],
  buku: ['Buku', [
    ['g', 'M10 5 H30 Q34 5 34 9 V31 Q34 35 30 35 H10 Q6 35 6 31 V9 Q6 5 10 5 Z', 'teal'],
    ['l', 'M11 7 V33', '#FFFFFF', 1.8],
    ['g', 'M24 5 v12 l-3 -3 -3 3 V5 Z', 'rose'],
    ['e', 22, 25],
  ]],
  donat: ['Donat', [
    ['g', 'M20 5 C29 5 35 12 35 20 C35 29 28 35 20 35 C11 35 5 29 5 20 C5 11 12 5 20 5 Z', 'orange'],
    ['g', 'M20 6 C29 6 34 12 34 20 q-3 5 -7 1 q-3 5 -7 2 q-4 4 -7 0 q-4 2 -7 -3 C6 12 11 6 20 6 Z', 'rose'],
    ['l', 'M10 14 l2 2 M30 14 l-2 2 M19 9 h3', '#FFFFFF', 1.8],
    ['e', 20, 16],
  ]],
  tetes: ['Tetes', [
    ['g', 'M20 4 C25 4 34 17 34 24 C34 31 28 36 20 36 C12 36 6 31 6 24 C6 17 15 4 20 4 Z', 'sky'],
    ['e', 20, 24],
  ]],
  botol: ['Botol', [
    ['g', 'M15 3 H25 V9 H15 Z', 'indigo'],
    ['g', 'M15 8 H25 Q31 10 31 16 V31 Q31 36 26 36 H14 Q9 36 9 31 V16 Q9 10 15 8 Z', 'sky'],
    ['f', 'M11 12 H29 V18 H11 Z', '#FFFFFF', 0.4],
    ['e', 20, 26],
  ]],
  samudra: ['Samudra', [
    ['g', 'M5 22 C10 13 18 15 22 20 C26 24 30 22 35 16 C38 28 32 36 20 36 C9 36 3 30 5 22 Z', 'sky'],
    ['g', 'M11 4 Q12 9 17 10 Q12 11 11 16 Q10 11 5 10 Q10 9 11 4 Z', 'amber'],
    ['e', 20, 27],
  ]],
};

export const Sticker = React.memo(function Sticker({
  id,
  size = 40,
  locked = false,
}: {
  id: string;
  size?: number;
  locked?: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const def = STICKERS[id];
  if (!def) return null;
  const layers = def[1];
  const tones = Array.from(new Set(layers.flatMap((l) => (l[0] === 'g' ? [l[2]] : []))));

  return (
    <svg
      width={size}
      height={size}
      viewBox="-4 -4 48 48"
      aria-label={`Stiker ${def[0]}${locked ? ', terkunci' : ''}`}
      style={{display: 'block', filter: locked ? 'none' : 'drop-shadow(0 2px 3px rgba(60, 30, 120, 0.22))'}}
    >
      {!locked && (
        <defs>
          {tones.map((t) => (
            <radialGradient key={t} id={`stk-${uid}-${t}`} cx="15" cy="11" r="30" gradientUnits="userSpaceOnUse">
              <stop offset="0.1" stopColor={TONES[t][0]} />
              <stop offset="1" stopColor={TONES[t][1]} />
            </radialGradient>
          ))}
        </defs>
      )}

      {/* Tepi die-cut putih */}
      {layers.map((l, i) =>
        l[0] === 'g' || l[0] === 'l' ? (
          <path
            key={i}
            d={l[1]}
            fill={l[0] === 'g' ? '#FFFFFF' : 'none'}
            stroke="#FFFFFF"
            strokeWidth={l[0] === 'g' ? 5 : (l[3] ?? 2) + 3.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null,
      )}

      {layers.map((l, i) => {
        if (l[0] === 'e') {
          return (
            <g key={i} fill="#FFFFFF">
              {[l[1] - 4, l[1] + 4].map((x) => (
                <rect key={x} x={-1.6} y={-3.4} width={3.2} height={6.8} rx={1.6} transform={`translate(${x} ${l[2]}) rotate(-14)`} />
              ))}
            </g>
          );
        }
        if (l[0] === 'g') {
          return <path key={i} d={l[1]} fill={locked ? '#CFC9DF' : `url(#stk-${uid}-${l[2]})`} />;
        }
        if (l[0] === 'f') {
          return <path key={i} d={l[1]} fill={l[2]} fillOpacity={l[3] ?? 1} />;
        }
        // Garis putih tetap putih saat terkunci; garis berwarna ikut abu.
        const color = locked && l[2] !== '#FFFFFF' ? '#BDB5D1' : l[2];
        return (
          <path key={i} d={l[1]} fill="none" stroke={color} strokeWidth={l[3] ?? 2} strokeLinecap="round" strokeLinejoin="round" />
        );
      })}
    </svg>
  );
});

export const LiveSticker = React.memo(function LiveSticker({
  id,
  size = 52,
  speed = 1,
}: {
  id: string;
  size?: number;
  speed?: number;
}) {
  const dur = `${(2.6 / Math.max(0.3, speed)).toFixed(2)}s`;
  return (
    <span className="bk-sticker-live" style={{'--bk-dur': dur} as React.CSSProperties}>
      <Sticker id={id} size={size} />
    </span>
  );
});

// Lencana stiker favorit di pojok foto profil (navbar, utas, komentar).
export function WithSticker({
  id,
  size = 18,
  children,
}: {
  id?: string | null;
  size?: number;
  children: React.ReactNode;
}) {
  if (!id || !STICKERS[id]) return <>{children}</>;
  return (
    <span style={{position: 'relative', display: 'inline-flex', flexShrink: 0}}>
      {children}
      <span
        style={{
          position: 'absolute',
          right: -size * 0.3,
          bottom: -size * 0.25,
          display: 'flex',
          padding: 1,
          borderRadius: 99,
          backgroundColor: '#FFFFFF',
          boxShadow: `0 2px 6px -1px rgba(36, 28, 64, 0.3)`,
          pointerEvents: 'none',
        }}
      >
        <Sticker id={id} size={size} />
      </span>
    </span>
  );
}

export function StickerPicker({
  ids,
  value,
  onPick,
}: {
  ids: string[];
  value?: string | null;
  onPick: (id: string | null) => void;
}) {
  const gridClass =
    ids.length === 5
      ? 'grid grid-cols-5 gap-1 sm:grid-cols-6 sm:gap-1.5'
      : ids.length === 6
        ? 'grid grid-cols-3 gap-1.5 sm:grid-cols-6'
        : 'grid grid-cols-4 gap-1.5 sm:grid-cols-6';
  return (
    <div className={gridClass}>
      {ids.map((id) => {
        const selected = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={selected}
            onClick={() => onPick(selected ? null : id)}
            className="bk-press cursor-pointer"
            style={{
              position: 'relative',
              minHeight: 60,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              padding: '5px 4px',
              background: 'transparent',
              border: 'none',
            }}
          >
            {selected && <Rough fill={C.blush} radius={14} />}
            <Pop on={selected} style={{position: 'relative'}}>
              {selected ? <LiveSticker id={id} size={34} /> : <Sticker id={id} size={34} />}
            </Pop>
            <BText
              variant="caption2"
              weight={selected ? 700 : 500}
              color={selected ? C.ink : C.soft}
              style={{position: 'relative'}}
            >
              {STICKERS[id]?.[0]}
            </BText>
          </button>
        );
      })}
    </div>
  );
}
