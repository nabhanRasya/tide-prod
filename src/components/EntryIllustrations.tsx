import React, {useId} from 'react';
import {Mascot} from './doodles';

// Ilustrasi onboarding (latar dreamy): satu SVG per slide (viewBox 360x260) supaya maskot dan hiasan selalu sejajar
// di semua ukuran. Gerak dipisah: <g> luar untuk posisi, <g> dalam untuk animasi, karena animasi CSS
// menimpa atribut transform SVG.

const INK = '#2D243B';

/** Muncul bergantian lalu melayang pelan. */
function Float({x, y, delay = 0, r = 0, still = false, children}: {x: number; y: number; delay?: number; r?: number; still?: boolean; children: React.ReactNode}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <g className="bk-onb-in" style={{animationDelay: `${delay}s`}}>
        <g className={still ? undefined : 'bk-luna-float'} style={{animationDelay: `${-delay * 5}s`}}>
          {children}
        </g>
      </g>
    </g>
  );
}

const Buddy = ({phase, size}: {phase: string; size: number}) => (
  <g transform={`translate(${-size / 2} ${-size / 2})`}>
    <Mascot phase={phase} size={size} animate={false} interactive={false} />
  </g>
);

const Chip = ({w, text, dot, shadow}: {w: number; text: string; dot: string; shadow: string}) => (
  <g filter={shadow}>
    <rect x={-w / 2} y={-11} width={w} height={22} rx={11} fill="#FFFFFF" fillOpacity={0.86} stroke="#FFFFFF" strokeWidth={1} />
    <circle cx={-w / 2 + 12} cy={0} r={3.2} fill={dot} />
    <text x={-w / 2 + 20} y={3.6} fontSize={10} fontWeight={600} letterSpacing={0.2} fill={INK}>
      {text}
    </text>
  </g>
);

// Posisi hari ke-i (0..27) pada cincin siklus.
const onRing = (i: number, r = 92): [number, number] => {
  const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
  return [180 + r * Math.cos(a), 128 + r * Math.sin(a)];
};

const arc = (from: number, to: number) => {
  const [x1, y1] = onRing(from);
  const [x2, y2] = onRing(to);
  return `M${x1} ${y1} A92 92 0 ${to - from > 14 ? 1 : 0} 1 ${x2} ${y2}`;
};

const star = (r: number) =>
  `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`;

