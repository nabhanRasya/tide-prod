import React from 'react';
import type {ProfileBgEffect} from '../lib/firebase';

export const ProfileBgEffectLayer = React.memo(function ProfileBgEffectLayer({
  effect = 'classic',
  compact = false,
}: {
  effect?: ProfileBgEffect | string;
  compact?: boolean;
}) {
  if (!effect || effect === 'classic') return null;

  if (effect === 'twinkle') {
    const stars = compact
      ? [
          {x: '16%', y: '24%', s: 10, d: '0s'},
          {x: '76%', y: '26%', s: 12, d: '0.6s'},
          {x: '46%', y: '68%', s: 9, d: '1.1s'},
        ]
      : [
          {x: '8%', y: '18%', s: 14, d: '0s'},
          {x: '24%', y: '72%', s: 10, d: '0.7s'},
          {x: '48%', y: '16%', s: 12, d: '1.3s'},
          {x: '68%', y: '76%', s: 15, d: '0.4s'},
          {x: '86%', y: '22%', s: 16, d: '0.9s'},
          {x: '93%', y: '66%', s: 11, d: '1.6s'},
        ];
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 84% 22%, rgba(255,244,196,0.28), transparent 45%), radial-gradient(circle at 14% 82%, rgba(255,232,248,0.2), transparent 40%)',
          }}
        />
        {stars.map((st, idx) => (
          <svg
            key={idx}
            width={st.s}
            height={st.s}
            viewBox="0 0 24 24"
            className="bk-bg-twinkle"
            style={{
              position: 'absolute',
              left: st.x,
              top: st.y,
              animationDelay: st.d,
            }}
          >
            <path
              d="M12 1 Q13.5 10.5 23 12 Q13.5 13.5 12 23 Q10.5 13.5 1 12 Q10.5 10.5 12 1 Z"
              fill="#FFF9DF"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (effect === 'aurora') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="bk-bg-aurora"
          style={{
            position: 'absolute',
            inset: '-35% -20%',
            background:
              'radial-gradient(ellipse 65% 45% at 22% 32%, rgba(164, 245, 223, 0.42), transparent 62%), radial-gradient(ellipse 60% 48% at 78% 28%, rgba(212, 188, 255, 0.44), transparent 64%), radial-gradient(ellipse 55% 42% at 52% 84%, rgba(255, 206, 232, 0.34), transparent 60%)',
          }}
        />
        <svg
          viewBox="0 0 400 120"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0.28,
          }}
        >
          <path
            d="M0 78 Q90 30 190 66 T400 44 L400 120 L0 120 Z"
            fill="rgba(255,253,251,0.32)"
          />
          <path
            d="M0 95 Q110 56 225 84 T400 72 L400 120 L0 120 Z"
            fill="rgba(182,250,229,0.3)"
          />
        </svg>
      </div>
    );
  }

  if (effect === 'blossom') {
    const petals = compact
      ? [
          {x: '14%', y: '18%', r: -18, d: '0s', s: 12},
          {x: '74%', y: '24%', r: 22, d: '0.8s', s: 13},
          {x: '48%', y: '66%', r: 10, d: '1.3s', s: 11},
        ]
      : [
          {x: '10%', y: '14%', r: -18, d: '0s', s: 14},
          {x: '28%', y: '64%', r: 26, d: '1.1s', s: 12},
          {x: '52%', y: '16%', r: 14, d: '0.5s', s: 13},
          {x: '70%', y: '70%', r: -24, d: '1.5s', s: 15},
          {x: '86%', y: '20%', r: 30, d: '0.9s', s: 14},
          {x: '92%', y: '60%', r: -12, d: '1.9s', s: 12},
        ];
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(circle at 86% 18%, rgba(255,222,235,0.32), transparent 44%), radial-gradient(circle at 12% 84%, rgba(255,237,224,0.22), transparent 42%)',
          }}
        />
        {petals.map((p, idx) => (
          <svg
            key={idx}
            width={p.s}
            height={p.s}
            viewBox="0 0 24 24"
            className="bk-bg-petal"
            style={{
              position: 'absolute',
              left: p.x,
              top: p.y,
              animationDelay: p.d,
              transform: `rotate(${p.r}deg)`,
            }}
          >
            <path
              d="M12 2 C17 5 20 11 16 18 C14 21 12 22 12 22 C12 22 10 21 8 18 C4 11 7 5 12 2 Z"
              fill="rgba(255, 240, 246, 0.78)"
            />
          </svg>
        ))}
      </div>
    );
  }

  if (effect === 'lunar') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          style={{
            position: 'absolute',
            right: compact ? '-18%' : '-4%',
            top: compact ? '-24%' : '-22%',
            width: compact ? 76 : 168,
            height: compact ? 76 : 168,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(255,244,194,0.42) 0%, rgba(255,244,194,0.08) 62%, transparent 72%)',
          }}
        />
        <svg
          width={compact ? 84 : 184}
          height={compact ? 84 : 184}
          viewBox="0 0 180 180"
          className="bk-bg-orbit"
          style={{
            position: 'absolute',
            right: compact ? -22 : -18,
            top: compact ? -22 : -34,
            opacity: 0.45,
          }}
        >
          <circle
            cx="90"
            cy="90"
            r="68"
            fill="none"
            stroke="#FFF8DE"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
          <circle cx="90" cy="22" r="4" fill="#FFF8DE" />
          <circle cx="32" cy="126" r="2.8" fill="#FFF8DE" />
        </svg>
      </div>
    );
  }

  // 'prism'
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="bk-bg-prism"
        style={{
          position: 'absolute',
          inset: '-30%',
          background:
            'linear-gradient(120deg, rgba(255,220,242,0.08) 12%, rgba(255,250,214,0.34) 32%, rgba(196,248,238,0.3) 52%, rgba(224,210,255,0.32) 72%, rgba(255,220,242,0.08) 90%)',
        }}
      />
      <svg
        width={compact ? 14 : 20}
        height={compact ? 14 : 20}
        viewBox="0 0 24 24"
        className="bk-bg-twinkle"
        style={{position: 'absolute', right: '14%', top: '20%'}}
      >
        <path
          d="M12 2 L16 12 L12 22 L8 12 Z"
          fill="rgba(255,253,245,0.75)"
        />
      </svg>
    </div>
  );
});
