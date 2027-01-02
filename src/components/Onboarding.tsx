import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {ArrowLeft, Check} from 'lucide-react';
import type {CycleGoal} from '../lib/firebase';
import {OnboardingIllustration} from './EntryIllustrations';
import {inputStyle, NumberRow, Segmented} from './Sheet';
import {C, TideLogo} from './theme';

export interface OnboardingSetupResult {
  name?: string;
  cycleGoal: CycleGoal;
  lastStart?: string;
  cycle: number;
  period: number;
  colorMode: 'light' | 'dark';
}

interface IntroSlide {
  title: string;
  body: string;
  stageBg: string;
}

const INTRO_SLIDES: IntroSlide[] = [
  {
    title: 'Kenali ritme\ntubuhmu.',
    body: 'Catat siklus haid, keluhan harian, dan perkiraan masa subur dengan tenang.',
    stageBg: 'var(--c-hero-folikular)',
  },
  {
    title: 'Tanya Binar\nkapan saja.',
    body: 'Ceritakan keluhanmu atau kirim foto label obat untuk penjelasan yang mudah dipahami.',
    stageBg: 'var(--c-sky)',
  },
  {
    title: 'Semua tetap\nprivat di sini.',
    body: 'Catatanmu tersimpan langsung di perangkat sendiri dan bisa dikunci dengan PIN.',
    stageBg: 'var(--c-hero-haid)',
  },
];

interface GoalCardDef {
  id: CycleGoal;
  title: string;
  desc: string;
  focusLine: string;
  selectedBg: string;
  selectedBorder: string;
  badgePrimary: string;
  badgeSecondary: string;
}

const GOAL_CARDS: GoalCardDef[] = [
  {
    id: 'pantau',
    title: 'Pantau rutin',
    desc: 'Tahu jadwal haid dan fase bulananmu dengan rapi.',
    focusLine: 'Jadwal haid · Kalender fase · Pengingat lembut',
    selectedBg: 'var(--c-hero-folikular)',
    selectedBorder: 'var(--c-leaf)',
    badgePrimary: '#E1F5ED',
    badgeSecondary: '#36B889',
  },
  {
    id: 'hamil',
    title: 'Program hamil (TTC)',
    desc: 'Fokus masa subur, ovulasi, dan pencatatan suhu BBT.',
    focusLine: 'Masa subur · Suhu basal (BBT) · Cairan serviks',
    selectedBg: 'var(--c-hero-haid)',
    selectedBorder: '#D45787',
    badgePrimary: '#FDE8F1',
    badgeSecondary: '#EE6C9C',
  },
  {
    id: 'sehat',
    title: 'Jaga kesehatan',
    desc: 'Pahami pola mood, tidur, hidrasi, dan keluhan harian.',
    focusLine: 'Mood & energi · Pola tidur · Hidrasi harian',
    selectedBg: 'var(--c-hero-luteal)',
    selectedBorder: 'var(--c-berry)',
    badgePrimary: '#EFEAFB',
    badgeSecondary: '#7B61E8',
  },
  {
    id: 'hormon',
    title: 'Keseimbangan hormon',
    desc: 'Amati keteraturan siklus dan gejala PMS tiap bulan.',
    focusLine: 'Keteraturan siklus · Gejala PMS · Tren bulanan',
    selectedBg: 'var(--c-hero-subur)',
    selectedBorder: 'var(--c-amber-ink)',
    badgePrimary: '#FFF3DA',
    badgeSecondary: '#E7A538',
  },
];

