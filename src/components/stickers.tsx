import React from 'react';
import {STICKER_IDS} from '../lib/stickerIds';
import {Pop} from './motion';
import {BText, C, Rough} from './theme';

export {STICKER_IDS};

const INK = '#2D243B';
const BLUSH = '#FF8FB3';

const face = (x: number, y: number) =>
  `M${x - 6} ${y} h.3 M${x + 5.7} ${y} h.3 M${x - 3} ${y + 3} q3 3 6 0`;

export const STICKERS: Record<string, [string, Array<[string, string?]>]> = {
  hati: [
    'Hati',
    [
      ['M20 34 C8 26 3 18 7 11 C11 5 18 7 20 13 C23 6 31 5 34 11 C37 19 30 27 20 34 Z', '#FF7BA3'],
      ['M11 13 q2 -3 5 -2'],
      [face(20, 19)],
    ],
  ],
  bunga: [
    'Bunga',
    [
      [
        'M20 14 C16 2 30 3 25 15 C37 10 39 24 26 23 C35 32 22 40 20 27 C17 39 5 32 14 23 C1 25 2 10 15 16 C10 3 23 2 20 14 Z',
        '#FFB7CF',
      ],
      ['M20 14 a6.5 6.5 0 1 0 .1 0 Z', '#FFD966'],
      ['M17.5 19.5 h.3 M22.5 19.5 h.3 M18 22.5 q2 2 4 0'],
    ],
  ],
  bintang: [
    'Bintang',
    [
      ['M20 4 L25 14 L36 15 L28 23 L31 35 L20 29 L9 35 L12 23 L4 15 L15 14 Z', '#FFD45E'],
      [face(20, 21)],
    ],
  ],
  teh: [
    'Teh hangat',
    [
      ['M29 21 q8 0 5 6 q-2 3 -7 2 M15 13 q-3 -4 0 -8 M23 13 q-3 -4 0 -8'],
      ['M8 18 H29 Q29 34 18.5 34 Q8 34 8 18 Z', '#7FD4B0'],
      ['M10 18 H27 V21 H10 Z', '#E9FFF5'],
      [face(18.5, 24.5)],
    ],
  ],
  mahkota: [
    'Mahkota',
    [
      ['M6 31 L4 11 L13 19 L20 7 L27 19 L36 11 L34 31 Z', '#FFD666'],
      ['M7 26 H33'],
      ['M20 17 l3.2 4 -3.2 4 -3.2 -4 Z', '#FF78A5'],
    ],
  ],
  permata: [
    'Permata',
    [
      ['M11 8 H29 L36 17 L20 35 L4 17 Z', '#7AD0FF'],
      ['M4 17 H36 M11 8 L15 17 L20 35 L25 17 L29 8 M15 17 L20 8 L25 17'],
    ],
  ],
  matahari: [
    'Matahari',
    [
      ['M20 2 v5 M20 33 v5 M2 20 h5 M33 20 h5 M7 7 l4 4 M29 29 l4 4 M33 7 l-4 4 M11 29 l-4 4'],
      ['M20 10 a10 10 0 1 0 .1 0 Z', '#FFCC4D'],
      [face(20, 19)],
    ],
  ],
  pelangi: [
    'Pelangi',
    [
      ['M3 29 C3 6 37 6 37 29 H30 C30 16 10 16 10 29 Z', '#FF8BA7'],
      ['M7 29 C7 11 33 11 33 29 H29 C29 17 11 17 11 29 Z', '#FFD966'],
      ['M11 29 C11 16 29 16 29 29 H25 C25 20 15 20 15 29 Z', '#7ED9B8'],
      ['M2 32 q-1 -7 6 -6 q4 -4 7 2 q4 6 -4 7 Z M38 32 q1 -7 -6 -6 q-4 -4 -7 2 q-4 6 4 7 Z', '#FFFFFF'],
    ],
  ],
  roket: [
    'Roket',
    [
      ['M14 26 L7 33 L9 23 Z M26 26 L33 33 L31 23 Z', '#FF789F'],
      ['M16 31 Q20 40 24 31 Z', '#FFB84D'],
      ['M20 3 C29 10 30 22 26 30 H14 C10 22 11 10 20 3 Z', '#F7F5FC'],
      ['M20 12 a4.5 4.5 0 1 0 .1 0 Z', '#7FD0FF'],
    ],
  ],
  kompres: [
    'Kompres',
    [
      ['M15 5 h10 v5 q7 3 7 10 v10 q0 6 -12 6 q-12 0 -12 -6 v-10 q0 -7 7 -10 Z', '#FF99B8'],
      ['M20 30 c-7 -4.5 -3.5 -9.5 0 -5.5 c3.5 -4 7 1 0 5.5 Z', '#FFE3EC'],
      [face(20, 15.5)],
    ],
  ],
  tidur: [
    'Tidur',
    [
      ['M24 5 C6 8 3 30 20 35 C27 37 33 33 35 28 C22 31 15 16 24 5 Z', '#FFD96B'],
      ['M27 8 h6 l-6 7 h6'],
      ['M11 22 q2 2 4 0 M15 28 q3 2 5 -1'],
    ],
  ],
  stroberi: [
    'Stroberi',
    [
      ['M20 36 C8 30 3 18 8 13 C12 9 17 11 20 13 C23 11 28 9 32 13 C37 18 32 30 20 36 Z', '#FF6F91'],
      ['M20 13 L11 9 L18 9 L20 3 L22 9 L29 9 Z', '#62C78B'],
      ['M13 18 h.3 M27 18 h.3 M20 30 h.3'],
      [face(20, 21.5)],
    ],
  ],
  cokelat: [
    'Cokelat',
    [
      ['M9 6 L31 5 L32 34 L8 35 Z', '#9E6B4F'],
      ['M9 14 L31 13 M20 6 L20 14'],
      ['M8 22 L32 21 L32 34 L8 35 Z', '#A78BFA'],
      [face(20, 27)],
    ],
  ],
  daun: [
    'Daun',
    [
      ['M7 33 C5 14 18 4 35 5 C36 24 24 36 7 33 Z', '#74D39B'],
      ['M7 33 L27 13 M15 25 v-7 M21 19 h7'],
    ],
  ],
  kucing: [
    'Kucing',
    [
      ['M7 6 L15 12 Q20 10 26 12 L33 6 L34 22 Q33 34 20 34 Q7 34 6 22 Z', '#FFF9F5'],
      ['M9.5 10 L13 13 L10 15 Z M30.5 10 L27 13 L30 15 Z', '#FFB3C9'],
      [face(20, 21)],
      ['M3 23 l7 1 M3 29 l7 -2 M37 23 l-7 1 M37 29 l-7 -2'],
    ],
  ],
  balon: [
    'Balon',
    [
      ['M20 32 q-4 3 0 5'],
      ['M20 28 l-3 4 h6 Z', '#B79DFF'],
      ['M20 3 C32 3 35 16 28 23 C25 27 22 28 20 28 C18 28 15 27 12 23 C5 16 8 3 20 3 Z', '#B79DFF'],
      ['M13 10 q2 -3 4 -2'],
      [face(20, 16)],
    ],
  ],
  awan: [
    'Awan',
    [
      ['M13 31 l-2 5 M21 31 l-2 5 M29 31 l-2 5'],
      ['M11 28 C3 28 3 16 12 16 C13 6 27 6 29 15 C39 14 39 28 30 28 Z', '#DCEEFF'],
      [face(20, 20)],
    ],
  ],
  buku: [
    'Buku',
    [
      ['M8 5 H31 V35 H8 Q5 35 5 31 V8 Q5 5 8 5 Z', '#7CD6AF'],
      ['M11 5 V35'],
      ['M24 5 v13 l-3 -3 -3 3 V5 Z', '#FF7FA8'],
      [face(21, 25)],
    ],
  ],
  donat: [
    'Donat',
    [
      ['M20 5 C29 5 35 12 35 20 C35 29 28 35 20 35 C11 35 5 29 5 20 C5 11 12 5 20 5 Z', '#E8AE74'],
      [
        'M20 7 C29 7 33 13 33 20 q-3 4 -6 1 q-3 5 -7 2 q-4 4 -7 0 q-4 2 -6 -3 C7 12 12 7 20 7 Z',
        '#FFA6C4',
      ],
      ['M20 15 a4.5 4.5 0 1 0 .1 0 Z', '#FFFFFF'],
      ['M12 14 l2 2 M28 13 l-2 2 M28 20 h-2 M13 22 v-2'],
    ],
  ],
  tetes: [
    'Tetes',
    [
      ['M20 4 C28 14 33 19 33 25 C33 32 27 36 20 36 C13 36 7 32 7 25 C7 19 12 14 20 4 Z', '#73C2FB'],
      ['M13 22 q-1 -4 3 -6'],
      [face(20, 24.5)],
    ],
  ],
  botol: [
    'Botol',
    [
      ['M16 4 H24 V9 H16 Z', '#55B3F3'],
      ['M14 9 H26 Q30 11 30 16 V31 Q30 35 26 35 H14 Q10 35 10 31 V16 Q10 11 14 9 Z', '#DCF2FF'],
      ['M11 22 H29 V31 Q29 34 26 34 H14 Q11 34 11 31 Z', '#6BC2FA'],
      [face(20, 25.5)],
    ],
  ],
  samudra: [
    'Samudra',
    [
      ['M5 24 C10 16 18 16 22 21 C26 26 31 24 35 18 C36 28 31 35 20 35 C9 35 4 30 5 24 Z', '#5FB8F5'],
      ['M9 12 L11 8 L13 12 L17 13 L13 15 L11 19 L9 15 L5 13 Z', '#FFD866'],
      [face(20, 27)],
    ],
  ],
};

