import React, {useId} from 'react';
import {Mascot} from './doodles';

<<<<<<< HEAD
function useSvgId(prefix: string) {
  const raw = useId().replace(/:/g, '');
  return (name: string) => `${prefix}-${raw}-${name}`;
}

export function OnboardingIllustration({
  step,
  compact = false,
}: {
  step: number;
  compact?: boolean;
}) {
  const id = useSvgId(`onb-${step}`);
  const mascotSize = compact ? 96 : 152;
  const isPrivacySlide = step >= 2;

  return (
    <div className="relative flex h-[184px] w-full flex-1 items-center justify-center sm:h-[204px] lg:h-[300px]">
      {/* Ambient glow synchronized with light/dark theme */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl lg:h-60 lg:w-60"
        style={{background: 'radial-gradient(circle, var(--c-bone-shine) 0%, transparent 72%)'}}
      />

      {/* Mascot-style borderless scenic SVG backdrop (all non-mascot shapes are eyeless) */}
      <svg
        viewBox="0 0 360 220"
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={id('coral')} cx="35%" cy="28%" r="72%">
            <stop offset="0.08" stopColor="#FF6B7A" />
            <stop offset="1" stopColor="#FFB3A8" />
          </radialGradient>
          <radialGradient id={id('amber')} cx="35%" cy="28%" r="72%">
            <stop offset="0.08" stopColor="#FFAE1F" />
            <stop offset="1" stopColor="#FFDF7E" />
          </radialGradient>
          <radialGradient id={id('mint')} cx="35%" cy="28%" r="72%">
            <stop offset="0.08" stopColor="#32C48F" />
            <stop offset="1" stopColor="#A8EBC9" />
          </radialGradient>
          <radialGradient id={id('rose')} cx="35%" cy="28%" r="72%">
            <stop offset="0.08" stopColor="#F76FC0" />
            <stop offset="1" stopColor="#FFB8CF" />
          </radialGradient>
          <radialGradient id={id('indigo')} cx="35%" cy="28%" r="72%">
            <stop offset="0.08" stopColor="#6674D6" />
            <stop offset="1" stopColor="#C2CAF8" />
          </radialGradient>
          <radialGradient id={id('indigo-deep')} cx="32%" cy="22%" r="78%">
            <stop offset="0.06" stopColor="#5D6AD2" />
            <stop offset="1" stopColor="#9DA8F0" />
          </radialGradient>
          <radialGradient id={id('sky')} cx="35%" cy="28%" r="72%">
            <stop offset="0.08" stopColor="#3EA6F4" />
            <stop offset="1" stopColor="#AEDCF9" />
          </radialGradient>
          <linearGradient id={id('wave-back')} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.04" />
          </linearGradient>
          <linearGradient id={id('wave')} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={id('glass')} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.16" />
          </linearGradient>
        </defs>

        {step === 0 && (
          <g>
            {/* Layered soft organic hill waves */}
            <path
              d="M0 166 Q110 136 215 162 T360 148 L360 220 L0 220 Z"
              fill={`url(#${id('wave-back')})`}
            />
            <path
              d="M0 178 Q95 150 182 172 T360 160 L360 220 L0 220 Z"
              fill={`url(#${id('wave')})`}
            />

            {/* Dotted cycle orbit arc around Lumi */}
            <ellipse
              cx={180}
              cy={112}
              rx={106}
              ry={74}
              fill="none"
              stroke={`url(#${id('mint')})`}
              strokeWidth={4.5}
              strokeDasharray="10 12"
              strokeLinecap="round"
              opacity={0.45}
            />

            {/* Top-left: Eyeless coral cycle droplet */}
            <g className="bk-luna-float" transform="translate(52 46) rotate(-10)">
              <path
                d="M0 -24 C10 -24 24 0 24 14 C24 28 13 36 0 36 C-13 36 -24 28 -24 14 C-24 0 -10 -24 0 -24 Z"
                fill={`url(#${id('coral')})`}
              />
              <ellipse cx={-7} cy={12} rx={3.5} ry={7} fill="#FFFFFF" fillOpacity={0.42} transform="rotate(-14 -7 12)" />
            </g>

            {/* Top-right: Eyeless golden bloom petal */}
            <g className="bk-bg-petal" transform="translate(306 54)">
              <path
                d="M0 -24 C9 -24 14 -14 10 -6 C18 -10 26 -2 22 7 C26 16 18 24 9 20 C12 29 -12 29 -9 20 C-18 24 -26 16 -22 7 C-26 -2 -18 -10 -10 -6 C-14 -14 -9 -24 0 -24 Z"
                fill={`url(#${id('amber')})`}
              />
              <circle cx={0} cy={3} r={6.8} fill="#FFF7D1" fillOpacity={0.9} />
            </g>

            {/* Bottom-left: Eyeless rounded mini calendar card */}
            <g transform="translate(46 146) rotate(-7)">
              <rect x={-26} y={-20} width={52} height={44} rx={15} fill={`url(#${id('indigo')})`} />
              <path d="M-26 -6 C-26 -14 -20 -20 -11 -20 H11 C20 -20 26 -14 26 -6 V-5 H-26 Z" fill={`url(#${id('coral')})`} />
              <circle cx={-12} cy={7} r={3.5} fill="#FFFFFF" fillOpacity={0.78} />
              <circle cx={0} cy={7} r={3.5} fill="#FFFFFF" fillOpacity={0.78} />
              <circle cx={12} cy={7} r={3.5} fill="#FFFFFF" fillOpacity={0.48} />
              <circle cx={-12} cy={17} r={3.5} fill="#FFFFFF" fillOpacity={0.48} />
              <rect x={-3} y={13.5} width={18} height={7} rx={3.5} fill="#FFFFFF" fillOpacity={0.85} />
            </g>

            {/* Bottom-right: Eyeless mint botanical leaf + water orb */}
            <g transform="translate(302 154) rotate(12)">
              <path
                d="M-18 14 C-18 -6 -2 -22 22 -20 C22 4 4 20 -18 14 Z"
                fill={`url(#${id('mint')})`}
              />
              <path
                d="M-11 9 Q3 -3 13 -11"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={0.48}
                strokeWidth={3}
                strokeLinecap="round"
              />
              <circle cx={-22} cy={-16} r={7.5} fill={`url(#${id('sky')})`} />
              <circle cx={-24} cy={-18} r={2.2} fill="#FFFFFF" fillOpacity={0.65} />
            </g>
          </g>
        )}

        {step === 1 && (
          <g>
            {/* Layered organic curves */}
            <path
              d="M0 164 Q100 138 195 162 T360 148 L360 220 L0 220 Z"
              fill={`url(#${id('wave-back')})`}
            />
            <path
              d="M0 176 Q120 146 210 170 T360 156 L360 220 L0 220 Z"
              fill={`url(#${id('wave')})`}
            />

            {/* Top-left: Eyeless plump rose speech cloud */}
            <g className="bk-luna-float" transform="translate(66 56)">
              <path
                d="M-34 -10 C-34 -22 -24 -30 -10 -30 H12 C26 -30 36 -22 36 -10 C36 2 26 10 12 10 H-2 L-16 20 L-13 9 C-26 7 -34 0 -34 -10 Z"
                fill={`url(#${id('rose')})`}
              />
              <circle cx={-12} cy={-10} r={3.6} fill="#FFFFFF" fillOpacity={0.88} />
              <circle cx={1} cy={-10} r={3.6} fill="#FFFFFF" fillOpacity={0.88} />
              <circle cx={14} cy={-10} r={3.6} fill="#FFFFFF" fillOpacity={0.62} />
            </g>

            {/* Top-right: Eyeless rounded camera lens card */}
            <g transform="translate(296 54) rotate(8)">
              <rect x={-26} y={-20} width={52} height={40} rx={15} fill={`url(#${id('sky')})`} />
              <path d="M-10 -20 L-5 -26 H5 L10 -20 Z" fill={`url(#${id('sky')})`} />
              <circle cx={0} cy={0} r={12} fill="#FFFFFF" fillOpacity={0.34} />
              <circle cx={0} cy={0} r={6.8} fill="#FFFFFF" fillOpacity={0.82} />
              <circle cx={-2.2} cy={-2.2} r={2} fill="#FFFFFF" fillOpacity={0.95} />
              <circle cx={15} cy={-10} r={2.8} fill="#FFF7D1" />
            </g>

            {/* Bottom-left: Eyeless lavender reply pill */}
            <g transform="translate(64 156) rotate(-5)">
              <path
                d="M-32 -8 C-32 -19 -23 -26 -10 -26 H14 C27 -26 36 -19 36 -8 C36 3 27 10 14 10 H8 L18 19 L-4 10 H-10 C-23 10 -32 3 -32 -8 Z"
                fill={`url(#${id('indigo')})`}
              />
              <rect x={-18} y={-13} width={28} height={5} rx={2.5} fill="#FFFFFF" fillOpacity={0.76} />
              <rect x={-18} y={-4} width={18} height={5} rx={2.5} fill="#FFFFFF" fillOpacity={0.5} />
            </g>

            {/* Bottom-right: Eyeless 4-point cream sparkle + coral orb */}
            <g className="bk-bg-twinkle" transform="translate(298 150)">
              <path
                d="M0 -24 Q4 -5 24 0 Q4 5 0 24 Q-4 5 -24 0 Q-4 -5 0 -24 Z"
                fill={`url(#${id('amber')})`}
              />
              <circle cx={-26} cy={-22} r={6} fill={`url(#${id('coral')})`} />
              <circle cx={24} cy={18} r={4.5} fill="#FFF7D1" />
            </g>
          </g>
        )}

        {isPrivacySlide && (
          <g>
            {/* Layered tranquil wave backdrops */}
            <path
              d="M0 164 Q105 138 205 162 T360 148 L360 220 L0 220 Z"
              fill={`url(#${id('wave-back')})`}
            />
            <path
              d="M0 176 Q92 152 186 172 T360 160 L360 220 L0 220 Z"
              fill={`url(#${id('wave')})`}
            />

            {/* Soft concentric protective privacy rings (no mascot, no eyes) */}
            <circle
              cx={180}
              cy={108}
              r={88}
              fill="none"
              stroke={`url(#${id('indigo')})`}
              strokeWidth={3.5}
              strokeDasharray="12 10"
              strokeLinecap="round"
              opacity={0.36}
            />
            <circle
              cx={180}
              cy={108}
              r={68}
              fill="#FFFFFF"
              fillOpacity={0.22}
            />

            {/* Grounded shadow under device vault centerpiece */}
            <ellipse
              cx={180}
              cy={182}
              rx={48}
              ry={7.5}
              fill="var(--c-drop-shadow)"
            />

            {/* CENTERPIECE (NO MASCOT, NO EYES): Sculpted Local Device Vault + Padlock + PIN */}
            <g className="bk-luna-float" transform="translate(180 108)">
              {/* Rounded phone / local device body */}
              <rect
                x={-48}
                y={-70}
                width={96}
                height={138}
                rx={26}
                fill={`url(#${id('indigo')})`}
              />
              {/* Soft inner frosted glass screen */}
              <rect
                x={-37}
                y={-52}
                width={74}
                height={108}
                rx={18}
                fill={`url(#${id('glass')})`}
              />
              {/* Subtle speaker capsule */}
              <rect
                x={-12}
                y={-62}
                width={24}
                height={4.2}
                rx={2.1}
                fill="#FFFFFF"
                fillOpacity={0.62}
              />

              {/* Sculpted gradient padlock inside screen */}
              <g transform="translate(0 -4)">
                <path
                  d="M-12 -10 V-18 C-12 -25.5 -6.5 -30.5 0 -30.5 C6.5 -30.5 12 -25.5 12 -18 V-10"
                  fill="none"
                  stroke={`url(#${id('indigo-deep')})`}
                  strokeWidth={7}
                  strokeLinecap="round"
                />
                <rect
                  x={-22}
                  y={-11}
                  width={44}
                  height={34}
                  rx={13}
                  fill={`url(#${id('indigo-deep')})`}
                />
                <ellipse
                  cx={-11}
                  cy={-3}
                  rx={3.5}
                  ry={5.5}
                  fill="#FFFFFF"
                  fillOpacity={0.26}
                  transform="rotate(-14 -11 -3)"
                />
                {/* Crisp white keyhole */}
                <circle cx={0} cy={3.5} r={4.2} fill="#FFFFFF" fillOpacity={0.92} />
                <path d="M-2 5.5 L2 5.5 L3 13.5 L-3 13.5 Z" fill="#FFFFFF" fillOpacity={0.92} />
              </g>

              {/* 4-digit PIN lock bar */}
              <rect
                x={-24}
                y={30}
                width={48}
                height={14}
                rx={7}
                fill="#FFFFFF"
                fillOpacity={0.55}
              />
              <circle cx={-13.5} cy={37} r={3} fill={`url(#${id('indigo-deep')})`} />
              <circle cx={-4.5} cy={37} r={3} fill={`url(#${id('indigo-deep')})`} />
              <circle cx={4.5} cy={37} r={3} fill={`url(#${id('indigo-deep')})`} />
              <circle cx={13.5} cy={37} r={3} fill={`url(#${id('indigo-deep')})`} />
            </g>

            {/* Overlapping mint verification shield badge (eyeless) */}
            <g transform="translate(232 60) rotate(8)">
              <path
                d="M0 -22 C13 -22 23 -15.5 23 -3.5 C23 11 13 22 0 27 C-13 22 -23 11 -23 -3.5 C-23 -15.5 -13 -22 0 -22 Z"
                fill={`url(#${id('mint')})`}
              />
              <path
                d="M-8 1.5 L-1.5 8 L9.5 -5"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity={0.92}
                strokeWidth={4.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Top-left: Eyeless fluffy sky cloud (optional cloud sync) */}
            <g transform="translate(64 62)">
              <path
                d="M-20 12 C-30 12 -36 5 -33 -3 C-36 -11 -28 -19 -18 -18 C-12 -26 3 -26 9 -17 C20 -18 28 -9 25 0 C27 8 21 12 11 12 Z"
                fill={`url(#${id('sky')})`}
              />
              <ellipse cx={-11} cy={-7} rx={6.5} ry={3.5} fill="#FFFFFF" fillOpacity={0.44} />
            </g>

            {/* Bottom-left: Eyeless warm rose heart seal */}
            <g transform="translate(66 154) rotate(-10)">
              <path
                d="M0 17 C-13 9 -20 1 -17 -7 C-14 -16 -4 -16 0 -8 C4 -16 14 -16 17 -7 C20 1 13 9 0 17 Z"
                fill={`url(#${id('rose')})`}
              />
              <ellipse cx={-7} cy={-5.5} rx={2.5} ry={4.5} fill="#FFFFFF" fillOpacity={0.42} transform="rotate(-22 -7 -5.5)" />
            </g>

            {/* Bottom-right: Eyeless golden 4-point sparkle + pearl orb */}
            <g className="bk-bg-twinkle" transform="translate(298 152) rotate(8)">
              <path
                d="M0 -20 Q4.5 -4.5 20 0 Q4.5 4.5 0 20 Q-4.5 4.5 -20 0 Q-4.5 -4.5 0 -20 Z"
                fill={`url(#${id('amber')})`}
              />
              <circle cx={-22} cy={14} r={6} fill={`url(#${id('sky')})`} />
              <circle cx={18} cy={-18} r={4} fill="#FFF7D1" />
            </g>
          </g>
        )}
      </svg>

      {/* Centerpiece mascot for Slides 1 & 2 only (Slide 3 Privasi Lokal has NO mascot) */}
      {!isPrivacySlide && (
        <div className="relative z-10 flex flex-col items-center">
          <Mascot
            phase={step === 0 ? 'folikular' : 'empty'}
            size={mascotSize}
            interactive={false}
          />
          <div
            aria-hidden="true"
            className="-mt-2 h-2.5 w-20 rounded-full blur-[5px] lg:h-3 lg:w-28"
            style={{backgroundColor: 'var(--c-drop-shadow)'}}
          />
        </div>
      )}
    </div>
=======
// Ilustrasi onboarding: satu SVG per slide (viewBox 360x260) supaya maskot dan hiasan selalu sejajar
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
    <rect x={-w / 2} y={-11} width={w} height={22} rx={11} fill="#FFFFFF" />
    <circle cx={-w / 2 + 12} cy={0} r={4} fill={dot} />
    <text x={-w / 2 + 21} y={3.8} fontSize={10.5} fontWeight={700} fill={INK}>
      {text}
    </text>
  </g>
);

const star = (r: number) =>
  `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`;

export function OnboardingIllustration({step}: {step: number}) {
  const raw = useId().replace(/:/g, '');
  const id = (name: string) => `onb-${raw}-${name}`;
  const url = (name: string) => `url(#${id(name)})`;
  const lift = url('lift');
  const slide = Math.min(step, 2);
  const tint = ['#32C48F', '#3EA6F4', '#F76FC0'][slide];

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
          <stop offset="0.25" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <filter id={id('lift')} x="-40%" y="-40%" width="180%" height="200%">
          <feDropShadow dx="0" dy="6" stdDeviation="5" floodColor="#3B2A7A" floodOpacity="0.2" />
        </filter>
      </defs>

      {/* Latar: pendar, awan, kilau, dan dua lapis bukit sampai ke tepi panggung */}
      <circle cx={180} cy={118} r={150} fill={url('halo')} />
      <g fill="#FFFFFF">
        <path d="M22 58 q2 -15 18 -13 q6 -13 22 -8 q12 3 12 15 q12 1 11 10 H20 z" opacity={0.75} />
        <path d="M262 30 q2 -11 13 -10 q5 -10 16 -6 q9 2 9 11 q9 1 8 8 H261 z" opacity={0.6} />
        {[[128, 22, 7], [336, 96, 6], [24, 128, 5], [236, 214, 5]].map(([x, y, r], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path className="bk-twinkle" d={star(r)} style={{animationDelay: `${-i * 0.6}s`, transformBox: 'fill-box', transformOrigin: 'center'}} />
          </g>
        ))}
      </g>
      <path d="M-120 212 Q40 166 170 204 T480 184 V340 H-120 Z" fill={tint} opacity={0.2} />
      <path d="M-120 232 Q70 192 210 228 T480 212 V340 H-120 Z" fill={tint} opacity={0.34} />

      {slide === 0 && (
        <g>
          {/* Cincin siklus 28 hari */}
          <circle cx={180} cy={120} r={88} fill="none" stroke="#FFFFFF" strokeWidth={15} opacity={0.85} />
          {Array.from({length: 28}, (_, i) => {
            const a = (i / 28) * Math.PI * 2 - Math.PI / 2;
            const color = i < 5 ? '#FF6B7A' : i < 12 ? '#32C48F' : i < 17 ? '#FFAE1F' : '#6674D6';
            return <circle key={i} cx={180 + 88 * Math.cos(a)} cy={120 + 88 * Math.sin(a)} r={i === 11 ? 7 : 4} fill={color} stroke={i === 11 ? '#FFFFFF' : 'none'} strokeWidth={3} />;
          })}
          <ellipse cx={180} cy={174} rx={36} ry={6} fill="#3B2A7A" opacity={0.1} />
          <Float x={180} y={118} delay={0.05}>
            <Buddy phase="folikular" size={116} />
          </Float>

          {/* Tiga maskot fase lain menempel di cincin */}
          <Float x={92} y={66} delay={0.15} r={-8}>
            <g filter={lift}><Buddy phase="haid" size={54} /></g>
          </Float>
          <Float x={272} y={84} delay={0.25} r={8}>
            <g filter={lift}><Buddy phase="subur" size={56} /></g>
          </Float>
          <Float x={112} y={190} delay={0.35} r={6}>
            <g filter={lift}><Buddy phase="luteal" size={52} /></g>
          </Float>

          <Float x={56} y={106} delay={0.45}><Chip w={54} text="Haid" dot="#FF6B7A" shadow={lift} /></Float>
          <Float x={310} y={126} delay={0.55}><Chip w={58} text="Subur" dot="#FFAE1F" shadow={lift} /></Float>
          <Float x={58} y={206} delay={0.65}><Chip w={62} text="Luteal" dot="#6674D6" shadow={lift} /></Float>
          <Float x={270} y={200} delay={0.75}><Chip w={72} text="Hari ke-12" dot="#32C48F" shadow={lift} /></Float>
        </g>
      )}

      {slide === 1 && (
        <g>
          <ellipse cx={180} cy={194} rx={42} ry={7} fill="#3B2A7A" opacity={0.1} />
          <Float x={180} y={136} delay={0.05}>
            <Buddy phase="empty" size={132} />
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
          <Float x={248} y={36} delay={0.65}><path d={star(13)} fill={url('amber')} /></Float>
        </g>
      )}

      {/* Slide privasi sengaja tanpa maskot */}
      {slide === 2 && (
        <g>
          <circle cx={180} cy={122} r={98} fill="none" stroke={url('indigo')} strokeWidth={3} strokeDasharray="2 13" strokeLinecap="round" opacity={0.7} />
          <circle cx={180} cy={122} r={76} fill="#FFFFFF" opacity={0.45} />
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
          <Float x={82} y={178} delay={0.55}><Chip w={104} text="Hanya di HP-mu" dot="#32C48F" shadow={lift} /></Float>
          <Float x={284} y={160} delay={0.65}><Chip w={80} text="Kunci PIN" dot="#6674D6" shadow={lift} /></Float>
          <Float x={300} y={214} delay={0.75}><path d={star(12)} fill={url('amber')} /></Float>
          <Float x={58} y={36} delay={0.65}><path d={star(9)} fill={url('rose')} /></Float>
        </g>
      )}
    </svg>
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
  );
}
