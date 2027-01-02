import React, {useEffect, useMemo, useRef, useState} from 'react';
import {dayKindWithStats, fmt, fromDay, stats, toDay} from '../lib/cycle';
import {safeProfilePhotoUrl} from '../lib/photo';
import {TabIcon} from './doodles';
import {FadeIn, Pop} from './motion';
import {BText, C, IconButton, Rough} from './theme';

export type Tab = 'Beranda' | 'Komunitas' | 'Curhat' | 'Kalender' | 'Riwayat' | 'Atur';

export const TABS: Tab[] = ['Beranda', 'Komunitas', 'Curhat', 'Kalender', 'Riwayat', 'Atur'];
// Atur lives in the "Lainnya" menu, so the tab bar carries the five daily pages.
const NAV_TABS = TABS.filter((t) => t !== 'Atur');

export const TAB_TINT: Record<Tab, string> = {
  Beranda: C.line,
  Komunitas: C.line,
  Curhat: C.line,
  Kalender: C.line,
  Riwayat: C.line,
  Atur: C.line,
};

export const PageBadge = ({name}: {name: Tab}) => (
  <span
    aria-hidden="true"
    style={{
      width: 40,
      height: 40,
      flexShrink: 0,
      borderRadius: 15,
      background: TAB_TINT[name],
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transform: 'rotate(-6deg)',
    }}
  >
    <TabIcon name={name} on={false} />
  </span>
);

export type MenuItem = {
  id: string;
  label: string;
  hint: string;
  tint: string;
  icon: React.ReactNode;
  active?: boolean;
  dividerAfter?: boolean;
  sectionLabel?: string;
  onPress: () => void;
};

export function MoreMenu({items}: {items: MenuItem[]}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <div ref={ref} style={{position: 'relative', flexShrink: 0}}>
      <button
        type="button"
        aria-label="Lainnya"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="bk-press"
        style={{
          width: 34,
          height: 34,
          borderRadius: 11,
          border: `1px solid ${open ? C.ink : C.line}`,
          padding: 0,
          background: open ? C.ink : C.card,
          boxShadow: '0 1px 3px rgba(31, 29, 26, 0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* four little dots, which turn into a diamond when open */}
        <svg
          width={16}
          height={16}
          viewBox="0 0 20 20"
          style={{transform: open ? 'rotate(45deg)' : 'none', transition: 'transform 220ms'}}
        >
          {[
            [6, 6],
            [14, 6],
            [6, 14],
            [14, 14],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} fill={open ? C.paper : C.ink} />
          ))}
        </svg>
      </button>

      {open && (
        <FadeIn
          y={-8}
          scale={0.96}
          className="bk-scroll"
          style={{
            position: 'absolute',
            right: 0,
            top: 48,
            width: 256,
            maxHeight: 'calc(100dvh - 76px)',
            overflowY: 'auto',
            padding: 8,
            borderRadius: 20,
            background: C.card,
            border: `1px solid ${C.line}`,
            boxShadow: '0 14px 34px -10px rgba(31, 29, 26, 0.16), 0 4px 10px -4px rgba(31, 29, 26, 0.06)',
            transformOrigin: 'top right',
            zIndex: 50,
          }}
        >
          {items.map((it) => (
            <React.Fragment key={it.id}>
              {it.sectionLabel && (
                <div style={{padding: '6px 10px 4px'}}>
                  <BText size={11.5} weight={700} color={C.soft} style={{letterSpacing: '0.04em', textTransform: 'uppercase'}}>
                    {it.sectionLabel}
                  </BText>
                </div>
              )}
              <button
                type="button"
                aria-current={it.active ? 'page' : undefined}
                onClick={() => {
                  setOpen(false);
                  it.onPress();
                }}
                className="bk-press"
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 11,
                  padding: '9px 10px',
                  border: 'none',
                  borderRadius: 14,
                  background: it.active ? C.line : 'transparent',
                  textAlign: 'left',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 36,
                    height: 36,
                    flexShrink: 0,
                    borderRadius: 11,
                    background: it.tint,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {it.icon}
                </span>
                <span style={{display: 'flex', flexDirection: 'column', minWidth: 0, gap: 1}}>
                  <BText size={15} weight={700}>
                    {it.label}
                  </BText>
                  <BText size={12.5} color={C.soft}>
                    {it.hint}
                  </BText>
                </span>
              </button>
              {it.dividerAfter && (
                <div
                  role="separator"
                  style={{height: 1, backgroundColor: C.line, margin: '6px 8px'}}
                />
              )}
            </React.Fragment>
          ))}
        </FadeIn>
      )}
    </div>
  );
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const dayName = (d: string) => HARI[new Date(toDay(d) * 864e5).getUTCDay()];

