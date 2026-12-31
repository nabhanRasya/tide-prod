import React, {useEffect, useMemo, useRef, useState} from 'react';
import {makeBackup, readBackup} from '../lib/backup';
import {buildCycleCalendarEvents, buildCycleIcs, buildGoogleCalendarUrl} from '../lib/calendarSync';
import {fmt, stats, summary} from '../lib/cycle';
import {formatHourMinute, normalizeWaterSettings} from '../lib/hydration';
import {CYCLE_GOAL_CHOICES, normalizeCycleGoal} from '../lib/wellness';
import {formatAuthError, ProviderButton} from './AuthButtons';
import {ConnectorPanel} from './ConnectorPanel';
import {DoctorReport} from './DoctorReport';
import {Mascot} from './doodles';
import {type InfoPageId} from './InfoPages';
import {Bell, Calendar, ChevronDown, ChevronRight, Download, FileText, HelpCircle, HeartPulse, Info, ShieldCheck, Upload} from 'lucide-react';
import {AuroraBackdrop, BlurFade, BorderBeam, DotPattern, ShimmerButton} from './magicui';
import {FadeIn} from './motion';
import {BText, Button, C, Chip, Glyph, Heading, Rough, RoughLine, Sketch} from './theme';

const rowStyle: React.CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
  alignItems: 'center',
};

export function Box({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  secureTextEntry = false,
  readOnly = false,
  maxLength,
  ariaLabel,
  style,
  inputStyle,
  autoFocus = false,
  inputMode,
}: {
  value: string;
  onChangeText?: (val: string) => void;
  placeholder?: string;
  multiline?: boolean;
  secureTextEntry?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  ariaLabel?: string;
  style?: React.CSSProperties;
  inputStyle?: React.CSSProperties;
  autoFocus?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  return (
    <div style={{position: 'relative', ...style}}>
      <Rough fill={C.card} stroke={C.line} width={1} radius={13} />
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChangeText?.(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          maxLength={maxLength}
          aria-label={ariaLabel}
          style={{
            position: 'relative',
            width: '100%',
            padding: '10px 14px',
            background: 'transparent',
            border: 'none',
            fontSize: 14.5,
            lineHeight: 1.5,
            color: C.ink,
            resize: 'vertical',
            outline: 'none',
            ...inputStyle,
          }}
        />
      ) : (
        <input
          type={secureTextEntry ? 'password' : 'text'}
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChangeText?.(e.target.value)}
          placeholder={placeholder}
          readOnly={readOnly}
          maxLength={maxLength}
          aria-label={ariaLabel}
          autoFocus={autoFocus}
          style={{
            position: 'relative',
            width: '100%',
            minHeight: 44,
            padding: '10px 14px',
            background: 'transparent',
            border: 'none',
            fontSize: 15,
            color: C.ink,
            outline: 'none',
            ...inputStyle,
          }}
        />
      )}
    </div>
  );
}

function Stepper({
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
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '6px 0',
      }}
    >
      <BText size={14} weight={600} color={C.ink}>
        {label}
      </BText>
      <div style={{display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0}}>
        <Button
          label="−"
          size="sm"
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - 1))}
        />
        <BText size={17} weight={700} tabular style={{minWidth: 62, textAlign: 'center'}}>
          {value} hari
        </BText>
        <Button
          label="+"
          size="sm"
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + 1))}
        />
      </div>
    </div>
  );
}

function ResetButton({onReset, label = 'Hapus semua data'}: {onReset: () => void; label?: string}) {
  const [sure, setSure] = useState(false);
  return (
    <div style={rowStyle}>
      <Button
        label={sure ? 'Ketuk lagi untuk menghapus semua' : label}
        color={C.berry}
        fill={sure ? C.blush : C.card}
        size="sm"
        onPress={() => {
          if (sure) onReset();
          setSure(!sure);
        }}
      />
      {sure && (
        <Button label="Batal" size="sm" onPress={() => setSure(false)} />
      )}
    </div>
  );
}

