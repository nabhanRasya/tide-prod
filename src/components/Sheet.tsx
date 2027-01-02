import React, {useEffect, useId, useRef} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence, motion, MotionConfig, useDragControls} from 'motion/react';
import {ChevronRight, X} from 'lucide-react';
import {BText, C} from './theme';

// Tumpukan modal: hanya modal teratas yang merespons Escape dan Tab.
const stack: string[] = [];

/** Modal bawah yang bisa digeser ke bawah untuk ditutup. */
export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  onExitComplete,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  onExitComplete?: () => void;
}) {
  const drag = useDragControls();
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    stack.push(id);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = requestAnimationFrame(() => panel.current?.focus({preventScroll: true}));

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = panel.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), [href], input:not(:disabled), select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(id), 1);
      document.body.style.overflow = overflow;
      previous?.focus?.({preventScroll: true});
    };
  }, [open, id]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence onExitComplete={onExitComplete}>
        {open && (
          <div className="fixed inset-0 z-[60] flex items-end justify-center">
            <motion.div
              aria-hidden="true"
              className="absolute inset-0"
              style={{backgroundColor: 'rgba(20, 18, 16, 0.45)'}}
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={onClose}
            />
            <motion.div
              ref={panel}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              tabIndex={-1}
              className="relative flex max-h-[90dvh] w-full max-w-[540px] flex-col rounded-t-[24px] outline-none"
              style={{
                backgroundColor: C.card,
                border: `1px solid ${C.line}`,
                borderBottom: 'none',
                boxShadow: '0 -18px 50px -24px var(--c-drop-shadow)',
              }}
              initial={{y: '100%'}}
              animate={{y: 0}}
              exit={{y: '100%'}}
              transition={{type: 'spring', stiffness: 380, damping: 38}}
              drag="y"
              dragControls={drag}
              dragListener={false}
              dragConstraints={{top: 0, bottom: 0}}
              dragElastic={{top: 0, bottom: 0.8}}
              onDragEnd={(_, info) => {
                if (info.offset.y > 100 || info.velocity.y > 550) onClose();
              }}
            >
              <div
                data-sheet-handle
                className="shrink-0 cursor-grab px-5 pt-3 pb-3 active:cursor-grabbing"
                style={{touchAction: 'none', borderBottom: `1px solid ${C.line}`}}
                onPointerDown={(e) => {
                  if (!(e.target as HTMLElement).closest('button')) drag.start(e);
                }}
              >
                <div aria-hidden="true" className="mx-auto mb-3 h-1.5 w-11 rounded-full" style={{backgroundColor: C.line}} />
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <BText title variant="body" weight={700} style={{display: 'block'}}>
                      {title}
                    </BText>
                    {description && (
                      <BText variant="footnote" color={C.soft} style={{display: 'block', marginTop: 2}}>
                        {description}
                      </BText>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup"
                    onClick={onClose}
                    className="bk-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-none"
                    style={{backgroundColor: C.muted, color: C.ink}}
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>
              <div className="bk-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-[calc(24px+env(safe-area-inset-bottom))]">
                {children}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body,
  );
}

/** Kelompok tombol pengaturan dengan judul. */
export function RowGroup({title, children}: {title: string; children: React.ReactNode}) {
  return (
    <section aria-label={title} className="break-inside-avoid">
      <h2
        className="mb-2 px-1 text-caption1 font-bold uppercase tracking-[0.08em]"
        style={{color: C.soft}}
      >
        {title}
      </h2>
      <div
        className="bk-rows overflow-hidden rounded-2xl"
        style={{backgroundColor: C.card, border: `1px solid ${C.line}`}}
      >
        {children}
      </div>
    </section>
  );
}

export function Row({
  Icon,
  label,
  value,
  onPress,
  danger = false,
}: {
  Icon: React.ComponentType<{size?: number; color?: string; strokeWidth?: number}>;
  label: string;
  value?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const ink = danger ? C.danger : C.ink;
  return (
    <button
      type="button"
      onClick={onPress}
      className="bk-row flex w-full items-center gap-3 border-none bg-transparent px-3 py-3 text-left"
    >
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
        style={{backgroundColor: C.muted}}
      >
        <Icon size={17} color={ink} strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-subheadline font-semibold" style={{color: ink}}>
          {label}
        </span>
        {value && (
          <span className="block truncate text-caption1" style={{color: C.soft}}>
            {value}
          </span>
        )}
      </span>
      <ChevronRight size={17} color={C.soft} className="shrink-0" />
    </button>
  );
}

export const inputStyle: React.CSSProperties = {
  width: '100%',
  minHeight: 46,
  padding: '12px 12px',
  borderRadius: 16,
  border: `1px solid ${C.stroke}`,
  backgroundColor: C.card,
  color: C.ink,
  fontSize: 16,
  colorScheme: 'inherit',
};

export function PrimaryButton({
  children,
  variant = 'primary',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'tonal' | 'surface' | 'danger';
}) {
  const variantClass =
    variant === 'tonal'
      ? 'bk-btn-tonal border-none'
      : variant === 'surface'
        ? 'bk-btn-surface border'
        : variant === 'danger'
          ? 'bk-btn-danger border-none'
          : 'bk-btn-primary border-none';
  return (
    <button
      type="button"
      {...props}
      className={`bk-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-subheadline font-bold ${variantClass} ${props.className || ''}`}
      style={props.style}
    >
      {children}
    </button>
  );
}

export function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Array<{id: T; label: string}>;
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-2xl p-1" style={{backgroundColor: C.muted}}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.id)}
            className="min-h-[38px] flex-1 rounded-xl border-none px-2 text-footnote font-semibold transition-colors duration-150"
            style={{
              backgroundColor: on ? C.card : 'transparent',
              color: on ? C.ink : C.soft,
              boxShadow: on ? '0 2px 6px var(--c-drop-shadow)' : 'none',
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function NumberRow({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const btn = (text: string, aria: string, next: number, disabled: boolean) => (
    <button
      type="button"
      aria-label={aria}
      disabled={disabled}
      onClick={() => onChange(next)}
      className="bk-press bk-btn-tonal flex h-9 w-9 items-center justify-center rounded-full border-none text-body font-bold leading-none"
    >
      {text}
    </button>
  );
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <span className="text-footnote font-semibold" style={{color: C.ink}}>
        {label}
      </span>
      <div className="flex shrink-0 items-center gap-1.5">
        {btn('−', `Kurangi ${label}`, value - 1, value <= min)}
        <span className="min-w-[62px] text-center text-footnote font-bold tabular-nums" style={{color: C.ink}}>
          {value} hari
        </span>
        {btn('+', `Tambah ${label}`, value + 1, value >= max)}
      </div>
    </div>
  );
}
