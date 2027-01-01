import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {
  Activity,
  CalendarDays,
  Droplets,
  Flame,
  Heart,
  Lock,
  Moon,
  Pill,
  ShieldCheck,
  Sparkles,
  Thermometer,
} from 'lucide-react';

type SlideDef = {
  id: 'voice' | 'scan' | 'privacy' | 'orbit';
  title: string;
  body: string;
};

const SLIDES: SlideDef[] = [
  {
    id: 'voice',
    title: 'Catat dengan suara atau teks',
    body: 'Ceritakan harimu ke Luna, lalu Tide otomatis merapikan keluhan, mood, dan hidrasimu.',
  },
  {
    id: 'scan',
    title: 'Prediksi siklus & masa subur',
    body: 'Tandai hari pertama haid untuk membaca fase, ovulasi, dan perkiraan bulan depan dengan rapi.',
  },
  {
    id: 'privacy',
    title: 'Data tersimpan di perangkatmu',
    body: 'Catatan siklusmu bersifat privat. Tambahkan kunci PIN atau sinkron akun kapan pun kamu mau.',
  },
  {
    id: 'orbit',
    title: 'Semua dalam satu ritme',
    body: 'Pantau hidrasi, tidur, suhu basal tubuh, olahraga, hingga laporan dokter 6 bulan dengan mudah.',
  },
];