export function Settings({
  data,
  hasPin,
  onSettings,
  onPin,
  onRestore,
  onReset,
  onName,
  onShareApp,
  onOpenInfo,
  onApplyConnectorChanges,
}: {
  data: any;
  hasPin: boolean;
  onSettings: (patch: any) => void;
  onPin: (pin: string | null) => void;
  onRestore: (d: any) => void;
  onReset: () => void;
  onName: (n: string) => void;
  onShareApp?: () => void;
  onOpenInfo?: (page: InfoPageId) => void;
  onApplyConnectorChanges?: (changes: any[]) => number;
}) {
  const s = data.settings;
  const auto = stats(data.periods, {...s, manual: false});
  const [pin, setPinText] = useState('');
  const [msg, setMsg] = useState('');
  const [connectorOpen, setConnectorOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const [backupError, setBackupError] = useState('');
  const [pendingRestore, setPendingRestore] = useState<any>(null);
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported',
  );
  const [notifFeedback, setNotifFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nick, setNick] = useState(s.name || '');
  const [savedNick, setSavedNick] = useState(false);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const cycleSummary: any = useMemo(() => summary(data.periods, todayIso, s), [data.periods, todayIso, s]);
  const waterSettings = useMemo(() => normalizeWaterSettings(s), [s]);
  const upcomingEvents = useMemo(
    () => buildCycleCalendarEvents(data.periods, s, todayIso, 2).slice(0, 3),
    [data.periods, s, todayIso],
  );
  const activeGoal = normalizeCycleGoal(s.cycleGoal);

  useEffect(() => {
    setNick(s.name || '');
  }, [s.name]);

  const submitPin = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (pin.length !== 4) {
      setMsg('PIN harus 4 angka.');
      return;
    }
    onPin(pin);
    setPinText('');
    setMsg('');
  };

  const submitNick = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (nick.trim()) {
      onName(nick.trim());
      setSavedNick(true);
    }
  };

  const requestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifFeedback('Peramban ini tidak mendukung notifikasi sistem.');
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setNotifPerm(result);
      if (result === 'granted') {
        setNotifFeedback('Notifikasi aktif untuk pengingat siklus dan hidrasi.');
        try {
          new window.Notification('Pengingat Tide aktif', {
            body: 'Kamu akan menerima pengingat jadwal haid dan hidrasi saat membuka Tide.',
          });
        } catch {
          // Ignore notification preview error inside restricted frames
        }
      } else if (result === 'denied') {
        setNotifFeedback('Izin notifikasi diblokir di pengaturan peramban.');
      }
    } catch {
      setNotifFeedback('Izin notifikasi tidak dapat dibuka di jendela ini.');
    }
  };

  const downloadIcs = () => {
    const ics = buildCycleIcs(data.periods, s, todayIso, 3);
    const blob = new Blob([ics], {type: 'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tide-jadwal-siklus-${todayIso}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    setNotifFeedback('Berkas kalender (.ics) diunduh.');
  };

  const handleBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError('');
    setBackupNotice('');
    try {
      const content = await file.text();
      const parsed = readBackup(content);
      if (!parsed) {
        setPendingRestore(null);
        setBackupError('Berkas ini bukan cadangan Tide yang valid.');
        return;
      }
      setPendingRestore(parsed);
    } catch {
      setPendingRestore(null);
      setBackupError('Gagal membaca berkas cadangan.');
    }
  };

  return (
    <FadeIn className="space-y-4 md:space-y-4 lg:space-y-6">
      <div className="hidden md:block">
        <BText title size={24} weight={700} className="text-[22px] lg:text-[28px]" style={{display: 'block'}}>
          Pengaturan
        </BText>
        <BText size={13.5} color={C.soft} className="text-[13px] lg:text-[14.5px]" style={{display: 'block', marginTop: 2}}>
          Siklus, pengingat, tampilan, keamanan PIN, dan cadangan data.
        </BText>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 lg:gap-6">
        {/* Kolom Kiri: Siklusku, Tampilan & Privasi, Cadangan Berkas */}
        <div className="flex flex-col gap-4 lg:gap-6">
          <Sketch>
            <Heading>Siklusku</Heading>
            <div style={{...rowStyle, marginTop: 10}}>
              <Chip
                label="Otomatis"
                on={!s.manual}
                onPress={() => onSettings({manual: false})}
              />
              <Chip
                label="Atur sendiri"
                on={s.manual}
                onPress={() => onSettings({manual: true})}
              />
            </div>
            <BText size={14} color={C.soft} style={{display: 'block', marginTop: 8}}>
              {s.manual
                ? 'Prediksi memakai angkamu sendiri.'
                : `Otomatis: ${auto.cycle} hari siklus, ${auto.period} hari haid. Angka di bawah dipakai jika catatan belum cukup.`}
            </BText>
            <RoughLine color={C.line} style={{margin: '12px 0 8px'}} />
            <Stepper
              label="Panjang siklus"
              value={s.cycle}
              min={21}
              max={45}
              onChange={(cycle) => onSettings({cycle})}
            />
            <Stepper
              label="Lama haid"
              value={s.period}
              min={2}
              max={10}
              onChange={(period) => onSettings({period})}
            />
            <RoughLine color={C.line} style={{margin: '10px 0 10px'}} />
            <BText size={13.5} weight={600} color={C.soft} style={{display: 'block', marginBottom: 6}}>
              Tujuan siklus
            </BText>
            <div style={rowStyle}>
              {CYCLE_GOAL_CHOICES.map((choice) => (
                <Chip
                  key={choice.id}
                  label={choice.label}
                  on={activeGoal === choice.id}
                  fill={C.lilac}
                  onPress={() => onSettings({cycleGoal: choice.id})}
                />
              ))}
            </div>
            <BText size={12.5} color={C.soft} style={{display: 'block', marginTop: 6}}>
              {CYCLE_GOAL_CHOICES.find((c) => c.id === activeGoal)?.desc}
            </BText>
          </Sketch>

          <Sketch>
            <Heading>Tampilan & Kunci PIN</Heading>
            <BText size={13.5} weight={600} color={C.soft} style={{display: 'block', marginTop: 10}}>
              Mode warna
            </BText>
            <div style={{...rowStyle, marginTop: 6}}>
              <Chip
                label="Terang"
                on={(s.colorMode || 'light') !== 'dark'}
                fill={C.lilac}
                onPress={() => onSettings({colorMode: 'light'})}
              />
              <Chip
                label="Gelap"
                on={s.colorMode === 'dark'}
                fill={C.lilac}
                onPress={() => onSettings({colorMode: 'dark'})}
              />
            </div>

            <RoughLine color={C.line} style={{margin: '14px 0 12px'}} />

            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
              <BText size={14} weight={700} color={C.ink}>
                Kunci PIN layar
              </BText>
              {hasPin && (
                <span style={{display: 'inline-flex', alignItems: 'center', gap: 4}}>
                  <Glyph name="lock" size={15} color={C.leaf} />
                  <BText size={13.5} weight={700} color={C.leaf}>
                    Aktif
                  </BText>
                </span>
              )}
            </div>
            {hasPin ? (
              <div style={{marginTop: 10}}>
                <Button
                  label="Matikan kunci"
                  size="sm"
                  onPress={() => {
                    onPin(null);
                    setMsg('');
                  }}
                />
              </div>
            ) : (
              <form onSubmit={submitPin} style={{display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10}}>
                <Box
                  value={pin}
                  inputMode="numeric"
                  secureTextEntry
                  placeholder="PIN 4 angka"
                  ariaLabel="PIN baru"
                  style={{flex: 1, minWidth: 140}}
                  onChangeText={(t) => {
                    setPinText(t.replace(/\D/g, '').slice(0, 4));
                    if (msg) setMsg('');
                  }}
                />
                <Button
                  type="submit"
                  label="Aktifkan"
                  fill={C.muted}
                  color={C.ink}
                  stroke={C.line}
                />
              </form>
            )}
            {!!msg && (
              <div style={{display: 'flex', alignItems: 'center', gap: 6, marginTop: 8}}>
                <Glyph name="alert" size={15} color={C.berry} />
                <BText size={13.5} weight={600} color={C.berry}>
                  {msg}
                </BText>
              </div>
            )}
            <BText size={13} color={C.soft} style={{display: 'block', marginTop: 8}}>
              PIN ini menjaga privasi layar aplikasi di perangkatmu.
            </BText>
          </Sketch>

          <Sketch>
            <Heading>Cadangan berkas</Heading>
            <BText size={13.5} color={C.soft} style={{display: 'block', marginTop: 6}}>
              Simpan atau pulihkan data pribadimu lewat berkas JSON. Data juga tersinkron otomatis saat kamu masuk akun.
            </BText>
            <div style={{...rowStyle, marginTop: 12}}>
              <button
                type="button"
                onClick={() => {
                  const text = makeBackup(data);
                  const blob = new Blob([text], {type: 'application/json'});
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `tide-backup-${todayIso}.json`;
                  a.click();
                  URL.revokeObjectURL(url);
                  setBackupError('');
                  setBackupNotice('Berkas cadangan (.json) berhasil diunduh.');
                }}
                className="bk-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold"
                style={{backgroundColor: C.muted, color: C.ink, border: `1px solid ${C.line}`}}
              >
                <Download size={15} />
                <span>Unduh cadangan (.json)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(e) => void handleBackupFile(e)}
                style={{display: 'none'}}
                aria-label="Pilih berkas cadangan JSON"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bk-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold"
                style={{backgroundColor: C.card, color: C.ink, border: `1px solid ${C.line}`}}
              >
                <Upload size={15} />
                <span>Unggah berkas (.json)</span>
              </button>
            </div>

            {!!backupNotice && (
              <BText size={13.5} weight={600} color={C.leaf} style={{display: 'block', marginTop: 10}}>
                {backupNotice}
              </BText>
            )}
            {!!backupError && (
              <BText size={13.5} weight={600} color={C.berry} style={{display: 'block', marginTop: 10}}>
                {backupError}
              </BText>
            )}

            {pendingRestore && (
              <div
                className="mt-3 rounded-xl p-3"
                style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
              >
                <BText size={13.5} weight={700} color={C.ink} style={{display: 'block'}}>
                  Berkas valid siap dipulihkan
                </BText>
                <BText size={12.5} color={C.soft} style={{display: 'block', marginTop: 2}}>
                  {pendingRestore.periods?.length || 0} catatan haid · {Object.keys(pendingRestore.logs || {}).length} hari jurnal. Data saat ini akan diganti.
                </BText>
                <div style={{...rowStyle, marginTop: 10}}>
                  <Button
                    label="Terapkan cadangan"
                    size="sm"
                    fill={C.berry}
                    color="#FFFFFF"
                    onPress={() => {
                      onRestore(pendingRestore);
                      setPendingRestore(null);
                      setBackupError('');
                      setBackupNotice('Data berhasil dipulihkan dari berkas.');
                    }}
                  />
                  <Button
                    label="Batal"
                    size="sm"
                    fill={C.card}
                    onPress={() => setPendingRestore(null)}
                  />
                </div>
              </div>
            )}
          </Sketch>
        </div>

        {/* Kolom Kanan: Pengingat & Kalender, Profil & Penyimpanan, Informasi & Legal */}
        <div className="flex flex-col gap-4 lg:gap-6">
          <Sketch>
            <Heading>Pengingat & Kalender</Heading>
            <BText size={13.5} weight={600} color={C.soft} style={{display: 'block', marginTop: 10}}>
              Pengingat jadwal haid
            </BText>
            <div style={{...rowStyle, marginTop: 6}}>
              {[0, 1, 3, 5].map((d) => (
                <Chip
                  key={d}
                  label={d ? `H-${d}` : 'Mati'}
                  on={s.remindDays === d}
                  onPress={() => onSettings({remindDays: d})}
                />
              ))}
            </div>
            <BText size={12.5} color={C.soft} style={{display: 'block', marginTop: 6}}>
              {s.remindDays > 0
                ? !cycleSummary.empty && cycleSummary.next
                  ? `Pengingat muncul H-${s.remindDays} sebelum perkiraan haid berikutnya (${fmt(cycleSummary.next)}).`
                  : `Pengingat lembut muncul H-${s.remindDays} sebelum perkiraan haid.`
                : 'Aktifkan agar muncul pengingat lembut sebelum perkiraan hari haid.'}
            </BText>

            <RoughLine color={C.line} style={{margin: '14px 0 12px'}} />
            <BText size={13.5} weight={600} color={C.soft} style={{display: 'block'}}>
              Pengingat air minum (sesuai fase siklus)
            </BText>
            <div style={{...rowStyle, marginTop: 6}}>
              <Chip
                label="Mati"
                on={!waterSettings.waterRemind}
                onPress={() => onSettings({waterRemind: false})}
              />
              {[1, 2, 3, 4].map((hrs) => (
                <Chip
                  key={hrs}
                  label={`${hrs} jam`}
                  on={waterSettings.waterRemind && waterSettings.waterIntervalHours === hrs}
                  onPress={() =>
                    onSettings({
                      waterRemind: true,
                      waterIntervalHours: hrs,
                      waterStartHour: waterSettings.waterStartHour,
                      waterEndHour: waterSettings.waterEndHour,
                    })
                  }
                />
              ))}
            </div>

            {waterSettings.waterRemind && (
              <div
                className="mt-3 rounded-xl p-3"
                style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
              >
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="flex flex-col gap-1">
                    <BText size={12} weight={600} color={C.soft}>
                      Jam mulai
                    </BText>
                    <select
                      aria-label="Jam mulai pengingat air"
                      value={waterSettings.waterStartHour}
                      onChange={(e) => onSettings({waterStartHour: Number(e.target.value)})}
                      className="min-h-[38px] rounded-lg px-2.5 text-[13px] font-semibold tabular-nums"
                      style={{backgroundColor: C.card, color: C.ink, border: `1px solid ${C.line}`}}
                    >
                      {[6, 7, 8, 9, 10].map((h) => (
                        <option key={h} value={h}>
                          {formatHourMinute(h)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1">
                    <BText size={12} weight={600} color={C.soft}>
                      Jam selesai
                    </BText>
                    <select
                      aria-label="Jam selesai pengingat air"
                      value={waterSettings.waterEndHour}
                      onChange={(e) => onSettings({waterEndHour: Number(e.target.value)})}
                      className="min-h-[38px] rounded-lg px-2.5 text-[13px] font-semibold tabular-nums"
                      style={{backgroundColor: C.card, color: C.ink, border: `1px solid ${C.line}`}}
                    >
                      {[18, 19, 20, 21, 22, 23].map((h) => (
                        <option key={h} value={h}>
                          {formatHourMinute(h)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <BText size={12} color={C.soft} tabular style={{display: 'block', marginTop: 6}}>
                  Aktif tiap {waterSettings.waterIntervalHours} jam ({formatHourMinute(waterSettings.waterStartHour)}–{formatHourMinute(waterSettings.waterEndHour)}).
                </BText>
              </div>
            )}

            <RoughLine color={C.line} style={{margin: '14px 0 12px'}} />
            <BText size={13.5} weight={600} color={C.soft} style={{display: 'block', marginBottom: 8}}>
              Notifikasi & sinkron kalender
            </BText>
            <div style={rowStyle}>
              {notifPerm !== 'unsupported' && (
                <button
                  type="button"
                  onClick={() => void requestNotifications()}
                  className="bk-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold"
                  style={{
                    backgroundColor: notifPerm === 'granted' ? C.muted : C.card,
                    color: C.ink,
                    border: `1px solid ${C.line}`,
                  }}
                >
                  <Bell size={14} />
                  <span>{notifPerm === 'granted' ? 'Uji notifikasi' : 'Aktifkan notifikasi'}</span>
                </button>
              )}
              {data.periods.length > 0 && (
                <button
                  type="button"
                  onClick={downloadIcs}
                  className="bk-press inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-semibold"
                  style={{
                    backgroundColor: C.card,
                    color: C.ink,
                    border: `1px solid ${C.line}`,
                  }}
                >
                  <Calendar size={14} />
                  <span>Unduh Kalender (.ics)</span>
                </button>
              )}
            </div>
            {upcomingEvents.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {upcomingEvents.map((ev) => (
                  <a
                    key={ev.id}
                    href={buildGoogleCalendarUrl(ev)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bk-press inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-semibold no-underline"
                    style={{
                      backgroundColor: C.muted,
                      color: C.ink,
                      border: `1px solid ${C.line}`,
                    }}
                  >
                    <Calendar size={12} />
                    <span>+ Google: {ev.title.replace(' (Tide)', '')} ({ev.startDate.slice(5)})</span>
                  </a>
                ))}
              </div>
            )}
            {!!notifFeedback && (
              <BText size={13} color={notifPerm === 'denied' ? C.berry : C.leaf} style={{display: 'block', marginTop: 8}}>
                {notifFeedback}
              </BText>
            )}
          </Sketch>

          <Sketch>
            <Heading>Profil & penyimpanan</Heading>
            <form onSubmit={submitNick} style={{display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10}}>
              <Box
                value={nick}
                onChangeText={(v) => {
                  setNick(v);
                  setSavedNick(false);
                }}
                maxLength={30}
                placeholder="Nama panggilan"
                ariaLabel="Nama panggilan"
                style={{flex: 1, minWidth: 160}}
              />
              <Button
                type="submit"
                label={savedNick ? 'Tersimpan' : 'Simpan'}
                fill={savedNick ? C.muted : C.card}
                color={savedNick ? C.leaf : C.ink}
              />
            </form>
            <BText size={13.5} color={C.soft} style={{display: 'block', marginTop: 8}}>
              Semua data tersimpan pribadi langsung di perangkat ini (atau tersinkron saat masuk akun).
            </BText>
            <RoughLine color={C.line} style={{margin: '12px 0 10px'}} />
            <div style={{display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center'}}>
              {onShareApp && (
                <Button
                  label="Bagikan Tide ke teman"
                  size="sm"
                  fill={C.muted}
                  color={C.ink}
                  onPress={onShareApp}
                />
              )}
              <ResetButton onReset={onReset} />
            </div>
          </Sketch>

          {onOpenInfo && (
            <Sketch>
              <Heading>Informasi & Legal</Heading>
              <div className="mt-2 divide-y" style={{borderColor: C.line}}>
                {(
                  [
                    {id: 'privacy', label: 'Kebijakan Privasi', desc: 'Cara data siklusmu disimpan & dilindungi', Icon: ShieldCheck},
                    {id: 'terms', label: 'Syarat & Ketentuan', desc: 'Ketentuan penggunaan pribadi & komunitas', Icon: FileText},
                    {id: 'medical', label: 'Disclaimer Medis', desc: 'Prediksi bukan alat kontrasepsi atau diagnosis', Icon: HeartPulse},
                    {id: 'help', label: 'Bantuan & FAQ', desc: 'Jawaban cepat & kontak halo@tideapp.id', Icon: HelpCircle},
                    {id: 'about', label: 'Tentang Tide', desc: 'Versi 1.0.0 & pemasangan aplikasi', Icon: Info},
                  ] as const
                ).map(({id, label, desc, Icon}) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onOpenInfo(id)}
                    className="bk-press flex w-full items-center justify-between gap-3 border-none bg-transparent py-2.5 text-left"
                    style={{borderTopColor: C.line}}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{backgroundColor: C.muted}}
                      >
                        <Icon size={17} color={C.ink} />
                      </span>
                      <div className="min-w-0">
                        <BText size={14} weight={700} color={C.ink} style={{display: 'block'}}>
                          {label}
                        </BText>
                        <BText size={12.5} color={C.soft} style={{display: 'block'}}>
                          {desc}
                        </BText>
                      </div>
                    </div>
                    <ChevronRight size={17} color={C.soft} className="shrink-0" />
                  </button>
                ))}
              </div>
            </Sketch>
          )}
        </div>

        {/* Konektor AI: Opsi lanjutan di bagian bawah */}
        <Sketch className="md:col-span-2">
          <button
            type="button"
            aria-expanded={connectorOpen}
            onClick={() => setConnectorOpen((v) => !v)}
            className="bk-press flex w-full items-center justify-between gap-3 border-none bg-transparent p-0 text-left"
          >
            <div>
              <Heading>Konektor AI</Heading>
              <BText size={13} color={C.soft} style={{display: 'block', marginTop: 2}}>
                Integrasi lanjutan · Claude · ChatGPT · Gemini
              </BText>
            </div>
            <ChevronDown
              size={18}
              color={C.soft}
              style={{
                flexShrink: 0,
                transform: connectorOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                transition: 'transform 180ms ease',
              }}
            />
          </button>
          {connectorOpen && (
            <div className="mt-3 border-t pt-3" style={{borderColor: C.line}}>
              <BText size={13.5} color={C.soft} style={{display: 'block'}}>
                Hubungkan Tide ke Claude, ChatGPT, atau Gemini lewat tautan di bawah.
              </BText>
              <ConnectorPanel data={data} onApplyChanges={onApplyConnectorChanges} />
            </div>
          )}
        </Sketch>
      </div>
    </FadeIn>
  );
}

export function Extras({data, today}: {data: any; today: string}) {
  return <DoctorReport data={data} today={today} />;
}

export function Lock({
  pin,
  onOpen,
  onForget,
}: {
  pin: string | null;
  onOpen: () => void;
  onForget: () => void;
}) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);

  return (
    <div
      className="bk-paper-dots"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Sketch pad={28} style={{width: '100%', maxWidth: 420}}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            textAlign: 'center',
          }}
        >
          <Mascot phase="kunci" size={116} />
          <BText title size={26} weight={700}>
            Tide terkunci
          </BText>
          <Box
            value={text}
            autoFocus
            inputMode="numeric"
            secureTextEntry
            placeholder="PIN 4 angka"
            ariaLabel="Masukkan PIN"
            style={{width: 190}}
            inputStyle={{textAlign: 'center', letterSpacing: '0.28em', minHeight: 46}}
            onChangeText={(t) => {
              const v = t.replace(/\D/g, '').slice(0, 4);
              setText(v);
              setBad(false);
              if (v.length === 4) {
                if (v === pin) onOpen();
                else {
                  setBad(true);
                  setText('');
                }
              }
            }}
          />
          {bad && (
            <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
              <Glyph name="alert" size={16} color={C.berry} />
              <BText size={14} weight={600} color={C.berry}>PIN salah.</BText>
            </div>
          )}
          <BText size={14} color={C.soft}>
            Lupa PIN? Satu-satunya jalan adalah menghapus semua data.
          </BText>
          <ResetButton onReset={onForget} />
        </div>
      </Sketch>
    </div>
  );
}

export function SignIn({
  onStart,
  onGoogleSignIn,
  onAppleSignIn,
  onReplayOnboarding,
  onOpenInfo,
}: {
  onStart: (name: string) => void;
  onGoogleSignIn?: () => Promise<void>;
  onAppleSignIn?: () => Promise<void>;
  onReplayOnboarding?: () => void;
  onOpenInfo?: (page: InfoPageId) => void;
}) {
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState<'google' | 'apple' | null>(null);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) {
      setMsg('Isi nama panggilanmu dulu.');
      return;
    }
    onStart(name.trim());
  };

  const handleProvider = async (provider: 'google' | 'apple') => {
    if (busy) return;
    setBusy(provider);
    setMsg('');
    try {
      if (provider === 'google' && onGoogleSignIn) await onGoogleSignIn();
      if (provider === 'apple' && onAppleSignIn) await onAppleSignIn();
    } catch (err) {
      setMsg(formatAuthError(err, provider));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden p-5 sm:p-6"
      style={{backgroundColor: C.paper}}
    >
      <AuroraBackdrop tintA={C.lilac} tintB={C.lilac} tintC="var(--c-surface-muted)" />
      <DotPattern opacity={0.48} />

      <BlurFade className="relative z-10 w-full max-w-[420px]">
        <div
          className="relative overflow-hidden rounded-[28px] p-7 sm:p-8"
          style={{
            backgroundColor: C.card,
            border: `1px solid ${C.line}`,
            boxShadow: '0 22px 48px -22px var(--c-drop-shadow)',
          }}
        >
          <BorderBeam colorFrom="#6247C9" colorTo="#A794FA" duration={12} />

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                marginBottom: 4,
                textAlign: 'center',
              }}
            >
              <span
                className="font-display text-[36px] font-extrabold leading-none tracking-[-0.03em]"
                style={{color: C.berry}}
              >
                tide
              </span>
              <BText title size={26} weight={800} className="bk-hand">
                Masuk ke Tide
              </BText>
              <BText size={14.5} color={C.soft}>
                Kenali siklusmu, satu bulan demi satu bulan.
              </BText>
            </div>

            {(onGoogleSignIn || onAppleSignIn) && (
              <>
                <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
                  {onGoogleSignIn && (
                    <ProviderButton
                      provider="google"
                      busy={busy !== null}
                      label={busy === 'google' ? 'Menghubungkan…' : 'Masuk dengan Google'}
                      onPress={() => void handleProvider('google')}
                    />
                  )}
                  {onAppleSignIn && (
                    <ProviderButton
                      provider="apple"
                      busy={busy !== null}
                      label={busy === 'apple' ? 'Menghubungkan…' : 'Masuk dengan Apple'}
                      onPress={() => void handleProvider('apple')}
                    />
                  )}
                </div>

                <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
                  <div style={{flex: 1, height: 1, backgroundColor: C.line}} />
                  <BText size={13} color={C.soft}>
                    atau lanjut dengan nama
                  </BText>
                  <div style={{flex: 1, height: 1, backgroundColor: C.line}} />
                </div>
              </>
            )}

            <form
              onSubmit={submit}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <Box
                value={name}
                onChangeText={(v) => {
                  setName(v);
                  if (msg) setMsg('');
                }}
                maxLength={30}
                placeholder="Nama panggilan"
                ariaLabel="Nama panggilan"
                inputStyle={{minHeight: 46}}
              />

              <ShimmerButton
                type="submit"
                disabled={busy !== null}
                minHeight={48}
                style={{width: '100%'}}
              >
                <span>Mulai</span>
              </ShimmerButton>
            </form>

            {!!msg && (
              <div style={{display: 'flex', alignItems: 'flex-start', justifyContent: 'center', gap: 6}}>
                <span style={{marginTop: 2, flexShrink: 0}}>
                  <Glyph name="alert" size={16} color={C.berry} />
                </span>
                <BText size={14} weight={600} color={C.berry}>
                  {msg}
                </BText>
              </div>
            )}

            {onReplayOnboarding && (
              <button
                type="button"
                onClick={onReplayOnboarding}
                className="bk-press mx-auto border-none bg-transparent px-2 py-1"
                style={{color: C.soft, fontSize: 13, fontWeight: 600}}
              >
                Lihat panduan lagi
              </button>
            )}

            {onOpenInfo && (
              <div
                className="flex items-center justify-center gap-2 pt-2 text-center"
                style={{borderTop: `1px solid ${C.line}`}}
              >
                {(
                  [
                    ['terms', 'Syarat'],
                    ['privacy', 'Privasi'],
                    ['help', 'Bantuan'],
                  ] as const
                ).map(([id, label], idx) => (
                  <React.Fragment key={id}>
                    {idx > 0 && (
                      <span aria-hidden="true" style={{color: C.line, fontSize: 12}}>
                        ·
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenInfo(id)}
                      className="bk-press border-none bg-transparent px-1 py-0.5"
                      style={{color: C.soft, fontSize: 12.5, fontWeight: 600}}
                    >
                      {label}
                    </button>
                  </React.Fragment>
                ))}
              </div>
            )}
          </div>
        </div>
      </BlurFade>
    </div>
  );
}