function GoalEmblem({id, active}: {id: CycleGoal; active: boolean}) {
  const card = GOAL_CARDS.find((c) => c.id === id) || GOAL_CARDS[0];
  return (
    <div
      aria-hidden="true"
      className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200"
      style={{
        backgroundColor: active ? C.card : card.selectedBg,
        boxShadow: active ? '0 4px 12px -4px rgba(28, 24, 43, 0.14)' : 'none',
        transform: active ? 'scale(1.04)' : 'scale(1)',
      }}
    >
      <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
        {id === 'pantau' && (
          <>
            <rect x="4" y="6" width="20" height="17" rx="5.5" fill={card.badgeSecondary} fillOpacity="0.18" />
            <rect x="4" y="6" width="20" height="6" rx="3" fill={card.badgeSecondary} />
            <circle cx="9.5" cy="17" r="2" fill={card.badgeSecondary} />
            <circle cx="14.5" cy="17" r="2" fill={card.badgeSecondary} fillOpacity="0.5" />
            <circle cx="19.5" cy="17" r="2" fill={card.badgeSecondary} fillOpacity="0.3" />
          </>
        )}
        {id === 'hamil' && (
          <>
            <circle cx="14" cy="14" r="9.5" fill={card.badgeSecondary} fillOpacity="0.18" />
            <circle cx="14" cy="14" r="5" fill={card.badgeSecondary} />
            <circle cx="20.5" cy="7.5" r="2.8" fill="#FFAB4A" />
            <circle cx="14" cy="14" r="1.8" fill="#FFFFFF" />
          </>
        )}
        {id === 'sehat' && (
          <>
            <path
              d="M14 4.5C16.8 9.2 21 12.6 21 17.2C21 21 17.9 23.8 14 23.8C10.1 23.8 7 21 7 17.2C7 12.6 11.2 9.2 14 4.5Z"
              fill={card.badgeSecondary}
              fillOpacity="0.24"
            />
            <path
              d="M14 7.8C15.9 11.1 18.6 13.5 18.6 16.8C18.6 19.4 16.6 21.3 14 21.3C11.4 21.3 9.4 19.4 9.4 16.8C9.4 13.5 12.1 11.1 14 7.8Z"
              fill={card.badgeSecondary}
            />
            <circle cx="12.2" cy="16.2" r="1.4" fill="#FFFFFF" fillOpacity="0.85" />
          </>
        )}
        {id === 'hormon' && (
          <>
            <circle cx="14" cy="14" r="9.5" fill={card.badgeSecondary} fillOpacity="0.18" />
            <path
              d="M5.5 15.5C8 15.5 8.8 10.5 11.8 10.5C14.8 10.5 14.5 18 17.5 18C20.1 18 20.8 13.2 22.8 13.2"
              stroke={card.badgeSecondary}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cx="11.8" cy="10.5" r="2.2" fill={card.badgeSecondary} />
            <circle cx="17.5" cy="18" r="2.2" fill={card.badgeSecondary} />
          </>
        )}
      </svg>
    </div>
  );
}

const slideVariants = {
  enter: (dir: number) => ({opacity: 0, x: dir * 20}),
  center: {opacity: 1, x: 0},
  exit: (dir: number) => ({opacity: 0, x: dir * -16}),
};

