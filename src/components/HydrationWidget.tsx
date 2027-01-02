import React, {useEffect, useMemo, useState} from 'react';
import {
  Bell,
  BellOff,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  buildRecentHydrationDays,
  clampWaterMl,
  computeHydrationProgress,
  formatHourMinute,
  formatWaterMl,
  getHydrationGoal,
  getHydrationReminderStatus,
  normalizeWaterSettings,
  WATER_GLASS_ML,
  WATER_INTERVAL_OPTIONS,
} from '../lib/hydration';
import {LiquidProgressBar, NumberTicker, ShimmerButton} from './magicui';
import {Pop} from './motion';
import {BText, C} from './theme';

const LAST_DRINK_KEY = 'tide_water_last_drink_at_v1';
const SNOOZE_UNTIL_KEY = 'tide_water_snooze_until_v1';

function readTs(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const n = raw ? Number(raw) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function writeTs(key: string, val: number) {
  try {
    if (val > 0) window.localStorage.setItem(key, String(val));
    else window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

const WaterRing = React.memo(function WaterRing({
  pct,
  currentMl,
  targetMl,
  accent,
  track,
  completed,
}: {
  pct: number;
  currentMl: number;
  targetMl: number;
  accent: string;
  track: string;
  completed: boolean;
}) {
  const size = 76;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, pct)) / 100) * circ;

  return (
    <div
      role="progressbar"
      aria-label="Progres konsumsi air harian"
      aria-valuemin={0}
      aria-valuemax={targetMl}
      aria-valuenow={Math.min(currentMl, targetMl)}
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{transform: 'rotate(-90deg)'}}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {pct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={completed ? C.leaf : accent}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circ}`}
            style={{transition: 'stroke-dasharray 380ms cubic-bezier(0.22, 1, 0.36, 1), stroke 220ms ease'}}
          />
        )}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        {completed ? (
          <Pop on>
            <Check size={22} color={C.leaf} strokeWidth={2.8} />
          </Pop>
        ) : (
          <BText variant="callout" weight={700} color={C.ink} tabular style={{lineHeight: 1.05}}>
            <NumberTicker value={pct} duration={320} />%
          </BText>
        )}
      </div>
    </div>
  );
});

const GlassIcon = React.memo(function GlassIcon({
  filled,
  accent,
}: {
  filled: boolean;
  accent: string;
}) {
  return (
    <svg width={18} height={22} viewBox="0 0 18 22" aria-hidden="true">
      <path
        d="M2.2 2.5h13.6l-1.5 16.3a1.5 1.5 0 0 1-1.5 1.4H5.2a1.5 1.5 0 0 1-1.5-1.4L2.2 2.5Z"
        fill={filled ? `${accent}24` : 'transparent'}
        stroke={filled ? accent : 'var(--c-line)'}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M3.6 8.2c1.6-.8 3.2.8 5.4 0s3.8-.6 5.4 0l-.9 10a1 1 0 0 1-1 .9H5.5a1 1 0 0 1-1-.9l-.9-10Z"
          fill={accent}
          opacity={0.82}
        />
      )}
    </svg>
  );
});

export const HydrationWidget = React.memo(function HydrationWidget({
  phase,
  today,
  logs,
  settings,
  onSetWater,
  onSettings,
}: {
  phase: string;
  today: string;
  logs: Record<string, any>;
  settings: any;
  onSetWater: (date: string, nextMl: number) => void;
  onSettings: (patch: any) => void;
}) {
  const goal = useMemo(() => getHydrationGoal(phase), [phase]);
  const waterSettings = useMemo(() => normalizeWaterSettings(settings), [settings]);
  const todayMl = clampWaterMl(logs?.[today]?.waterMl);
  const progress = useMemo(
    () => computeHydrationProgress(todayMl, goal.targetMl),
    [todayMl, goal.targetMl],
  );
  const recentDays = useMemo(
    () => buildRecentHydrationDays(logs, today, goal.targetMl, 7),
    [logs, today, goal.targetMl],
  );

  const [showReminder, setShowReminder] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastDrinkAt, setLastDrinkAt] = useState(() => readTs(LAST_DRINK_KEY));
  const [snoozeUntil, setSnoozeUntil] = useState(() => readTs(SNOOZE_UNTIL_KEY));
  const [notifPermission, setNotifPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const nowDate = new Date(nowMs);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  const reminderStatus = useMemo(
    () =>
      getHydrationReminderStatus({
        settings: waterSettings,
        completed: progress.completed,
        nowMs,
        nowMinutes,
        lastDrinkAt,
        snoozeUntil,
      }),
    [waterSettings, progress.completed, nowMs, nowMinutes, lastDrinkAt, snoozeUntil],
  );

  const recordWater = (nextMl: number, countsAsDrink = true) => {
    const clamped = clampWaterMl(nextMl);
    onSetWater(today, clamped);
    if (countsAsDrink && clamped > todayMl) {
      const ts = Date.now();
      setLastDrinkAt(ts);
      setSnoozeUntil(0);
      writeTs(LAST_DRINK_KEY, ts);
      writeTs(SNOOZE_UNTIL_KEY, 0);
    }
  };

  const handleSnooze = () => {
    const until = Date.now() + 30 * 60 * 1000;
    setSnoozeUntil(until);
    writeTs(SNOOZE_UNTIL_KEY, until);
  };

  const handleToggleReminder = (nextOn: boolean) => {
    onSettings({
      waterRemind: nextOn,
      waterIntervalHours: waterSettings.waterIntervalHours,
      waterStartHour: waterSettings.waterStartHour,
      waterEndHour: waterSettings.waterEndHour,
    });
    if (nextOn && !lastDrinkAt) {
      const ts = Date.now();
      setLastDrinkAt(ts);
      writeTs(LAST_DRINK_KEY, ts);
    }
  };

  const handleRequestBrowserNotif = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPermission(res);
    } catch {
      // ignore permission errors
    }
  };

  const activeAccent = progress.completed ? C.leaf : goal.accent;
  const goalAccentText = `color-mix(in srgb, ${goal.accent} 58%, var(--c-ink))`;
  const activeAccentText = progress.completed ? C.leaf : goalAccentText;
  const accentSoftBg = `color-mix(in srgb, ${goal.accent} 14%, transparent)`;
  const accentSurfaceBg = `color-mix(in srgb, ${goal.accent} 10%, var(--c-card))`;
  const accentTrackBg = `color-mix(in srgb, ${goal.accent} 18%, var(--c-card))`;

  return (
    <section
      aria-label="Air minum harian"
      style={{
        borderRadius: 24,
        backgroundColor: C.card,
        border: `1px solid ${C.line}`,
        padding: 16,
        boxShadow: '0 2px 10px -4px var(--c-drop-shadow)',
      }}
    >
      {/* Clean single-row header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 12, minWidth: 0}}>
          <div
            aria-hidden="true"
            style={{
              width: 34,
              height: 34,
              borderRadius: 12,
              backgroundColor: progress.completed ? C.mint : accentSoftBg,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Droplets size={18} color={activeAccent} strokeWidth={2.2} />
          </div>
          <div style={{minWidth: 0}}>
            <BText title variant="callout" weight={700} style={{display: 'block', lineHeight: 1.15}}>
              Air minum
            </BText>
            <BText variant="caption1" weight={600} color={activeAccentText} tabular style={{display: 'block', marginTop: 2}}>
              {goal.phase === 'empty'
                ? `${goal.phaseLabel} · ${formatWaterMl(goal.targetMl)} ml`
                : `${goal.phaseLabel} · ${formatWaterMl(goal.targetMl)} ml`}
            </BText>
          </div>
        </div>

        <button
          type="button"
          aria-label="Atur pengingat air minum"
          aria-expanded={showReminder}
          onClick={() => setShowReminder((v) => !v)}
          className="bk-press"
          style={{
            minHeight: 36,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 12,
            border: `1px solid ${waterSettings.waterRemind ? `${goal.accent}55` : C.line}`,
            backgroundColor: waterSettings.waterRemind ? accentSoftBg : C.paper,
            color: waterSettings.waterRemind ? goalAccentText : C.soft,
            fontSize: 12.5,
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {waterSettings.waterRemind ? <Bell size={14} /> : <BellOff size={14} />}
          <span>{waterSettings.waterRemind ? reminderStatus.nextLabel : 'Pengingat'}</span>
        </button>
      </div>

      {/* Due reminder callout */}
      {reminderStatus.due && (
        <div
          role="status"
          aria-live="polite"
          style={{
            marginBottom: 12,
            padding: '12px 12px',
            borderRadius: 16,
            backgroundColor: accentSurfaceBg,
            border: `1px solid ${goal.accent}33`,
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: '1 1 180px'}}>
            <Clock size={15} color={goal.accent} style={{flexShrink: 0}} />
            <BText variant="caption1" weight={600} color={C.ink}>
              Waktunya minum segelas air ({formatWaterMl(WATER_GLASS_ML)} ml)
            </BText>
          </div>
          <div style={{display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0}}>
            <button
              type="button"
              onClick={handleSnooze}
              className="bk-press"
              style={{
                minHeight: 32,
                padding: '4px 12px',
                borderRadius: 8,
                border: `1px solid ${C.line}`,
                backgroundColor: C.card,
                color: C.soft,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Tunda
            </button>
            <button
              type="button"
              onClick={() => recordWater(todayMl + WATER_GLASS_ML)}
              className="bk-press"
              style={{
                minHeight: 32,
                padding: '4px 12px',
                borderRadius: 8,
                border: 'none',
                backgroundColor: goal.accent,
                color: C.onBerry,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              Sudah minum
            </button>
          </div>
        </div>
      )}

      {/* Simplified progress core */}
      <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
        <WaterRing
          pct={progress.pct}
          currentMl={progress.currentMl}
          targetMl={progress.targetMl}
          accent={goal.accent}
          track={accentTrackBg}
          completed={progress.completed}
        />

        <div style={{flex: 1, minWidth: 0}}>
          <div style={{display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap'}}>
            <BText title variant="title2" weight={800} color={C.ink} tabular style={{lineHeight: 1.08}}>
              <NumberTicker value={progress.currentMl} duration={360} formatter={formatWaterMl} />
            </BText>
            <BText variant="footnote" weight={600} color={C.soft} tabular>
              / {formatWaterMl(progress.targetMl)} ml
            </BText>
          </div>
          <BText
            variant="caption1"
            weight={600}
            color={progress.completed ? C.leaf : C.soft}
            tabular
            style={{display: 'block', marginTop: 2, marginBottom: 8}}
          >
            {progress.completed
              ? 'Target hari ini tercapai!'
              : `Kurang ${formatWaterMl(progress.remainingMl)} ml · ${progress.glassesDone}/${progress.glassesTotal} gelas`}
          </BText>
          <LiquidProgressBar
            pct={progress.pct}
            accent={activeAccent}
            track={accentTrackBg}
            height={7}
          />
        </div>
      </div>

      {/* Single calm action row */}
      <div style={{display: 'flex', alignItems: 'center', gap: 8, marginTop: 12}}>
        <ShimmerButton
          fill={progress.completed ? C.mint : goal.accent}
          color={progress.completed ? C.leaf : C.onBerry}
          stroke={progress.completed ? `color-mix(in srgb, ${C.leaf} 30%, transparent)` : goal.accent}
          minHeight={40}
          ariaLabel="Tambah 250 ml (1 gelas)"
          onClick={() => recordWater(todayMl + WATER_GLASS_ML)}
          style={{
            flex: '1 1 0%',
            minWidth: 0,
            padding: '6px 12px',
            borderRadius: 12,
            fontSize: 13.5,
            boxShadow: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <Plus size={15} strokeWidth={2.5} style={{flexShrink: 0}} />
          <span>250 ml</span>
        </ShimmerButton>

        <button
          type="button"
          onClick={() => recordWater(todayMl + WATER_GLASS_ML * 2)}
          className="bk-press"
          aria-label="Tambah 500 ml (Botol)"
          style={{
            flex: '1 1 0%',
            minWidth: 0,
            minHeight: 40,
            borderRadius: 12,
            border: `1px solid ${C.line}`,
            backgroundColor: C.paper,
            color: C.ink,
            fontSize: 13.5,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            padding: '6px 12px',
            whiteSpace: 'nowrap',
          }}
        >
          <Plus size={14} strokeWidth={2.3} style={{flexShrink: 0}} />
          <span>500 ml</span>
        </button>

        <button
          type="button"
          aria-label="Kurangi 250 ml"
          disabled={todayMl <= 0}
          onClick={() => recordWater(todayMl - WATER_GLASS_ML, false)}
          className="bk-press"
          style={{
            width: 40,
            height: 40,
            borderRadius: 12,
            border: `1px solid ${C.line}`,
            backgroundColor: C.paper,
            color: todayMl > 0 ? C.ink : C.soft,
            opacity: todayMl > 0 ? 1 : 0.45,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Minus size={16} />
        </button>

        {todayMl > 0 && (
          <button
            type="button"
            aria-label="Reset air minum hari ini"
            onClick={() => recordWater(0, false)}
            className="bk-press"
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              border: `1px solid ${C.line}`,
              backgroundColor: C.paper,
              color: C.soft,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>

      {/* Expandable inline reminder settings */}
      {showReminder && (
        <div
          style={{
            marginTop: 12,
            padding: 12,
            borderRadius: 16,
            backgroundColor: C.paper,
            border: `1px solid ${C.line}`,
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12}}>
            <BText variant="footnote" weight={700} color={C.ink}>
              Pengingat berkala
            </BText>
            <div style={{display: 'flex', gap: 6}}>
              <button
                type="button"
                aria-pressed={waterSettings.waterRemind}
                onClick={() => handleToggleReminder(true)}
                className="bk-press"
                style={{
                  minHeight: 32,
                  padding: '4px 12px',
                  borderRadius: 8,
                  border: `1px solid ${waterSettings.waterRemind ? goal.accent : C.line}`,
                  backgroundColor: waterSettings.waterRemind ? accentSoftBg : C.card,
                  color: waterSettings.waterRemind ? goalAccentText : C.soft,
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Aktif
              </button>
              <button
                type="button"
                aria-pressed={!waterSettings.waterRemind}
                onClick={() => handleToggleReminder(false)}
                className="bk-press"
                style={{
                  minHeight: 32,
                  padding: '4px 12px',
                  borderRadius: 8,
                  border: `1px solid ${!waterSettings.waterRemind ? C.stroke : C.line}`,
                  backgroundColor: !waterSettings.waterRemind ? C.card : 'transparent',
                  color: !waterSettings.waterRemind ? C.ink : C.soft,
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                Mati
              </button>
            </div>
          </div>

          <div style={{marginTop: 12, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6}}>
            <BText variant="caption1" weight={600} color={C.soft} style={{marginRight: 2}}>
              Interval:
            </BText>
            {WATER_INTERVAL_OPTIONS.map((hrs) => {
              const active = waterSettings.waterIntervalHours === hrs;
              return (
                <button
                  key={hrs}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onSettings({
                      waterRemind: true,
                      waterIntervalHours: hrs,
                      waterStartHour: waterSettings.waterStartHour,
                      waterEndHour: waterSettings.waterEndHour,
                    })
                  }
                  className="bk-press"
                  style={{
                    minHeight: 30,
                    padding: '4px 12px',
                    borderRadius: 8,
                    border: `1px solid ${active ? goal.accent : C.line}`,
                    backgroundColor: active ? accentSoftBg : C.card,
                    color: active ? goalAccentText : C.soft,
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {hrs} jam
                </button>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 12,
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
              <BText variant="caption1" weight={600} color={C.soft}>
                Jam aktif:
              </BText>
              <select
                aria-label="Jam mulai pengingat air"
                value={waterSettings.waterStartHour}
                onChange={(e) => onSettings({waterStartHour: Number(e.target.value)})}
                style={{
                  minHeight: 30,
                  borderRadius: 8,
                  border: `1px solid ${C.line}`,
                  backgroundColor: C.card,
                  color: C.ink,
                  padding: '2px 6px',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {[6, 7, 8, 9, 10].map((h) => (
                  <option key={h} value={h}>
                    {formatHourMinute(h)}
                  </option>
                ))}
              </select>
              <BText variant="caption1" color={C.soft}>–</BText>
              <select
                aria-label="Jam selesai pengingat air"
                value={waterSettings.waterEndHour}
                onChange={(e) => onSettings({waterEndHour: Number(e.target.value)})}
                style={{
                  minHeight: 30,
                  borderRadius: 8,
                  border: `1px solid ${C.line}`,
                  backgroundColor: C.card,
                  color: C.ink,
                  padding: '2px 6px',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {[18, 19, 20, 21, 22, 23].map((h) => (
                  <option key={h} value={h}>
                    {formatHourMinute(h)}
                  </option>
                ))}
              </select>
            </div>

            {notifPermission === 'default' && (
              <button
                type="button"
                onClick={() => void handleRequestBrowserNotif()}
                className="bk-press"
                style={{
                  minHeight: 30,
                  padding: '4px 12px',
                  borderRadius: 8,
                  border: `1px solid ${goal.accent}55`,
                  backgroundColor: C.card,
                  color: goalAccentText,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                Izinkan notifikasi
              </button>
            )}
          </div>

          <BText variant="caption1" color={C.soft} style={{display: 'block', marginTop: 8}}>
            {waterSettings.waterRemind
              ? `Aktif tiap ${waterSettings.waterIntervalHours} jam (${formatHourMinute(waterSettings.waterStartHour)}–${formatHourMinute(waterSettings.waterEndHour)}).`
              : 'Pengingat lembut muncul di Beranda selama Tide dibuka.'}
          </BText>
        </div>
      )}

      {/* Quiet disclosure footer for glasses & 7-day history */}
      <div
        style={{
          marginTop: 12,
          paddingTop: 12,
          borderTop: `1px solid ${C.line}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <BText
          variant="caption1"
          color={C.soft}
          style={{
            flex: 1,
            minWidth: 0,
            lineHeight: 1.4,
          }}
        >
          {goal.tip}
        </BText>
        <button
          type="button"
          aria-expanded={showDetail}
          onClick={() => setShowDetail((v) => !v)}
          className="bk-press"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            border: 'none',
            background: 'transparent',
            padding: '4px 2px',
            color: goalAccentText,
            fontSize: 12.5,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          <span>{showDetail ? 'Tutup' : 'Detail & 7 hr'}</span>
          {showDetail ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {showDetail && (
        <div style={{marginTop: 12, display: 'flex', flexDirection: 'column', gap: 12}}>
          <BText variant="caption1" color={C.soft} style={{lineHeight: 1.45}}>
            {goal.reason}
          </BText>

          <div
            role="group"
            aria-label="Pilih jumlah gelas air (250 ml per gelas)"
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${Math.min(progress.glassesTotal, 10)}, minmax(0, 1fr))`,
              gap: 4,
              padding: '8px 8px',
              borderRadius: 12,
              backgroundColor: C.paper,
              border: `1px solid ${C.line}`,
            }}
          >
            {Array.from({length: progress.glassesTotal}, (_, i) => {
              const glassNum = i + 1;
              const filled = glassNum <= progress.glassesDone;
              const nextValue =
                filled && glassNum === progress.glassesDone
                  ? (glassNum - 1) * WATER_GLASS_ML
                  : glassNum * WATER_GLASS_ML;
              return (
                <button
                  key={glassNum}
                  type="button"
                  aria-label={`Gelas ke-${glassNum} (${formatWaterMl(glassNum * WATER_GLASS_ML)} ml)`}
                  aria-pressed={filled}
                  onClick={() => recordWater(nextValue, nextValue > todayMl)}
                  className="bk-press"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    minHeight: 34,
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                    cursor: 'pointer',
                  }}
                >
                  <GlassIcon filled={filled} accent={activeAccent} />
                </button>
              );
            })}
          </div>

          <div
            aria-label="Riwayat konsumsi air 7 hari terakhir"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
              gap: 8,
              paddingTop: 2,
            }}
          >
            {recentDays.map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${formatWaterMl(d.ml)} ml`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    width: '100%',
                    maxWidth: 28,
                    height: 44,
                    borderRadius: 8,
                    backgroundColor: accentSoftBg,
                    display: 'flex',
                    alignItems: 'flex-end',
                    overflow: 'hidden',
                    border: d.isToday ? `1px solid ${goal.accent}` : '1px solid transparent',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: `${Math.max(d.ml > 0 ? 12 : 0, d.pct)}%`,
                      backgroundColor: d.pct >= 100 ? C.leaf : goal.accent,
                      borderRadius: 8,
                      transition: 'height 260ms ease',
                    }}
                  />
                </div>
                <BText
                  variant="caption1"
                  weight={d.isToday ? 700 : 500}
                  color={d.isToday ? C.ink : C.soft}
                >
                  {d.label}
                </BText>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
});