export function QuickSetup({
  name,
  today,
  initialCycle = 28,
  initialPeriod = 5,
  initialMode = 'light',
  showNameInput = false,
  onSwitchToSignIn,
  onThemeChange,
  onComplete,
  onSkip,
}: {
  name: string;
  today: string;
  initialCycle?: number;
  initialPeriod?: number;
  initialMode?: string;
  showNameInput?: boolean;
  onSwitchToSignIn?: () => void;
  onThemeChange: (patch: {colorMode?: 'light' | 'dark'}) => void;
  onComplete: (opts: {
    name?: string;
    lastStart?: string;
    cycle: number;
    period: number;
    colorMode: 'light' | 'dark';
  }) => void;
  onSkip: () => void;
}) {
  const [localName, setLocalName] = useState(name || '');
  const [lastStart, setLastStart] = useState('');
  const [cycle, setCycle] = useState(initialCycle);
  const [period, setPeriod] = useState(initialPeriod);
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(initialMode === 'dark' ? 'dark' : 'light');

  const pickMode = (mode: 'light' | 'dark') => {
    setColorMode(mode);
    onThemeChange({colorMode: mode});
  };

  const trimmedName = (showNameInput ? localName : name).trim();

  return (
    <div
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden p-5"
      style={{backgroundColor: C.paper}}
    >
      <AuroraBackdrop tintA={C.lilac} tintB={C.lilac} tintC="var(--c-surface-muted)" />
      <DotPattern opacity={0.45} />

      <BlurFade className="relative z-10 w-full max-w-[440px]">
        <div
          className="relative overflow-hidden rounded-[30px] p-6 sm:p-7"
          style={{
            backgroundColor: C.card,
            border: `1px solid ${C.line}`,
            boxShadow: '0 22px 48px -22px var(--c-drop-shadow)',
          }}
        >
          <BorderBeam colorFrom="#6247C9" colorTo="#A794FA" duration={12} />

          <div style={{display: 'flex', flexDirection: 'column', gap: 15}}>
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 6}}>
              <span
                aria-label="tide"
                className="font-display text-[32px] font-extrabold leading-none tracking-[-0.03em] select-none"
                style={{color: C.berry}}
              >
                tide
              </span>
              <BText title size={25} weight={800}>
                Atur cepat{trimmedName ? `, ${trimmedName}` : ''}
              </BText>
              <BText size={13.5} color={C.soft} style={{maxWidth: 300}}>
                Sesuaikan siklus dan suasanamu dalam sekejap.
              </BText>
            </div>

            <div
              className="rounded-2xl p-3.5"
              style={{backgroundColor: C.paper, border: `1px solid ${C.line}`, display: 'flex', flexDirection: 'column', gap: 10}}
            >
              {showNameInput && (
                <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                  <label htmlFor="qs-name">
                    <BText size={13} weight={700} color={C.ink}>
                      Nama panggilan (opsional)
                    </BText>
                  </label>
                  <input
                    id="qs-name"
                    type="text"
                    placeholder="Contoh: Binar"
                    value={localName}
                    onChange={(e) => setLocalName(e.target.value)}
                    style={{
                      width: '100%',
                      minHeight: 42,
                      padding: '8px 12px',
                      borderRadius: 12,
                      border: `1px solid ${C.line}`,
                      backgroundColor: C.card,
                      color: C.ink,
                      fontSize: 14.5,
                    }}
                  />
                </div>
              )}

              <div style={{display: 'flex', flexDirection: 'column', gap: 6}}>
                <label htmlFor="qs-last-start">
                  <BText size={13} weight={700} color={C.ink}>
                    Haid terakhir (opsional)
                  </BText>
                </label>
                <input
                  id="qs-last-start"
                  type="date"
                  max={today}
                  value={lastStart}
                  onChange={(e) => setLastStart(e.target.value)}
                  style={{
                    width: '100%',
                    minHeight: 42,
                    padding: '8px 12px',
                    borderRadius: 12,
                    border: `1px solid ${C.line}`,
                    backgroundColor: C.card,
                    color: C.ink,
                    fontSize: 14.5,
                  }}
                />
              </div>

              <div style={{borderTop: `1px solid ${C.line}`, paddingTop: 6}}>
                <Stepper label="Panjang siklus" value={cycle} min={21} max={45} onChange={setCycle} />
                <Stepper label="Lama haid" value={period} min={2} max={10} onChange={setPeriod} />
              </div>
            </div>

            <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8}}>
              <BText size={13.5} weight={700} color={C.ink}>
                Tampilan
              </BText>
              <div style={{display: 'flex', gap: 6}}>
                <Chip label="Terang" on={colorMode === 'light'} fill={C.lilac} onPress={() => pickMode('light')} />
                <Chip label="Gelap" on={colorMode === 'dark'} fill={C.lilac} onPress={() => pickMode('dark')} />
              </div>
            </div>

            <div style={{display: 'flex', flexDirection: 'column', gap: 8, marginTop: 2}}>
              <ShimmerButton
                minHeight={48}
                style={{width: '100%'}}
                onClick={() =>
                  onComplete({
                    ...(showNameInput && localName.trim() ? {name: localName.trim()} : {}),
                    lastStart: lastStart || undefined,
                    cycle,
                    period,
                    colorMode,
                  })
                }
              >
                <span>Simpan & mulai</span>
              </ShimmerButton>
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={onSkip}
                  className="bk-press cursor-pointer"
                  style={{background: 'transparent', border: 'none', padding: '6px 10px', color: C.soft, fontSize: 13.5, fontWeight: 600}}
                >
                  Lewati dulu
                </button>
                {onSwitchToSignIn && (
                  <button
                    type="button"
                    onClick={onSwitchToSignIn}
                    className="bk-press cursor-pointer"
                    style={{background: 'transparent', border: 'none', padding: '2px 10px', color: C.berry, fontSize: 13, fontWeight: 600}}
                  >
                    Sudah punya akun? Masuk
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </BlurFade>
    </div>
  );
}