const EYES = /^M([\d.]+) ([\d.]+) h\.3 M([\d.]+) [\d.]+ h\.3 M([\d.]+) ([\d.]+) q([\d.-]+) ([\d.-]+) ([\d.-]+) ([\d.-]+)$/;

export const Sticker = React.memo(function Sticker({
  id,
  size = 40,
  locked = false,
}: {
  id: string;
  size?: number;
  locked?: boolean;
}) {
  const def = STICKERS[id];
  if (!def) return null;

  return (
    <svg
      width={size}
      height={size}
      viewBox="-4 -4 48 48"
      aria-label={`Stiker ${def[0]}${locked ? ', terkunci' : ''}`}
      style={{
        display: 'block',
        filter: locked
          ? 'none'
          : 'drop-shadow(0 2px 3px rgba(34, 24, 52, 0.2))',
      }}
    >
      {/* Classic thick white die-cut sticker border */}
      {def[1].map(([d, fill], i) => (
        <path
          key={`die-${i}`}
          d={d}
          fill={fill ? '#FFFFFF' : 'none'}
          stroke="#FFFFFF"
          strokeWidth={fill ? 6.5 : 5.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* Clean illustrated sticker fills & dark ink outlines */}
      {def[1].map(([d, fill], i) => {
        const faceMatch = d.match(EYES);
        if (faceMatch) {
          const lx = Number(faceMatch[1]) + 0.15;
          const ey = Number(faceMatch[2]);
          const rx = Number(faceMatch[3]) + 0.15;
          const mx = Number(faceMatch[4]);
          const my = Number(faceMatch[5]);
          const qx = Number(faceMatch[6]);
          const qy = Number(faceMatch[7]);
          const ex = Number(faceMatch[8]);
          const ey2 = Number(faceMatch[9]);
          const mouthPath = `M${mx} ${my} q${qx} ${qy} ${ex} ${ey2}`;
          return (
            <g key={`face-${i}`}>
              {!locked && (
                <>
                  <ellipse cx={lx - 1.8} cy={ey + 2.4} rx={2.2} ry={1.3} fill={BLUSH} opacity={0.72} />
                  <ellipse cx={rx + 1.8} cy={ey + 2.4} rx={2.2} ry={1.3} fill={BLUSH} opacity={0.72} />
                </>
              )}
              <circle cx={lx} cy={ey} r={1.85} fill={locked ? '#ABA0BE' : INK} />
              <circle cx={rx} cy={ey} r={1.85} fill={locked ? '#ABA0BE' : INK} />
              {!locked && (
                <>
                  <circle cx={lx - 0.55} cy={ey - 0.65} r={0.6} fill="#FFFFFF" />
                  <circle cx={rx - 0.55} cy={ey - 0.65} r={0.6} fill="#FFFFFF" />
                </>
              )}
              <path
                d={mouthPath}
                fill="none"
                stroke={locked ? '#ABA0BE' : INK}
                strokeWidth={1.45}
                strokeLinecap="round"
              />
            </g>
          );
        }

        return (
          <path
            key={`layer-${i}`}
            d={d}
            fill={fill ? (locked ? '#E6E1F0' : fill) : 'none'}
            stroke={locked ? '#ABA0BE' : INK}
            strokeWidth={fill ? 1.5 : 1.45}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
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
              size={11.5}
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