export const TrophyButton = ({count, onPress}: {count: number; onPress: () => void}) => (
  <IconButton
    name="trophy"
    label={`Misi pencapaian, ${count} selesai`}
    fill={C.card}
    badge={count}
    onPress={onPress}
  />
);

export const ProfileButton = ({
  name,
  photoURL,
  active,
  onPress,
}: {
  name: string;
  photoURL?: string;
  sticker?: string;
  active?: boolean;
  onPress: () => void;
}) => {
  const safeUrl = safeProfilePhotoUrl(photoURL);

  const initial = (name || 'T').slice(0, 1).toUpperCase();

  return (
    <button
      type="button"
      aria-label="Buka profil"
      aria-pressed={!!active}
      onClick={onPress}
      className="bk-press"
      style={{
        width: 34,
        height: 34,
        borderRadius: 99,
        padding: 0,
        border: `1.5px solid ${active ? C.ink : C.line}`,
        backgroundColor: active ? C.muted : C.card,
        overflow: 'hidden',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 1px 3px rgba(31, 29, 26, 0.05)',
      }}
    >
      {safeUrl ? (
        <img
          src={safeUrl}
          alt={name || 'Profil'}
          referrerPolicy="no-referrer"
          style={{width: '100%', height: '100%', objectFit: 'cover'}}
        />
      ) : (
        <BText title size={15} weight={700} color={C.ink}>
          {initial}
        </BText>
      )}
    </button>
  );
};

