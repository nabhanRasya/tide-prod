import React, {useId} from 'react';
import {Mascot} from './doodles';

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
  );
}
