/**
 * Ikon vektor Tide, segaya dengan maskot: bentuk gembul, gradasi dengan
 * sentuhan putih dan detail putih.
 */
import {type ReactNode, useId} from 'react';

const TONES = {
  pink: ['#ffd9ee', '#ff86c6', '#f4409f'],
  ungu: ['#e6dcff', '#9d85f2', '#6247c9'],
  hijau: ['#cbf7e3', '#52d69f', '#179b68'],
} as const;

export type IconProps = {size?: number; tone?: keyof typeof TONES; className?: string};

function Icon({size = 24, tone = 'ungu', className = '', children}: IconProps & {children: (fill: string, deep: string) => ReactNode}) {
  const id = `ti${useId().replace(/:/g, '')}`;
  const [light, mid, deep] = TONES[tone];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="8" y1="4" x2="40" y2="46">
          <stop offset="0" stopColor={light} />
          <stop offset=".48" stopColor={mid} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      {children(`url(#${id})`, deep)}
    </svg>
  );
}

/** Kilau putih di sisi kiri atas. */
const Gloss = ({d}: {d: string}) => <path d={d} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".85" />;

export const Bunga = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} d="M24 12C26 3.500 40 4.500 38.500 15.500C47 17.500 47 31 38 33C39.500 44 27 47 24 38.500C21 47 8.500 44 10 33C1 31 1 17.500 9.500 15.500C8 4.500 22 3.500 24 12Z" />
    <Gloss d="M13 13.500C13.800 10.800 16.200 9.500 18.800 9.800" />
    <circle cx="24" cy="24.500" r="6" fill="#fff" />
  </>)}</Icon>
);

export const Daun = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} d="M42 6C44 27 35 43 20 42C10 41.500 5 33 7 25C10 12 24 6 42 6Z" />
    <path fill={f} d="M11 37C8 39 6 42 5.500 44C9 45 12 43 15 40Z" />
    <Gloss d="M13 23C15 17.500 20 13.800 26 12" />
    <path d="M15 36C21 28 27 21 35 14" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </>)}</Icon>
);

export const Hati = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} d="M24 43C11 36 3.500 27.500 4 18.500C4.500 10.500 10 6.500 15.500 6.500C19.500 6.500 22.500 8.700 24 11.500C25.500 8.700 28.500 6.500 32.500 6.500C38 6.500 43.500 10.500 44 18.500C44.500 27.500 37 36 24 43Z" />
    <Gloss d="M10 18C10.200 14.500 12.300 12 15.500 11.500" />
  </>)}</Icon>
);

export const Tameng = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} d="M20.500 5Q24 3 27.500 5Q33 8.500 39 9Q42.500 9.500 42.500 13V23C42.500 33.500 35 41 26 44.500Q24 45.300 22 44.500C13 41 5.500 33.500 5.500 23V13Q5.500 9.500 9 9Q15 8.500 20.500 5Z" />
    <Gloss d="M11 21V15.500Q17 14.500 21 11.500" />
    <path d="M16.500 25l5.500 5.500 10-11" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </>)}</Icon>
);

export const Tanya = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} d="M24 4C36 4 44 12 44 23.500S36 43 24 43Q20.500 43 17.500 42Q13 45 8 44.500Q11 41 10.500 37.500C6.500 34 4 29 4 23.500C4 12 12 4 24 4Z" />
    <path d="M18 18.500C18 11.500 30 11.500 30 18.500C30 23.500 24 23 24 28.500" fill="none" stroke="#fff" strokeWidth="4.600" strokeLinecap="round" />
    <circle cx="24" cy="35.500" r="2.800" fill="#fff" />
  </>)}</Icon>
);

export const Langkah = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <rect x="4" y="4" width="40" height="40" rx="15" fill={f} />
    <g fill="none" stroke="#fff" strokeWidth="3.800" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12.500 17l3 3 5-6M12.500 31l3 3 5-6M26.500 17.500H35M26.500 31.500H35" />
    </g>
  </>)}</Icon>
);

export const Buku = (p: IconProps) => (
  <Icon {...p}>{(f, deep) => (<>
    <rect x="7" y="4" width="34" height="40" rx="10" fill={f} />
    <path d="M14 5V43" stroke="#fff" strokeWidth="2.600" opacity=".75" />
    <path d="M28 33h8v11l-4-3.200-4 3.200Z" fill="#fff" stroke={deep} strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M20.500 15h13M20.500 22h9" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
  </>)}</Icon>
);

export const Orang = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <circle cx="24" cy="18" r="15" fill={f} />
    <path fill={f} d="M7 45C7 37 14 34.500 24 34.500S41 37 41 45Q41 46 39 46H9Q7 46 7 45Z" />
    <Gloss d="M14 14C15.500 10.500 18 8.500 21.500 8" />
    
  </>)}</Icon>
);

export const Obrolan = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} d="M18 6H30C39 6 45 12.500 45 21.500S39 37 30 37H23Q17 44 9 44Q12 40 11.500 35C6 32.500 3 27.500 3 21.500C3 12.500 9 6 18 6Z" />
    <Gloss d="M10 18C11 14.500 13.500 12.300 17 11.800" />
    <g fill="#fff"><circle cx="15" cy="22" r="3" /><circle cx="24" cy="22" r="3" /><circle cx="33" cy="22" r="3" /></g>
  </>)}</Icon>
);

export const Gembok = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path d="M14 23V16a10 10 0 0 1 20 0v7" fill="none" stroke={f} strokeWidth="6" strokeLinecap="round" />
    <rect x="6" y="19" width="36" height="26" rx="12" fill={f} />
    <Gloss d="M11.500 30C11.800 27 13.500 25 16.500 24.500" />
    <path d="M24 29a3.600 3.600 0 0 1 1.800 6.700V38a1.800 1.800 0 0 1-3.600 0v-2.300A3.600 3.600 0 0 1 24 29Z" fill="#fff" />
  </>)}</Icon>
);

export const Ponsel = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <rect x="10" y="3" width="28" height="42" rx="10" fill={f} />
    <path d="M20 9h8M19 39h10" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    <path d="M24 29c-4-2.500-6.500-5-6.500-8a3.500 3.500 0 0 1 6.500-1.800a3.500 3.500 0 0 1 6.500 1.800c0 3-2.500 5.500-6.500 8Z" fill="#fff" />
  </>)}</Icon>
);

export const Bintang = (p: IconProps) => (
  <Icon {...p}>{(f) => (<>
    <path fill={f} stroke={f} strokeWidth="7" strokeLinejoin="round" d="M24 7l5 10.500 11.500 1.500-8.500 8 2.200 11.500L24 33l-10.200 5.500L16 27l-8.500-8L19 17.500Z" />
    <Gloss d="M19.500 17.500l2.200-4.500" />
  </>)}</Icon>
);

/* Glif antarmuka: garis tebal membulat, ikut warna teks (currentColor). */
const Glyph = ({size = 18, className = '', d}: {size?: number; className?: string; d: string}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path d={d} />
  </svg>
);
type G = {size?: number; className?: string};
export const Panah = (p: G) => <Glyph {...p} d="M5 12h13M13 6.500q3 4 6 5.500q-3 1.500-6 5.500" />;
export const Buka = (p: G) => <Glyph {...p} d="M6 9.500q4 3 6 6q2-3 6-6" />;
export const Menu = (p: G) => <Glyph {...p} d="M5 7.500h14M5 12h9M5 16.500h14" />;
export const Tutup = (p: G) => <Glyph {...p} d="M6.500 6.500l11 11M17.500 6.500l-11 11" />;