export function Onboarding({
  today,
  initialName = '',
  initialGoal,
  initialCycle = 28,
  initialPeriod = 5,
  initialMode = 'light',
  onThemeChange,
  onCompleteSetup,
  onSignIn,
  onDone,
}: {
  today?: string;
  initialName?: string;
  initialGoal?: CycleGoal;
  initialCycle?: number;
  initialPeriod?: number;
  initialMode?: string;
  onThemeChange?: (patch: {colorMode?: 'light' | 'dark'}) => void;
  onCompleteSetup?: (opts: OnboardingSetupResult) => void;
  onSignIn?: () => void;
  onDone: () => void;
}) {
  // Steps 0..2 = intro slides, step 3 = cycle goal selection, step 4 = profile & cycle settings
  const [[step, dir], setStepState] = useState<[number, number]>([0, 1]);
  const [selectedGoal, setSelectedGoal] = useState<CycleGoal | null>(initialGoal || null);
  const [name, setName] = useState(initialName);
  const [lastStart, setLastStart] = useState('');
  const [cycle, setCycle] = useState(initialCycle);
  const [period, setPeriod] = useState(initialPeriod);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(
    initialMode === 'dark' ? 'dark' : 'light',
  );
  const swipeStartX = useRef<number | null>(null);

  const isIntro = step <= 2;
  const isGoalStep = step === 3;
  const isProfileStep = step === 4;

  const goTo = useCallback(
    (target: number) => {
      if (target < 0 || target > 4 || target === step) return;
      setStepState([target, target > step ? 1 : -1]);
    },
    [step],
  );

  const next = useCallback(() => {
    if (step < 3) {
      setStepState(([s]) => [s + 1, 1]);
    } else if (step === 3 && selectedGoal) {
      setStepState([4, 1]);
    }
  }, [step, selectedGoal]);

  const prev = useCallback(() => {
    if (step > 0) setStepState(([s]) => [s - 1, -1]);
  }, [step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isProfileStep) return;
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isProfileStep, next, prev]);

  const finishSetup = () => {
    const goal: CycleGoal = selectedGoal || 'pantau';
    if (onCompleteSetup) {
      onCompleteSetup({
        ...(name.trim() ? {name: name.trim()} : {}),
        cycleGoal: goal,
        lastStart: lastStart || undefined,
        cycle,
        period,
        colorMode,
      });
    } else {
      onDone();
    }
  };

  const activeIntro = isIntro ? INTRO_SLIDES[step] : null;
  const resolvedToday = today || new Date().toISOString().slice(0, 10);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="flex min-h-[100dvh] w-full flex-col items-center justify-center px-5 py-6 sm:px-6 sm:py-10"
        style={{backgroundColor: C.paper, color: C.ink}}
      >
        <div className="flex min-h-[min(700px,calc(100dvh-48px))] w-full max-w-[424px] flex-col justify-between">
          {/* Top Bar */}
          {isIntro ? (
            <header className="flex items-center justify-between">
              <TideLogo size={22} />
              {step < 2 ? (
                <button
                  type="button"
                  onClick={() => goTo(3)}
                  className="bk-press inline-flex min-h-[40px] items-center rounded-full border-none bg-transparent px-3 text-[14px] font-semibold transition-colors hover:bg-[var(--c-surface-muted)]"
                  style={{color: C.ink}}
                >
                  Lewati
                </button>
              ) : (
                <span className="h-[40px]" aria-hidden="true" />
              )}
            </header>
          ) : (
            <header className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Kembali"
                onClick={prev}
                className="bk-press flex h-10 w-10 items-center justify-center rounded-full border-none"
                style={{backgroundColor: C.muted, color: C.ink}}
              >
                <ArrowLeft size={18} strokeWidth={2.2} />
              </button>
              <TideLogo size={20} />
              <span
                className="text-[12.5px] font-semibold tabular-nums"
                style={{color: C.soft}}
              >
                {isGoalStep ? '1 / 2' : '2 / 2'}
              </span>
            </header>
          )}

          {/* Main Slide / Intake Stage */}
          <main
            className="my-auto flex flex-1 flex-col justify-center py-4"
            style={{touchAction: 'pan-y'}}
            onPointerDown={(e) => {
              if (isIntro) swipeStartX.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (!isIntro || swipeStartX.current === null) return;
              const dx = e.clientX - swipeStartX.current;
              swipeStartX.current = null;
              if (dx <= -48) next();
              else if (dx >= 48) prev();
            }}
          >
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              {isIntro && activeIntro && (
                <motion.div
                  key={`intro-${step}`}
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{duration: 0.22, ease: [0.22, 1, 0.36, 1]}}
                  className="flex flex-col items-center"
                >
                  {/* Pastel Square-ish Stage */}
                  <div
                    aria-hidden="true"
<<<<<<< HEAD
                    className="pointer-events-none flex h-[242px] w-full items-center justify-center overflow-hidden rounded-[28px] p-4 select-none sm:h-[268px]"
                    style={{backgroundColor: activeIntro.stageBg}}
                  >
                    <OnboardingIllustration step={step} compact />
=======
                    className="pointer-events-none flex h-[clamp(232px,37svh,340px)] w-full items-center justify-center overflow-hidden rounded-[28px] p-2 select-none"
                    style={{backgroundColor: activeIntro.stageBg}}
                  >
                    <OnboardingIllustration step={step} />
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
                  </div>

                  {/* Pill Pagination Indicators */}
                  <div className="mt-4 flex items-center justify-center gap-0.5">
                    {INTRO_SLIDES.map((s, i) => (
                      <button
                        key={s.title}
                        type="button"
                        aria-label={`Langkah ${i + 1}`}
                        aria-current={i === step ? 'step' : undefined}
                        onClick={() => goTo(i)}
                        className="flex min-h-[36px] cursor-pointer items-center border-none bg-transparent px-1"
                      >
                        <span
                          className="block h-[5px] rounded-full transition-all duration-200"
                          style={{
                            width: i === step ? 24 : 6,
                            backgroundColor: i === step ? C.ink : C.stroke,
                          }}
                        />
                      </button>
                    ))}
                  </div>

                  {/* Centered Display Headline & Subtitle */}
                  <h1
                    className="font-display mt-2 mb-0 text-center text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] whitespace-pre-line sm:text-[32px]"
                    style={{color: C.ink}}
                  >
                    {activeIntro.title}
                  </h1>
                  <p
                    className="mt-3 mb-0 max-w-[32ch] text-center text-[14.5px] leading-[1.52]"
                    style={{color: C.soft}}
                  >
                    {activeIntro.body}
                  </p>
                </motion.div>
              )}

              {isGoalStep && (
                <motion.div
                  key="goal-step"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{duration: 0.22, ease: [0.22, 1, 0.36, 1]}}
                  className="flex flex-col"
                >
                  <h1
                    className="font-display m-0 text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em]"
                    style={{color: C.ink, textWrap: 'balance'}}
                  >
                    Kenali tujuanmu
                  </h1>
                  <p className="mt-2 mb-5 text-[14.5px] leading-[1.5]" style={{color: C.soft}}>
                    Pilih fokus utama agar Tide menyesuaikan ringkasan dan pencatatan harian untukmu.
                  </p>

                  <div className="flex flex-col gap-3" role="radiogroup" aria-label="Tujuan siklus">
                    {GOAL_CARDS.map((card) => {
                      const active = selectedGoal === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedGoal(card.id)}
                          className="bk-press flex min-h-[82px] w-full items-center gap-3.5 rounded-[22px] p-4 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
                          style={{
                            backgroundColor: active ? card.selectedBg : C.card,
                            border: active
                              ? `1.5px solid ${card.selectedBorder}`
                              : `1px solid ${C.line}`,
                            boxShadow: active
                              ? '0 10px 24px -16px rgba(28, 24, 43, 0.25)'
                              : '0 4px 14px -12px rgba(28, 24, 43, 0.14)',
                          }}
                        >
                          <GoalEmblem id={card.id} active={active} />

                          <div className="min-w-0 flex-1">
                            <div
                              className="text-[16px] font-extrabold leading-[1.2]"
                              style={{color: C.ink}}
                            >
                              {card.title}
                            </div>
                            <p
                              className="mt-1 mb-0 text-[13px] leading-[1.42]"
                              style={{color: C.soft}}
                            >
                              {card.desc}
                            </p>
                            {active && (
                              <motion.p
                                initial={{opacity: 0, y: 4}}
                                animate={{opacity: 1, y: 0}}
                                transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
                                className="mt-2 mb-0 text-[11.5px] font-semibold leading-[1.35]"
                                style={{color: C.ink}}
                              >
                                {card.focusLine}
                              </motion.p>
                            )}
                          </div>

                          <div
                            aria-hidden="true"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors duration-150"
                            style={{
                              backgroundColor: active ? C.ink : 'transparent',
                              border: active ? `1.5px solid ${C.ink}` : `1.5px solid ${C.stroke}`,
                              color: C.paper,
                            }}
                          >
                            {active && (
                              <motion.span
                                initial={{scale: 0.5, opacity: 0}}
                                animate={{scale: 1, opacity: 1}}
                                transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
                                className="inline-flex"
                              >
                                <Check size={14} strokeWidth={3} />
                              </motion.span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-4 mb-0 text-center text-[12.5px]" style={{color: C.soft}}>
                    {selectedGoal
                      ? 'Fokus ini bisa diganti kapan saja di Pengaturan.'
                      : 'Pilih satu tujuan untuk melanjutkan.'}
                  </p>
                </motion.div>
              )}

              {isProfileStep && (
                <motion.div
                  key="profile-step"
                  custom={dir}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{duration: 0.22, ease: [0.22, 1, 0.36, 1]}}
                  className="flex flex-col"
                >
                  <h1
                    className="font-display m-0 text-[28px] font-extrabold leading-[1.12] tracking-[-0.03em]"
                    style={{color: C.ink}}
                  >
                    Atur profil &amp; siklus
                  </h1>
                  <p className="mt-2 mb-5 text-[14.5px] leading-[1.5]" style={{color: C.soft}}>
                    Semua pengaturan ini bisa diubah kapan saja nanti.
                  </p>

                  <div className="flex flex-col gap-4">
                    <div>
                      <label
                        htmlFor="onb-name"
                        className="mb-1.5 block text-[13px] font-semibold"
                        style={{color: C.soft}}
                      >
                        Nama panggilan
                      </label>
                      <input
                        id="onb-name"
                        value={name}
                        maxLength={30}
                        placeholder="Contoh: Nadia"
                        onChange={(e) => setName(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="onb-last-start"
                        className="mb-1.5 block text-[13px] font-semibold"
                        style={{color: C.soft}}
                      >
                        Hari pertama haid terakhir (opsional)
                      </label>
                      <input
                        id="onb-last-start"
                        type="date"
                        max={resolvedToday}
                        value={lastStart}
                        onChange={(e) => setLastStart(e.target.value)}
                        style={inputStyle}
                      />
                    </div>

                    <div
                      className="py-1"
                      style={{borderTop: `1px solid ${C.line}`, borderBottom: `1px solid ${C.line}`}}
                    >
                      <NumberRow
                        label="Panjang siklus"
                        value={cycle}
                        min={21}
                        max={45}
                        onChange={setCycle}
                      />
                      <NumberRow
                        label="Lama haid"
                        value={period}
                        min={2}
                        max={10}
                        onChange={setPeriod}
                      />
                    </div>

                    <Segmented
                      label="Tampilan"
                      value={colorMode}
                      onChange={(mode) => {
                        setColorMode(mode);
                        onThemeChange?.({colorMode: mode});
                      }}
                      options={[
                        {id: 'light', label: 'Terang'},
                        {id: 'dark', label: 'Gelap'},
                      ]}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Bottom Actions */}
          <footer className="flex flex-col pt-2">
            {isIntro && step < 2 && (
              <button
                type="button"
                onClick={next}
                className="bk-press bk-btn-primary flex min-h-[52px] w-full items-center justify-center rounded-full border-none px-6 text-[15px] font-bold"
              >
                Lanjut
              </button>
            )}

            {isIntro && step === 2 && (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onSignIn ?? onDone}
                  className="bk-press bk-btn-tonal flex min-h-[52px] min-w-[112px] items-center justify-center rounded-full border-none px-5 text-[15px] font-bold"
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={next}
                  className="bk-press bk-btn-primary flex min-h-[52px] flex-1 items-center justify-center rounded-full border-none px-6 text-[15px] font-bold"
                >
                  Mulai sekarang
                </button>
              </div>
            )}

            {isGoalStep && (
              <>
                <button
                  type="button"
                  disabled={!selectedGoal}
                  onClick={next}
                  className={`bk-press flex min-h-[52px] w-full items-center justify-center rounded-full border-none px-6 text-[15px] font-bold whitespace-nowrap ${
                    selectedGoal ? 'bk-btn-primary' : ''
                  }`}
                  style={
                    selectedGoal
                      ? undefined
                      : {backgroundColor: C.muted, color: C.soft}
                  }
                >
                  {selectedGoal ? 'Lanjut ke profil' : 'Pilih tujuan dulu'}
                </button>
                {onSignIn && (
                  <p className="mt-3 mb-0 text-center text-[13px]" style={{color: C.soft}}>
                    Sudah punya akun?{' '}
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="border-none bg-transparent p-0 text-[13px] font-bold"
                      style={{color: C.ink}}
                    >
                      Masuk
                    </button>
                  </p>
                )}
              </>
            )}

            {isProfileStep && (
              <>
                <button
                  type="button"
                  onClick={finishSetup}
                  className="bk-press bk-btn-primary flex min-h-[52px] w-full items-center justify-center rounded-full border-none px-6 text-[15px] font-bold"
                >
                  Simpan dan mulai
                </button>
                <button
                  type="button"
                  onClick={onDone}
                  className="mt-2 min-h-[36px] border-none bg-transparent text-[13px] font-semibold"
                  style={{color: C.soft}}
                >
                  Lewati dulu
                </button>
              </>
            )}
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