/* -------------------------------------------------------------------------- */
/*  Slide 1: Voice / Curhat otomatis (Tide violet & soft paper palette)       */
/* -------------------------------------------------------------------------- */
function VoiceStage() {
  const waveBars = [10, 18, 26, 16, 12];

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-end pb-6">
      {/* Stacked floating parsed log cards */}
      <div className="mb-4 flex w-full max-w-[280px] flex-col gap-2.5">
        <motion.div
          initial={{opacity: 0, y: 26, scale: 0.92}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{type: 'spring', stiffness: 280, damping: 24, delay: 0.28}}
          className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5"
          style={{
            backgroundColor: 'var(--c-card)',
            border: '1px solid var(--c-line)',
            boxShadow: '0 14px 32px -16px var(--c-drop-shadow)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              style={{backgroundColor: 'var(--c-blush)', color: '#C93B77'}}
            >
              <Flame size={15} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="min-w-0 text-left">
              <p
                className="truncate text-[13px] font-semibold leading-tight"
                style={{color: 'var(--c-ink)'}}
              >
                Kram ringan
              </p>
              <p className="text-[11px] leading-tight" style={{color: 'var(--c-soft)'}}>
                Dicatat otomatis
              </p>
            </div>
          </div>
          <span
            className="shrink-0 text-[12px] font-semibold tabular-nums"
            style={{color: 'var(--c-berry)'}}
          >
            Gejala
          </span>
        </motion.div>

        <motion.div
          initial={{opacity: 0, y: 22, scale: 0.92}}
          animate={{opacity: 1, y: 0, scale: 1}}
          transition={{type: 'spring', stiffness: 280, damping: 24, delay: 0.44}}
          className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5"
          style={{
            backgroundColor: 'var(--c-card)',
            border: '1px solid var(--c-line)',
            boxShadow: '0 14px 32px -16px var(--c-drop-shadow)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              style={{backgroundColor: 'var(--c-sky)', color: '#245F9E'}}
            >
              <Droplets size={15} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="min-w-0 text-left">
              <p
                className="truncate text-[13px] font-semibold leading-tight"
                style={{color: 'var(--c-ink)'}}
              >
                Hidrasi harian
              </p>
              <p className="text-[11px] leading-tight" style={{color: 'var(--c-soft)'}}>
                2 gelas air putih
              </p>
            </div>
          </div>
          <span
            className="shrink-0 text-[12px] font-semibold tabular-nums"
            style={{color: 'var(--c-berry)'}}
          >
            +500 ml
          </span>
        </motion.div>
      </div>

      {/* Speech quote bubble */}
      <motion.div
        initial={{opacity: 0, y: 12, scale: 0.95}}
        animate={{opacity: 1, y: 0, scale: 1}}
        transition={{duration: 0.36, ease: [0.22, 1, 0.36, 1], delay: 0.14}}
        className="mb-5 max-w-[268px] rounded-2xl px-4 py-2.5 text-center text-[12.5px] leading-[1.45]"
        style={{
          backgroundColor: 'var(--c-lilac)',
          border: '1px solid var(--c-line)',
          color: 'var(--c-ink)',
        }}
      >
        “Tadi agak kram, dan baru minum dua gelas air.”
      </motion.div>

      {/* Brand violet circular voice/waveform anchor */}
      <motion.div
        initial={{scale: 0.72, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        transition={{type: 'spring', stiffness: 320, damping: 24}}
        className="relative flex h-[56px] w-[56px] items-center justify-center rounded-full"
        style={{
          backgroundColor: 'var(--c-berry)',
          color: 'var(--c-on-berry)',
          boxShadow: '0 14px 30px -10px color-mix(in srgb, var(--c-berry) 55%, transparent)',
        }}
        aria-hidden="true"
      >
        <div className="flex items-center gap-[3px]">
          {waveBars.map((h, i) => (
            <motion.span
              key={i}
              className="w-[2.5px] rounded-full bg-current"
              initial={{height: Math.max(6, h * 0.45)}}
              animate={{height: [Math.max(6, h * 0.42), h, Math.max(6, h * 0.5)]}}
              transition={{
                duration: 1.05,
                repeat: Infinity,
                repeatType: 'mirror',
                ease: 'easeInOut',
                delay: i * 0.12,
              }}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Slide 2: Cycle Sheet & Scan Line (Tide violet & phase accents)            */
/* -------------------------------------------------------------------------- */
function ScanStage() {
  const rows = [
    {label: 'Haid', days: 'Hr 1–5', dot: '#EE6294'},
    {label: 'Folikular', days: 'Hr 6–12', dot: '#39A781'},
    {label: 'Subur', days: 'Hr 13–17', dot: '#DCA023'},
    {label: 'Luteal', days: 'Hr 18–28', dot: '#7B5CE0'},
  ];

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center gap-6">
      {/* Frosted calendar sheet with sweeping violet scan beam */}
      <motion.div
        initial={{opacity: 0, y: 18, scale: 0.94}}
        animate={{opacity: 1, y: 0, scale: 1}}
        transition={{type: 'spring', stiffness: 260, damping: 24}}
        className="relative flex h-[218px] w-[184px] flex-col overflow-hidden rounded-[22px] px-3.5 py-3.5"
        style={{
          backgroundColor: 'var(--c-card)',
          border: '1px solid var(--c-line)',
          boxShadow: '0 20px 42px -18px var(--c-drop-shadow)',
        }}
      >
        <div className="mb-2.5 flex items-center justify-between px-1">
          <span
            className="font-display text-[12px] font-bold tracking-tight"
            style={{color: 'var(--c-ink)'}}
          >
            Siklus
          </span>
          <span
            className="text-[10.5px] font-semibold tabular-nums"
            style={{color: 'var(--c-berry)'}}
          >
            28 hr
          </span>
        </div>

        <div className="flex flex-1 flex-col justify-center gap-2">
          {rows.map((row, idx) => (
            <motion.div
              key={row.label}
              initial={{opacity: 0.52}}
              animate={{opacity: [0.6, 1, 0.6]}}
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: idx * 0.42,
              }}
              className="flex items-center justify-between rounded-xl px-2.5 py-2"
              style={{backgroundColor: 'var(--c-surface-muted)'}}
            >
              <span className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{backgroundColor: row.dot}}
                  aria-hidden="true"
                />
                <span className="text-[11px] font-semibold" style={{color: 'var(--c-ink)'}}>
                  {row.label}
                </span>
              </span>
              <span
                className="text-[10px] font-medium tabular-nums"
                style={{color: 'var(--c-soft)'}}
              >
                {row.days}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Sweeping horizontal violet scan line */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center"
          initial={{top: '12%'}}
          animate={{top: ['12%', '84%', '12%']}}
          transition={{duration: 3.1, repeat: Infinity, ease: 'easeInOut'}}
        >
          <div
            className="h-[2px] w-[112%]"
            style={{
              backgroundColor: 'var(--c-berry)',
              boxShadow: '0 0 12px color-mix(in srgb, var(--c-berry) 45%, transparent)',
            }}
          />
          <div
            className="h-6 w-full"
            style={{
              background:
                'linear-gradient(to bottom, color-mix(in srgb, var(--c-berry) 14%, transparent), transparent)',
            }}
          />
        </motion.div>
      </motion.div>

      {/* Two brand-violet circular action badges beneath the sheet */}
      <div className="flex items-center gap-3.5" aria-hidden="true">
        <motion.div
          initial={{scale: 0.72, opacity: 0, x: -6}}
          animate={{scale: 1, opacity: 1, x: 0}}
          transition={{type: 'spring', stiffness: 300, damping: 24, delay: 0.14}}
          className="flex h-[46px] w-[46px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--c-berry)',
            color: 'var(--c-on-berry)',
            boxShadow: '0 12px 24px -10px color-mix(in srgb, var(--c-berry) 52%, transparent)',
          }}
        >
          <CalendarDays size={18} strokeWidth={2.1} />
        </motion.div>
        <motion.div
          initial={{scale: 0.72, opacity: 0, x: 6}}
          animate={{scale: 1, opacity: 1, x: 0}}
          transition={{type: 'spring', stiffness: 300, damping: 24, delay: 0.22}}
          className="flex h-[46px] w-[46px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--c-lilac)',
            color: 'var(--c-berry)',
            border: '1px solid var(--c-line)',
          }}
        >
          <Droplets size={18} strokeWidth={2.1} />
        </motion.div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Slide 3: Privacy / Local Device Lock (Tide mint + violet palette)         */
/* -------------------------------------------------------------------------- */
function PrivacyStage() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative flex w-full max-w-[320px] flex-col items-center">
        {/* Soft ambient lavender-mint halo behind the bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-2 h-[66px] w-[112%] rounded-full opacity-80 blur-xl"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(98,71,201,0.18) 28%, rgba(57,167,129,0.16) 72%, transparent 100%)',
          }}
        />
        {/* Soft horizontal record bar */}
        <motion.div
          initial={{opacity: 0, scale: 0.94, y: 10}}
          animate={{opacity: 1, scale: 1, y: 0}}
          transition={{type: 'spring', stiffness: 260, damping: 24}}
          className="relative flex w-full items-center justify-between overflow-hidden rounded-full px-5 py-3.5 backdrop-blur-sm"
          style={{
            backgroundColor: 'var(--c-card)',
            border: '1px solid var(--c-line)',
            boxShadow: '0 18px 42px -16px var(--c-drop-shadow)',
          }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
              style={{backgroundColor: 'var(--c-mint)', color: 'var(--c-leaf)'}}
            >
              <ShieldCheck size={14} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span className="truncate text-[13px] font-semibold" style={{color: 'var(--c-ink)'}}>
              Siklus · Hari ke-3
            </span>
          </div>
          <span
            className="shrink-0 text-[12px] font-semibold tabular-nums"
            style={{color: 'var(--c-leaf)'}}
          >
            Tersimpan
          </span>

          {/* Subtle shimmer sweep */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/55 to-transparent dark:via-white/10"
            initial={{left: '-25%'}}
            animate={{left: '115%'}}
            transition={{duration: 2.6, repeat: Infinity, repeatDelay: 1.2, ease: 'easeInOut'}}
          />
        </motion.div>

        {/* Anchored brand violet circular Lock badge */}
        <motion.div
          initial={{scale: 0.68, opacity: 0, y: 8}}
          animate={{scale: 1, opacity: 1, y: 0}}
          transition={{type: 'spring', stiffness: 310, damping: 22, delay: 0.16}}
          className="relative -mt-4 flex h-[52px] w-[52px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--c-berry)',
            color: 'var(--c-on-berry)',
            boxShadow: '0 14px 30px -8px color-mix(in srgb, var(--c-berry) 58%, transparent)',
          }}
          aria-hidden="true"
        >
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{border: '1.5px solid color-mix(in srgb, var(--c-berry) 35%, transparent)'}}
            animate={{scale: [1, 1.38], opacity: [0.6, 0]}}
            transition={{duration: 2.2, repeat: Infinity, ease: 'easeOut'}}
          />
          <Lock size={20} strokeWidth={2.2} />
        </motion.div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Slide 4: Orbital Wellness Cluster (Tide violet & lilac tokens)            */
/* -------------------------------------------------------------------------- */
function OrbitStage() {
  const nodes: Array<{
    Icon: React.FC<{size?: number; strokeWidth?: number}>;
    x: number;
    y: number;
    size: number;
    delay: number;
    soft?: boolean;
  }> = [
    {Icon: Sparkles, x: 0, y: 0, size: 40, delay: 0.05},
    {Icon: Droplets, x: -35, y: -27, size: 35, delay: 0.12},
    {Icon: Moon, x: 35, y: -27, size: 35, delay: 0.17},
    {Icon: Heart, x: -39, y: 25, size: 35, delay: 0.22},
    {Icon: Activity, x: 39, y: 25, size: 35, delay: 0.27},
    {Icon: Thermometer, x: 0, y: -57, size: 29, delay: 0.32, soft: true},
    {Icon: Pill, x: 0, y: 57, size: 29, delay: 0.37, soft: true},
    {Icon: CalendarDays, x: -65, y: -1, size: 27, delay: 0.41, soft: true},
    {Icon: Flame, x: 65, y: -1, size: 27, delay: 0.45, soft: true},
  ];

  const satellites = [
    {x: -44, y: -62, r: 5},
    {x: 42, y: -62, r: 4.5},
    {x: -46, y: 64, r: 4.5},
    {x: 44, y: 62, r: 5},
    {x: 0, y: -88, r: 4},
    {x: 0, y: 88, r: 4},
    {x: -82, y: -28, r: 3.5},
    {x: 82, y: 28, r: 3.5},
  ];

  return (
    <div className="relative flex h-full w-full items-center justify-center" aria-hidden="true">
      <div className="relative h-[220px] w-[220px]">
        {/* Subtle violet satellite dots */}
        {satellites.map((dot, idx) => (
          <motion.span
            key={idx}
            initial={{opacity: 0, scale: 0}}
            animate={{
              opacity: [0.22, 0.56, 0.22],
              scale: [0.9, 1.15, 0.9],
            }}
            transition={{
              opacity: {duration: 2.8, repeat: Infinity, delay: idx * 0.28},
              scale: {duration: 2.8, repeat: Infinity, delay: idx * 0.28},
            }}
            className="absolute left-1/2 top-1/2 rounded-full"
            style={{
              backgroundColor: 'var(--c-berry)',
              width: dot.r * 2,
              height: dot.r * 2,
              marginLeft: dot.x - dot.r,
              marginTop: dot.y - dot.r,
            }}
          />
        ))}

        {/* Orbiting Tide violet & soft-lilac tokens */}
        {nodes.map(({Icon, x, y, size, delay, soft}, idx) => (
          <motion.div
            key={idx}
            initial={{opacity: 0, scale: 0.2, x: 0, y: 0}}
            animate={{
              opacity: 1,
              scale: 1,
              x,
              y: [y - 2.5, y + 2.5, y - 2.5],
            }}
            transition={{
              opacity: {duration: 0.35, delay},
              scale: {type: 'spring', stiffness: 280, damping: 20, delay},
              x: {type: 'spring', stiffness: 220, damping: 22, delay},
              y: {
                duration: 3.1 + (idx % 3) * 0.45,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: delay + 0.15,
              },
            }}
            className="absolute left-1/2 top-1/2 flex items-center justify-center rounded-full"
            style={{
              width: size,
              height: size,
              marginLeft: -size / 2,
              marginTop: -size / 2,
              backgroundColor: soft ? 'var(--c-card)' : 'var(--c-berry)',
              color: soft ? 'var(--c-berry)' : 'var(--c-on-berry)',
              border: soft ? '1px solid var(--c-line)' : 'none',
              boxShadow: soft
                ? '0 8px 18px -10px var(--c-drop-shadow)'
                : '0 12px 26px -10px color-mix(in srgb, var(--c-berry) 50%, transparent)',
            }}
          >
            <Icon size={Math.round(size * 0.44)} strokeWidth={2.15} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export function Onboarding({
  onDone,
  onBackToLanding,
}: {
  onDone: () => void;
  onBackToLanding?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const swipeStartX = useRef<number | null>(null);

  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const goTo = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(SLIDES.length - 1, next));
      if (clamped === step) return;
      setDir(clamped > step ? 'next' : 'prev');
      setStep(clamped);
    },
    [step],
  );

  const handleNext = useCallback(() => {
    if (isLast) onDone();
    else goTo(step + 1);
  }, [goTo, isLast, onDone, step]);

  const handlePrev = useCallback(() => {
    if (step > 0) goTo(step - 1);
    else if (onBackToLanding) onBackToLanding();
  }, [goTo, onBackToLanding, step]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleNext, handlePrev]);

  const onPointerDown = (e: React.PointerEvent) => {
    swipeStartX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (dx <= -48 && step < SLIDES.length - 1) goTo(step + 1);
    else if (dx >= 48 && step > 0) goTo(step - 1);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="bk-paper-dots flex min-h-[100dvh] w-full flex-col items-center justify-between px-6 py-6 sm:py-9"
        style={{backgroundColor: 'var(--c-paper)', color: 'var(--c-ink)'}}
      >
        {/* Ultra-minimal top row with landing text logo */}
        <header className="relative z-10 flex w-full max-w-[440px] items-center justify-between">
          <button
            type="button"
            onClick={onBackToLanding || undefined}
            disabled={!onBackToLanding}
            className="font-display border-none bg-transparent p-0 text-[24px] font-extrabold leading-none tracking-[-0.03em] disabled:cursor-default"
            style={{color: 'var(--c-berry)'}}
            aria-label={onBackToLanding ? 'Kembali ke halaman utama Tide' : 'Tide'}
          >
            tide
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={onDone}
              className="bk-press min-h-[40px] rounded-full border-none bg-transparent px-3 text-[13.5px] font-semibold"
              style={{color: 'var(--c-soft)'}}
            >
              Lewati
            </button>
          ) : (
            <span className="h-[40px]" aria-hidden="true" />
          )}
        </header>

        {/* Main kinetic centerpiece directly on Tide's soft ambient canvas */}
        <main
          className="relative z-10 my-auto flex w-full max-w-[420px] flex-1 flex-col items-center justify-center py-6"
          style={{touchAction: 'pan-y'}}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
          <div className="relative h-[288px] w-full sm:h-[316px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={slide.id}
                initial={{opacity: 0, x: dir === 'next' ? 28 : -28}}
                animate={{opacity: 1, x: 0}}
                exit={{opacity: 0, x: dir === 'next' ? -28 : 28}}
                transition={{duration: 0.28, ease: [0.22, 1, 0.36, 1]}}
                className="h-full w-full"
              >
                {slide.id === 'voice' && <VoiceStage />}
                {slide.id === 'scan' && <ScanStage />}
                {slide.id === 'privacy' && <PrivacyStage />}
                {slide.id === 'orbit' && <OrbitStage />}
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`${slide.id}-copy`}
              initial={{opacity: 0, y: 10}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -8}}
              transition={{duration: 0.24, ease: [0.22, 1, 0.36, 1]}}
              className="mt-8 flex max-w-[336px] flex-col items-center text-center"
            >
              <h1
                className="font-display text-[23px] font-bold leading-[1.22] tracking-[-0.025em] [text-wrap:balance] sm:text-[26px]"
                style={{color: 'var(--c-ink)'}}
              >
                {slide.title}
              </h1>
              <p
                className="mt-2.5 text-[14.5px] leading-[1.55]"
                style={{color: 'var(--c-soft)'}}
              >
                {slide.body}
              </p>
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Quiet step dots + compact Back + wide Tide violet primary CTA */}
        <footer className="relative z-10 flex w-full max-w-[440px] flex-col gap-5 pt-2">
          <div
            role="tablist"
            aria-label="Langkah onboarding"
            className="flex items-center justify-center gap-1.5"
          >
            {SLIDES.map((s, idx) => {
              const active = idx === step;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Langkah ${idx + 1}: ${s.title}`}
                  onClick={() => goTo(idx)}
                  className="h-1.5 rounded-full border-none p-0 transition-all duration-300"
                  style={{
                    width: active ? 24 : 6,
                    backgroundColor: active ? 'var(--c-berry)' : 'var(--c-line)',
                  }}
                />
              );
            })}
          </div>

          <div className="flex w-full items-center gap-2.5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={step === 0 && !onBackToLanding}
              className="bk-press flex h-[50px] shrink-0 items-center justify-center rounded-full px-5 text-[14.5px] font-semibold transition-colors disabled:opacity-40"
              style={{
                backgroundColor: 'var(--c-lilac)',
                color: 'var(--c-berry)',
                border: '1px solid var(--c-line)',
              }}
            >
              Kembali
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="bk-press flex h-[50px] flex-1 items-center justify-center rounded-full border-none px-6 text-[14.5px] font-semibold transition-colors"
              style={{
                background: 'var(--c-berry)',
                color: 'var(--c-on-berry)',
                boxShadow: '0 12px 26px -10px color-mix(in srgb, var(--c-berry) 55%, transparent)',
              }}
            >
              {isLast ? 'Mulai Sekarang' : 'Lanjut'}
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
