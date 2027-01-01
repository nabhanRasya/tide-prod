export type CyclePhaseKey = 'haid' | 'folikular' | 'subur' | 'luteal' | 'telat' | 'empty';

export interface PhaseMood {
  key: CyclePhaseKey;
  label: string;
  wash: string;
  accent: string;
  glowClass: string;
}

const PHASE_MOODS: Record<CyclePhaseKey, PhaseMood> = {
  haid: {
    key: 'haid',
    label: 'Fase haid',
    wash: 'var(--c-hero-haid)',
    accent: 'var(--c-phase-haid)',
    glowClass: 'mu-hero-glow--haid',
  },
  folikular: {
    key: 'folikular',
    label: 'Fase folikular',
    wash: 'var(--c-hero-folikular)',
    accent: 'var(--c-phase-folikular)',
    glowClass: 'mu-hero-glow--folikular',
  },
  subur: {
    key: 'subur',
    label: 'Masa subur',
    wash: 'var(--c-hero-subur)',
    accent: 'var(--c-phase-subur)',
    glowClass: 'mu-hero-glow--subur',
  },
  luteal: {
    key: 'luteal',
    label: 'Fase luteal',
    wash: 'var(--c-hero-luteal)',
    accent: 'var(--c-phase-luteal)',
    glowClass: 'mu-hero-glow--luteal',
  },
  telat: {
    key: 'telat',
    label: 'Terlambat',
    wash: 'var(--c-hero-telat)',
    accent: 'var(--c-phase-telat)',
    glowClass: 'mu-hero-glow--telat',
  },
  empty: {
    key: 'empty',
    label: 'Pelacak siklus',
    wash: 'var(--c-hero-empty)',
    accent: 'var(--c-phase-empty)',
    glowClass: 'mu-hero-glow--empty',
  },
};

export function getPhaseMood(phase?: string | null): PhaseMood {
  if (phase && phase in PHASE_MOODS) {
    return PHASE_MOODS[phase as CyclePhaseKey];
  }
  return PHASE_MOODS.empty;
}