export function AppBar({
  left,
  title,
  subtitle,
  right,
  desktopProfile,
  lines = 1,
  activeTab,
  missionsOpen,
  onSelectTab,
}: {
  left?: React.ReactNode;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  desktopProfile?: React.ReactNode;
  lines?: number;
  activeTab: Tab;
  missionsOpen: boolean;
  onSelectTab: (tab: Tab) => void;
}) {
  return (
    <header
      className="sticky top-0 z-25 border-b backdrop-blur-md lg:border-b"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 25,
        backgroundColor: 'var(--c-card-glass)',
        borderColor: 'color-mix(in srgb, var(--c-line) 80%, transparent)',
      }}
    >
      {/* Desktop & tablet: clean compact 3-zone header aligned with 1040px grid */}
      <div className="mx-auto hidden max-w-[1040px] items-center justify-between gap-2 px-3 py-1.5 md:flex lg:gap-6 lg:px-6 lg:py-2">
        <button
          type="button"
          onClick={() => onSelectTab('Beranda')}
          aria-label="Tide Beranda"
          className="bk-press flex shrink-0 items-center border-none bg-transparent p-0"
        >
          <span
            className="font-display text-[21px] font-extrabold leading-none tracking-[-0.03em] lg:text-[23px]"
            style={{color: C.berry}}
          >
            tide
          </span>
        </button>

        <nav
          aria-label="Navigasi utama"
          className="flex items-center gap-0.5 lg:gap-1"
        >
          {NAV_TABS.map((t) => {
            const active = activeTab === t && !missionsOpen;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectTab(t)}
                className="bk-press relative inline-flex shrink-0 items-center justify-center gap-1 rounded-xl border-none px-2 whitespace-nowrap lg:gap-1.5 lg:px-3"
                style={{
<<<<<<< HEAD
                  minHeight: 32,
=======
                  minHeight: 34,
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
                  background: active ? C.muted : 'transparent',
                }}
              >
                <span className="hidden lg:flex">
                  <Pop on={active}>
<<<<<<< HEAD
                    <span style={{transform: 'scale(0.84)', display: 'flex'}}>
                      <TabIcon name={t} on={active} />
                    </span>
=======
                    <TabIcon name={t} on={active} />
>>>>>>> a4b0baf (feat: implement markdown parsing and sanitization functions)
                  </Pop>
                </span>
                <BText
                  size={13}
                  weight={active ? 700 : 600}
                  color={active ? C.ink : C.soft}
                  className="text-[12.5px] lg:text-[13px]"
                  style={{whiteSpace: 'nowrap'}}
                >
                  {t}
                </BText>
                {active && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      bottom: 3,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 14,
                      height: 2,
                      borderRadius: 99,
                      background: C.ink,
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
          {right}
          {desktopProfile}
        </div>
      </div>

      {/* Mobile & small tablet: cozy compact AppBar aligned with main grid */}
      <div className="mx-auto w-full max-w-[1040px] md:hidden">
        <div
          className="flex items-center gap-2.5 px-3.5 py-1.5 sm:px-4"
          style={{
            minHeight: 48,
          }}
        >
          {left}
          <div style={{flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 0}}>
            <BText
              title
              size={lines > 1 ? 16 : 18}
              weight={700}
              style={{
                display: 'block',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: lines > 1 ? 'normal' : 'nowrap',
                lineHeight: lines > 1 ? 1.2 : 1.25,
              }}
            >
              {title}
            </BText>
            {!!subtitle && (
              <BText
                size={12}
                weight={500}
                color={C.soft}
                style={{
                  display: 'block',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  lineHeight: 1.3,
                }}
              >
                {subtitle}
              </BText>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">{right}</div>
        </div>
      </div>

    </header>
  );
}

export function BottomNav({
  activeTab,
  missionsOpen,
  onSelectTab,
}: {
  activeTab: Tab;
  missionsOpen: boolean;
  onSelectTab: (tab: Tab) => void;
}) {
  return (
    <nav
      aria-label="Navigasi tab"
      className="pointer-events-none fixed right-0 bottom-0 left-0 z-25 px-4 md:hidden"
      style={{
        paddingTop: 10,
        paddingBottom: 'calc(10px + env(safe-area-inset-bottom))',
        background: 'linear-gradient(180deg, transparent 0%, var(--c-nav-fade) 68%)',
      }}
    >
      <div
        className="backdrop-blur-md"
        style={{
          display: 'flex',
          width: '100%',
          maxWidth: 332,
          margin: '0 auto',
          padding: '4px 6px',
          pointerEvents: 'auto',
          backgroundColor: 'var(--c-nav-glass)',
          border: `1px solid ${C.line}`,
          borderRadius: 20,
          boxShadow: '0 8px 22px -10px var(--c-drop-shadow)',
        }}
      >
        {NAV_TABS.map((t) => {
          const active = activeTab === t && !missionsOpen;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={t}
              title={t}
              onClick={() => onSelectTab(t)}
              className="bk-press"
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 40,
                padding: 0,
                background: 'transparent',
                border: 'none',
                position: 'relative',
              }}
            >
              <span
                style={{
                  width: 40,
                  height: 30,
                  borderRadius: 11,
                  background: active ? C.muted : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <Pop on={active}>
                  <TabIcon name={t} on={active} />
                </Pop>
              </span>
              {active && t !== 'Curhat' && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    bottom: 2,
                    width: 10,
                    height: 2,
                    borderRadius: 99,
                    background: C.ink,
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

const DOT: Record<string, string> = {
  period: '#B0527C',
  predicted: '#F58BB0',
  fertile: '#3B8A70',
  ovulation: '#8C7230',
};

const KIND_NAME: Record<string, string> = {
  period: 'haid',
  predicted: 'prediksi haid',
  fertile: 'masa subur',
  ovulation: 'ovulasi',
};

export const WeekStrip = React.memo(function WeekStrip({
  data,
  today,
  onPress,
  compact = false,
}: {
  data: any;
  today: string;
  onPress: (d?: string) => void;
  compact?: boolean;
}) {
  const days = useMemo(() => {
    const t = toDay(today);
    const monday = t - ((new Date(t * 864e5).getUTCDay() + 6) % 7);
    const s = stats(data.periods, data.settings);
    return Array.from({length: 7}, (_, i) => {
      const d = fromDay(monday + i);
      return {d, kind: dayKindWithStats(d, s, today)};
    });
  }, [data.periods, data.settings, today]);

  return (
    <div
      role="group"
      aria-label="Kalender minggu ini"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
        gap: 6,
        padding: compact ? 0 : '0 16px 10px',
        width: '100%',
      }}
    >
      {days.map(({d, kind}) => {
        const now = d === today;
        return (
          <button
            key={d}
            type="button"
            aria-current={now ? 'date' : undefined}
            aria-label={`Buka kalender ${fmt(d)}${kind ? `, ${KIND_NAME[kind]}` : ''}`}
            onClick={() => onPress(d)}
            className="bk-press"
            style={{
              position: 'relative',
              background: 'transparent',
              border: 'none',
              padding: 0,
              width: '100%',
            }}
          >
            <Rough
              fill={now ? C.ink : C.paper}
              stroke={now ? 'none' : C.line}
              width={1}
              radius={11}
              shadow={now ? 1 : 0}
            />
            <span
              style={{
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '4px 0',
                gap: 1,
              }}
            >
              <BText size={10.5} weight={now ? 600 : 500} color={now ? C.paper : C.soft}>
                {dayName(d).slice(0, 3)}
              </BText>
              <BText size={14} tabular weight={700} color={now ? C.paper : C.ink}>
                {Number(d.slice(8))}
              </BText>
              <span
                aria-hidden="true"
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: 3,
                  backgroundColor: now && kind ? C.paper : (kind && DOT[kind]) || 'transparent',
                  display: 'block',
                }}
              />
            </span>
          </button>
        );
      })}
    </div>
  );
});
