import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence, MotionConfig, motion} from 'motion/react';
import {Camera, CalendarDays, Globe, Lock, MessageCircle, ShieldCheck, Smartphone} from 'lucide-react';

const SLIDES = [
  {
    title: 'Kenali ritme tubuhmu',
    body: 'Catat haid dan keluhan harian. Tide memperkirakan haid berikutnya dan masa subur.',
    Icon: CalendarDays,
    points: [
      {Icon: CalendarDays, text: 'Kalender dan perkiraan siklus'},
      {Icon: MessageCircle, text: 'Catat cukup dengan bercerita'},
    ],
  },
  {
    title: 'Tanya Binar soal haid',
    body: 'Kirim teks atau foto. Binar membantu menjelaskan, tetapi bukan pengganti dokter.',
    Icon: MessageCircle,
    points: [
      {Icon: Camera, text: 'Baca foto, misalnya label obat atau hasil lab'},
      {Icon: Globe, text: 'Cari informasi di internet beserta sumbernya'},
    ],
  },
  {
    title: 'Kamu yang pegang kendali',
    body: 'Catatan tersimpan di perangkatmu. Akun dan sinkronisasi bersifat pilihan.',
    Icon: ShieldCheck,
    points: [
      {Icon: Smartphone, text: 'Bisa dipakai tanpa akun'},
      {Icon: Lock, text: 'Kunci layar dengan PIN'},
    ],
  },
];

export function Onboarding({
  onDone,
  onBackToLanding,
}: {
  onDone: () => void;
  onBackToLanding?: () => void;
}) {
  const [step, setStep] = useState(0);
  const swipeStartX = useRef<number | null>(null);
  const slide = SLIDES[step];
  const isLast = step === SLIDES.length - 1;

  const next = useCallback(() => {
    if (isLast) onDone();
    else setStep((s) => s + 1);
  }, [isLast, onDone]);
  const prev = useCallback(() => {
    if (step > 0) setStep((s) => s - 1);
    else onBackToLanding?.();
  }, [step, onBackToLanding]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev]);

  const linkClass = 'min-h-[40px] border-none bg-transparent px-1 text-[13.5px] font-semibold';

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="flex min-h-[100dvh] w-full flex-col items-center px-6 py-6"
        style={{backgroundColor: 'var(--c-paper)', color: 'var(--c-ink)'}}
      >
        <header className="flex w-full max-w-[380px] items-center justify-between">
          <span className="font-display text-[22px] font-extrabold tracking-[-0.03em]">tide</span>
          {!isLast && (
            <button type="button" onClick={onDone} className={linkClass} style={{color: 'var(--c-soft)'}}>
              Lewati
            </button>
          )}
        </header>

        <main
          className="flex w-full max-w-[380px] flex-1 flex-col justify-center py-8"
          style={{touchAction: 'pan-y'}}
          onPointerDown={(e) => {
            swipeStartX.current = e.clientX;
          }}
          onPointerUp={(e) => {
            if (swipeStartX.current === null) return;
            const dx = e.clientX - swipeStartX.current;
            swipeStartX.current = null;
            if (dx <= -48 && !isLast) setStep(step + 1);
            else if (dx >= 48 && step > 0) setStep(step - 1);
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={{opacity: 0, x: 20}}
              animate={{opacity: 1, x: 0}}
              exit={{opacity: 0, x: -20}}
              transition={{duration: 0.22}}
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-[20px]"
                style={{backgroundColor: 'var(--c-card)', border: '1px solid var(--c-line)'}}
                aria-hidden="true"
              >
                <slide.Icon size={28} strokeWidth={1.6} />
              </div>
              <h1 className="font-display mt-7 mb-0 text-[32px] font-bold leading-[1.12] tracking-[-0.035em] [text-wrap:balance]">
                {slide.title}
              </h1>
              <p className="mt-3 mb-0 text-[15px] leading-[1.6]" style={{color: 'var(--c-soft)'}}>
                {slide.body}
              </p>
              <ul className="mt-7 mb-0 list-none p-0" style={{borderTop: '1px solid var(--c-line)'}}>
                {slide.points.map(({Icon, text}) => (
                  <li
                    key={text}
                    className="flex items-center gap-3 py-3.5 text-[14px] font-semibold"
                    style={{borderBottom: '1px solid var(--c-line)'}}
                  >
                    <Icon size={17} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
                    {text}
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="flex w-full max-w-[380px] flex-col gap-5">
          <div className="flex gap-1.5">
            {SLIDES.map((s, i) => (
              <button
                key={s.title}
                type="button"
                aria-label={`Langkah ${i + 1}: ${s.title}`}
                aria-current={i === step ? 'step' : undefined}
                onClick={() => setStep(i)}
                className="h-1 flex-1 rounded-full border-none p-0"
                style={{backgroundColor: i <= step ? 'var(--c-ink)' : 'var(--c-line)'}}
              />
            ))}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={prev}
              disabled={step === 0 && !onBackToLanding}
              className={`${linkClass} disabled:opacity-0`}
              style={{color: 'var(--c-soft)'}}
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={next}
              className="bk-press ml-auto min-h-[50px] min-w-[170px] rounded-2xl border-none px-6 text-[14.5px] font-bold"
              style={{backgroundColor: 'var(--c-berry)', color: 'var(--c-on-berry)'}}
            >
              {isLast ? 'Mulai sekarang' : 'Lanjut'}
            </button>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