export function OnboardingIllustration({step}: {step: number}) {
  const raw = useId().replace(/:/g, '');
  const id = (name: string) => `onb-${raw}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const lift = url('lift');
  const slide = Math.min(step, 2);
  // Warna langit tiap slide: fajar (siklus), senja merah muda (curhat), malam lavender (privasi).
  const sky = [
    ['#FFC7DD', '#C9F1E1', '#FFE6B8'],
    ['#FFC3E4', '#D9CCFF', '#BFE3FF'],
    ['#C9C4FF', '#BFE0FF', '#F6C9EE'],
  ][slide];

  return (
    <svg viewBox="0 0 360 260" className="h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        {[
          ['coral', '#FF6B7A', '#FFB3A8'],
          ['amber', '#FFAE1F', '#FFDF7E'],
          ['mint', '#32C48F', '#A8EBC9'],
          ['rose', '#F76FC0', '#FFB8CF'],
          ['indigo', '#6674D6', '#C2CAF8'],
          ['sky', '#3EA6F4', '#AEDCF9'],
        ].map(([name, from, to]) => (
          <radialGradient key={name} id={id(name)} cx="35%" cy="28%" r="75%">
            <stop offset="0.08" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </radialGradient>
        ))}
        <radialGradient id={id('halo')}>
          <stop offset="0.2" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        {sky.map((color, i) => (
          <radialGradient key={i} id={id(`sky${i}`)}>
            <stop offset="0" stopColor={color} stopOpacity="0.9" />
            <stop offset="0.55" stopColor={color} stopOpacity="0.45" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
        <filter id={id('lift')} x="-40%" y="-40%" width="180%" height="200%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#6A4FA8" floodOpacity="0.14" />
        </filter>
      </defs>

      {/* Latar dreamy sederhana: dua pendar pastel dan beberapa kilau */}
      <ellipse cx={118} cy={96} rx={185} ry={155} fill={url('sky0')} opacity={0.75} />
      <ellipse cx={248} cy={160} rx={185} ry={150} fill={url('sky1')} opacity={0.75} />
      <circle cx={180} cy={126} r={112} fill={url('halo')} />
      <g fill="#FFFFFF">
        {[[34, 40, 5], [322, 30, 6], [340, 232, 3.5], [30, 220, 3.5]].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path className="bk-twinkle" d={star(r)} style={{animationDelay: `${-i * 0.6}s`, transformBox: 'fill-box', transformOrigin: 'center'}} />
          </g>
        ))}
      </g>

      {slide === 0 && (
        <g>
          {/* Cincin 28 hari: tiap maskot duduk tepat di busur fasenya */}
          <circle cx={180} cy={128} r={92} fill="none" stroke="#FFFFFF" strokeWidth={16} opacity={0.65} />
          <g fill="none" strokeWidth={5} strokeLinecap="round">
            <path d={arc(0, 4.5)} stroke="#FF8995" />
            <path d={arc(5.5, 11.5)} stroke="#6FD3AD" />
            <path d={arc(12.5, 16.5)} stroke="#FFC457" />
            <path d={arc(17.5, 27)} stroke="#959FE6" />
          </g>
          {/* Penanda hari ini */}
          <circle className="bk-twinkle" cx={onRing(11)[0]} cy={onRing(11)[1]} r={12} fill="#FFFFFF" opacity={0.8} style={{transformBox: 'fill-box', transformOrigin: 'center'}} />
          <circle cx={onRing(11)[0]} cy={onRing(11)[1]} r={6.5} fill="#32C48F" stroke="#FFFFFF" strokeWidth={3} />

          <Float x={180} y={126} delay={0.05}>
            <g filter={lift}><Buddy phase="folikular" size={104} /></g>
          </Float>
          <Float x={onRing(2)[0]} y={onRing(2)[1]} delay={0.15} r={8}>
            <g filter={lift}><Buddy phase="haid" size={48} /></g>
          </Float>
          <Float x={onRing(14.5)[0]} y={onRing(14.5)[1]} delay={0.25}>
            <g filter={lift}><Buddy phase="subur" size={50} /></g>
          </Float>
          <Float x={onRing(22)[0]} y={onRing(22)[1]} delay={0.35} r={-8}>
            <g filter={lift}><Buddy phase="luteal" size={48} /></g>
          </Float>

          <Float x={277} y={50} delay={0.45}><Chip w={50} text="Haid" dot="#FF6B7A" shadow={lift} /></Float>
          <Float x={114} y={232} delay={0.55}><Chip w={56} text="Subur" dot="#FFAE1F" shadow={lift} /></Float>
          <Float x={44} y={136} delay={0.65}><Chip w={60} text="Luteal" dot="#6674D6" shadow={lift} /></Float>
          <Float x={292} y={204} delay={0.75}><Chip w={74} text="Hari ke-12" dot="#32C48F" shadow={lift} /></Float>
        </g>
      )}

      {slide === 1 && (
        <g>
          {/* Riak lembut di sekitar Binar: ia sedang mendengarkan */}
          <g fill="none" stroke="#FFFFFF">
            <circle cx={180} cy={136} r={76} strokeWidth={1.6} opacity={0.9} />
            <circle cx={180} cy={136} r={96} strokeWidth={1} opacity={0.6} />
          </g>
          <ellipse cx={180} cy={204} rx={42} ry={6} fill="#6A4FA8" opacity={0.1} />
          <Float x={180} y={136} delay={0.05}>
            <g filter={lift}><Buddy phase="empty" size={124} /></g>
          </Float>

          {/* Pertanyaan pengguna */}
          <Float x={90} y={52} delay={0.2} r={-3}>
            <g filter={lift}>
              <path d="M-62 -6 C-62 -17 -53 -22 -42 -22 H44 C56 -22 64 -16 64 -6 C64 5 56 12 44 12 H-34 L-52 22 L-50 10 C-58 7 -62 2 -62 -6 Z" fill={url('indigo')} />
              <text x={1} y={-1} textAnchor="middle" fontSize={11} fontWeight={700} fill="#FFFFFF">Perutku kram…</text>
            </g>
          </Float>
          {/* Jawaban Binar */}
          <Float x={278} y={82} delay={0.55} r={3}>
            <g filter={lift}>
              <path d="M-56 -8 C-56 -20 -46 -24 -34 -24 H36 C50 -24 58 -17 58 -7 V2 C58 13 50 18 38 18 H-30 L-50 30 L-46 15 C-53 11 -56 6 -56 -2 Z" fill="#FFFFFF" />
              <text x={1} y={-7} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>Aku temani ya.</text>
              <text x={1} y={8} textAnchor="middle" fontSize={10} fontWeight={600} fill="#6B6480">Kompres hangat</text>
            </g>
          </Float>
          {/* Foto label obat yang sedang dipindai */}
          <Float x={72} y={152} delay={0.35} r={-9}>
            <g filter={lift}>
              <rect x={-31} y={-36} width={62} height={74} rx={14} fill="#FFFFFF" />
              <rect x={-11} y={-25} width={22} height={9} rx={3} fill={url('indigo')} />
              <rect x={-18} y={-17} width={36} height={43} rx={9} fill={url('sky')} />
              <rect x={-18} y={-4} width={36} height={19} fill="#FFFFFF" fillOpacity={0.92} />
              <path d="M-3 0 h6 v3.500 h3.500 v6 h-3.500 v3.500 h-6 v-3.500 h-3.500 v-6 h3.500 Z" fill="#FF6B7A" />
              <path d="M-25 -20 v-9 h9 M25 -20 v-9 h-9 M-25 22 v9 h9 M25 22 v9 h-9" fill="none" stroke="#3EA6F4" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </Float>
          {/* Sedang mengetik */}
          <Float x={284} y={170} delay={0.75}>
            <g filter={lift}>
              <rect x={-30} y={-15} width={60} height={30} rx={15} fill={url('rose')} />
              {[-13, 0, 13].map((x, i) => (
                <circle key={x} className="bk-dot" cx={x} cy={0} r={4} fill="#FFFFFF" style={{animationDelay: `${i * 0.18}s`}} />
              ))}
            </g>
          </Float>
          <Float x={248} y={36} delay={0.65}><path d={star(10)} fill="#FFFFFF" /></Float>
        </g>
      )}

      {/* Slide privasi sengaja tanpa maskot */}
      {slide === 2 && (
        <g>
          <circle cx={180} cy={122} r={98} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeDasharray="1 11" strokeLinecap="round" />
          {/* Kubah pelindung */}
          <circle cx={180} cy={122} r={80} fill="#FFFFFF" fillOpacity={0.35} stroke="#FFFFFF" strokeWidth={1.4} />
          <path d="M122 96 Q136 62 170 52" fill="none" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" />
          <ellipse cx={180} cy={212} rx={54} ry={8} fill="#3B2A7A" opacity={0.14} />

          {/* Ponsel sebagai brankas catatan */}
          <Float x={180} y={122} delay={0.05} still>
            <g filter={lift}>
              <rect x={-52} y={-86} width={104} height={170} rx={24} fill={url('indigo')} />
              <rect x={-44} y={-76} width={88} height={150} rx={17} fill="#FFFFFF" />
              <rect x={-15} y={-71} width={30} height={7} rx={3.500} fill={INK} opacity={0.85} />
              <path d="M-14 -24 V-33 C-14 -52 14 -52 14 -33 V-24" fill="none" stroke="#8B97E6" strokeWidth={8} strokeLinecap="round" />
              <rect x={-25} y={-27} width={50} height={40} rx={13} fill={url('indigo')} />
              <circle cx={0} cy={-11} r={5} fill="#FFFFFF" />
              <path d="M-2.500 -9 h5 l1.500 12 h-8 Z" fill="#FFFFFF" />
              {/* Titik PIN */}
              {[-21, -7, 7, 21].map((x, i) => (
                <circle key={x} cx={x} cy={33} r={4.500} fill={i < 3 ? '#6674D6' : '#DAD7EE'} />
              ))}
              <rect x={-30} y={50} width={60} height={11} rx={5.500} fill="#ECEAF8" />
            </g>
          </Float>

          <Float x={246} y={62} delay={0.25} r={8}>
            <g filter={lift}>
              <path d="M0 -27 C16 -27 28 -19 28 -5 C28 13 16 27 0 33 C-16 27 -28 13 -28 -5 C-28 -19 -16 -27 0 -27 Z" fill={url('mint')} />
              <path d="M-11 2 L-3 10 L13 -8" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </Float>
          {/* Kunci */}
          <Float x={82} y={84} delay={0.35} r={-24}>
            <g filter={lift} fill={url('amber')}>
              <path d="M-18 -17 a17 17 0 1 0 0.100 0 Z M-18 -7 a7 7 0 1 1 -0.100 0 Z" fillRule="evenodd" />
              <path d="M-4 -5 H30 Q35 -5 35 0 V13 H25 V5 H19 V11 H10 V5 H-4 Z" />
            </g>
          </Float>
          <Float x={70} y={178} delay={0.55}><Chip w={118} text="Hanya di HP-mu" dot="#32C48F" shadow={lift} /></Float>
          <Float x={284} y={160} delay={0.65}><Chip w={80} text="Kunci PIN" dot="#6674D6" shadow={lift} /></Float>
          <Float x={300} y={214} delay={0.75}><path d={star(10)} fill="#FFFFFF" /></Float>
          <Float x={58} y={36} delay={0.65}><path d={star(8)} fill="#FFFFFF" /></Float>
        </g>
      )}
    </svg>
  );
}