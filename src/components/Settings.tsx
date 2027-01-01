import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Bell, Calendar, Download, Droplets, FileText, HeartPulse, HelpCircle, Info, Lock, Moon, Plug, Repeat, Share2, ShieldCheck, Target, Trash2, Upload} from 'lucide-react';
import {makeBackup, readBackup} from '../lib/backup';
import {buildCycleCalendarEvents, buildCycleIcs, buildGoogleCalendarUrl} from '../lib/calendarSync';
import {fmt, stats, summary} from '../lib/cycle';
import {formatHourMinute, normalizeWaterSettings} from '../lib/hydration';
import {CYCLE_GOAL_CHOICES, normalizeCycleGoal} from '../lib/wellness';
import {ConnectorPanel} from './ConnectorPanel';
import {type InfoPageId} from './InfoPages';
import {FadeIn} from './motion';
import {inputStyle, NumberRow, PrimaryButton, Row, RowGroup, Segmented, Sheet} from './Sheet';
import {C, Chip} from './theme';

type SheetId = 'cycle' | 'goal' | 'period' | 'water' | 'calendar' | 'mode' | 'pin' | 'backup' | 'reset' | 'connector';

const hint: React.CSSProperties = {color: C.soft, fontSize: 13, lineHeight: 1.55, margin: '10px 0 0'};
const secondary: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 46,
  width: '100%',
  borderRadius: 16,
  border: `1px solid ${C.line}`,
  backgroundColor: C.card,
  color: C.ink,
  fontSize: 14,
  fontWeight: 700,
};
const chips = 'flex flex-wrap gap-2';

export function Settings({
  data,
  hasPin,
  onSettings,
  onPin,
  onRestore,
  onReset,
  onShareApp,
  onOpenInfo,
  uid,
}: {
  data: any;
  hasPin: boolean;
  onSettings: (patch: any) => void;
  onPin: (pin: string | null) => void;
  onRestore: (d: any) => void;
  onReset: () => void;
  onShareApp?: () => void;
  onOpenInfo?: (page: InfoPageId) => void;
  uid?: string;
}) {
  const s = data.settings;
  const auto = stats(data.periods, {...s, manual: false});
  const [pin, setPinText] = useState('');
  const [msg, setMsg] = useState('');
  const [open, setOpen] = useState<SheetId | null>(null);
  const [backupNotice, setBackupNotice] = useState('');
  const [backupError, setBackupError] = useState('');
  const [pendingRestore, setPendingRestore] = useState<any>(null);
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? window.Notification.permission : 'unsupported',
  );
  const [notifFeedback, setNotifFeedback] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const cycleSummary: any = useMemo(() => summary(data.periods, todayIso, s), [data.periods, todayIso, s]);
  const waterSettings = useMemo(() => normalizeWaterSettings(s), [s]);
  const upcomingEvents = useMemo(
    () => buildCycleCalendarEvents(data.periods, s, todayIso, 2).slice(0, 3),
    [data.periods, s, todayIso],
  );
  const activeGoal = normalizeCycleGoal(s.cycleGoal);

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

  const close = () => setOpen(null);
  const dark = s.colorMode === 'dark';
  const goalLabel = CYCLE_GOAL_CHOICES.find((c) => c.id === activeGoal)?.label;

  const downloadBackup = () => {
    const url = URL.createObjectURL(new Blob([makeBackup(data)], {type: 'application/json'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = `tide-backup-${todayIso}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupError('');
    setBackupNotice('Berkas cadangan berhasil diunduh.');
  };

  return (
    <FadeIn className="mx-auto w-full max-w-[860px]">
      <h1 className="font-display mt-0 mb-5 hidden text-[28px] font-bold tracking-[-0.025em] md:block" style={{color: C.ink}}>
        Pengaturan
      </h1>

      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <RowGroup title="Siklus">
            <Row Icon={Repeat} label="Panjang siklus dan haid" value={s.manual ? `${s.cycle} hari · haid ${s.period} hari` : `Otomatis · ${auto.cycle} hari`} onPress={() => setOpen('cycle')} />
            <Row Icon={Target} label="Tujuan siklus" value={goalLabel} onPress={() => setOpen('goal')} />
          </RowGroup>

          <RowGroup title="Pengingat">
            <Row Icon={Bell} label="Pengingat haid" value={s.remindDays > 0 ? `H-${s.remindDays}` : 'Mati'} onPress={() => setOpen('period')} />
            <Row Icon={Droplets} label="Pengingat minum" value={waterSettings.waterRemind ? `Tiap ${waterSettings.waterIntervalHours} jam` : 'Mati'} onPress={() => setOpen('water')} />
            <Row Icon={Calendar} label="Notifikasi dan kalender" value={notifPerm === 'granted' ? 'Notifikasi aktif' : 'Atur notifikasi dan ekspor'} onPress={() => setOpen('calendar')} />
          </RowGroup>

          <RowGroup title="Tampilan">
            <Row Icon={Moon} label="Mode warna" value={dark ? 'Gelap' : 'Terang'} onPress={() => setOpen('mode')} />
          </RowGroup>
        </div>

        <div className="flex flex-col gap-5">
          <RowGroup title="Keamanan dan data">
            <Row Icon={Lock} label="Kunci PIN" value={hasPin ? 'Aktif' : 'Mati'} onPress={() => setOpen('pin')} />
            <Row Icon={Download} label="Cadangkan dan pulihkan" value="Berkas JSON" onPress={() => setOpen('backup')} />
            <Row Icon={Trash2} label="Hapus semua data" danger onPress={() => setOpen('reset')} />
          </RowGroup>

          <RowGroup title="Integrasi">
            <Row Icon={Plug} label="Konektor AI" value="Claude, ChatGPT, Gemini" onPress={() => setOpen('connector')} />
          </RowGroup>

          {onOpenInfo && (
            <RowGroup title="Bantuan dan legal">
              <Row Icon={HelpCircle} label="Bantuan dan FAQ" onPress={() => onOpenInfo('help')} />
              <Row Icon={ShieldCheck} label="Kebijakan privasi" onPress={() => onOpenInfo('privacy')} />
              <Row Icon={FileText} label="Syarat dan ketentuan" onPress={() => onOpenInfo('terms')} />
              <Row Icon={HeartPulse} label="Disclaimer medis" onPress={() => onOpenInfo('medical')} />
              <Row Icon={Info} label="Tentang Tide" value="Versi 1.0.0" onPress={() => onOpenInfo('about')} />
              {onShareApp && <Row Icon={Share2} label="Bagikan Tide" onPress={onShareApp} />}
            </RowGroup>
          )}
        </div>
      </div>

      <Sheet open={open === 'cycle'} onClose={close} title="Panjang siklus dan haid">
        <Segmented
          label="Cara menghitung"
          value={s.manual ? 'manual' : 'auto'}
          onChange={(v) => onSettings({manual: v === 'manual'})}
          options={[
            {id: 'auto', label: 'Otomatis'},
            {id: 'manual', label: 'Atur sendiri'},
          ]}
        />
        <p style={hint}>
          {s.manual
            ? 'Perkiraan memakai angkamu sendiri.'
            : `Otomatis: ${auto.cycle} hari siklus, ${auto.period} hari haid. Angka di bawah dipakai bila catatan belum cukup.`}
        </p>
        <div className="mt-3">
          <NumberRow label="Panjang siklus" value={s.cycle} min={21} max={45} onChange={(cycle) => onSettings({cycle})} />
          <NumberRow label="Lama haid" value={s.period} min={2} max={10} onChange={(period) => onSettings({period})} />
        </div>
      </Sheet>

      <Sheet open={open === 'goal'} onClose={close} title="Tujuan siklus">
        <div className={chips}>
          {CYCLE_GOAL_CHOICES.map((choice) => (
            <Chip key={choice.id} label={choice.label} on={activeGoal === choice.id} onPress={() => onSettings({cycleGoal: choice.id})} />
          ))}
        </div>
        <p style={hint}>{CYCLE_GOAL_CHOICES.find((c) => c.id === activeGoal)?.desc}</p>
      </Sheet>

      <Sheet open={open === 'period'} onClose={close} title="Pengingat haid">
        <Segmented
          label="Waktu pengingat"
          value={s.remindDays}
          onChange={(remindDays) => onSettings({remindDays})}
          options={[0, 1, 3, 5].map((d) => ({id: d, label: d ? `H-${d}` : 'Mati'}))}
        />
        <p style={hint}>
          {s.remindDays > 0
            ? !cycleSummary.empty && cycleSummary.next
              ? `Muncul ${s.remindDays} hari sebelum perkiraan haid (${fmt(cycleSummary.next)}).`
              : `Muncul ${s.remindDays} hari sebelum perkiraan haid.`
            : 'Aktifkan agar muncul pengingat sebelum perkiraan hari haid.'}
        </p>
      </Sheet>

      <Sheet open={open === 'water'} onClose={close} title="Pengingat minum" description="Disesuaikan dengan fase siklus">
        <Segmented
          label="Jarak pengingat"
          value={waterSettings.waterRemind ? waterSettings.waterIntervalHours : 0}
          onChange={(hrs) =>
            onSettings(
              hrs
                ? {waterRemind: true, waterIntervalHours: hrs, waterStartHour: waterSettings.waterStartHour, waterEndHour: waterSettings.waterEndHour}
                : {waterRemind: false},
            )
          }
          options={[0, 1, 2, 3, 4].map((h) => ({id: h, label: h ? `${h} jam` : 'Mati'}))}
        />
        {waterSettings.waterRemind && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {(
              [
                ['Jam mulai', 'waterStartHour', [6, 7, 8, 9, 10]],
                ['Jam selesai', 'waterEndHour', [18, 19, 20, 21, 22, 23]],
              ] as const
            ).map(([label, key, hours]) => (
              <label key={key} className="flex flex-col gap-1.5 text-[13px] font-semibold" style={{color: C.soft}}>
                {label}
                <select value={waterSettings[key]} onChange={(e) => onSettings({[key]: Number(e.target.value)})} style={inputStyle}>
                  {hours.map((h) => (
                    <option key={h} value={h}>
                      {formatHourMinute(h)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
      </Sheet>

      <Sheet open={open === 'calendar'} onClose={close} title="Notifikasi dan kalender">
        <div className="flex flex-col gap-2.5">
          {notifPerm !== 'unsupported' && (
            <button type="button" style={secondary} onClick={() => void requestNotifications()}>
              <Bell size={15} /> {notifPerm === 'granted' ? 'Uji notifikasi' : 'Aktifkan notifikasi'}
            </button>
          )}
          {data.periods.length > 0 ? (
            <button type="button" style={secondary} onClick={downloadIcs}>
              <Calendar size={15} /> Unduh kalender (.ics)
            </button>
          ) : (
            <p style={{...hint, margin: 0}}>Catat haid dulu untuk mengekspor perkiraan ke kalender.</p>
          )}
          {upcomingEvents.map((ev) => (
            <a key={ev.id} href={buildGoogleCalendarUrl(ev)} target="_blank" rel="noopener noreferrer" style={{...secondary, textDecoration: 'none', fontWeight: 600, fontSize: 13}}>
              Google Calendar: {ev.title.replace(' (Tide)', '')} ({ev.startDate.slice(5)})
            </a>
          ))}
        </div>
        {!!notifFeedback && <p role="status" style={hint}>{notifFeedback}</p>}
      </Sheet>

      <Sheet open={open === 'mode'} onClose={close} title="Mode warna">
        <Segmented
          label="Mode warna"
          value={dark ? 'dark' : 'light'}
          onChange={(colorMode) => onSettings({colorMode})}
          options={[
            {id: 'light', label: 'Terang'},
            {id: 'dark', label: 'Gelap'},
          ]}
        />
      </Sheet>

      <Sheet open={open === 'pin'} onClose={close} title="Kunci PIN" description="Menjaga privasi layar di perangkat ini">
        {hasPin ? (
          <button
            type="button"
            style={secondary}
            onClick={() => {
              onPin(null);
              setMsg('');
            }}
          >
            Matikan kunci
          </button>
        ) : (
          <form onSubmit={submitPin} className="flex flex-col gap-2.5">
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              placeholder="PIN 4 angka"
              aria-label="PIN baru"
              style={inputStyle}
              onChange={(e) => {
                setPinText(e.target.value.replace(/\D/g, '').slice(0, 4));
                setMsg('');
              }}
            />
            <PrimaryButton type="submit">Aktifkan</PrimaryButton>
          </form>
        )}
        {!!msg && <p role="alert" style={{...hint, color: C.danger}}>{msg}</p>}
      </Sheet>

      <Sheet open={open === 'backup'} onClose={close} title="Cadangkan dan pulihkan" description="Data kesehatan di Profil tidak ikut dalam berkas ini">
        <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={(e) => void handleBackupFile(e)} style={{display: 'none'}} aria-label="Pilih berkas cadangan" />
        <div className="flex flex-col gap-2.5">
          <button type="button" style={secondary} onClick={downloadBackup}>
            <Download size={15} /> Unduh cadangan
          </button>
          <button type="button" style={secondary} onClick={() => fileInputRef.current?.click()}>
            <Upload size={15} /> Pulihkan dari berkas
          </button>
        </div>
        {!!backupNotice && <p role="status" style={{...hint, color: C.leaf}}>{backupNotice}</p>}
        {!!backupError && <p role="alert" style={{...hint, color: C.danger}}>{backupError}</p>}
        {pendingRestore && (
          <div className="mt-4 rounded-2xl p-4" style={{border: `1px solid ${C.line}`}}>
            <p style={{...hint, margin: '0 0 12px', color: C.ink}}>
              {pendingRestore.periods?.length || 0} catatan haid dan {Object.keys(pendingRestore.logs || {}).length} hari jurnal. Data saat ini akan diganti.
            </p>
            <PrimaryButton
              onClick={() => {
                onRestore(pendingRestore);
                setPendingRestore(null);
                setBackupNotice('Data berhasil dipulihkan.');
              }}
            >
              Ganti dengan cadangan
            </PrimaryButton>
          </div>
        )}
      </Sheet>

      <Sheet open={open === 'reset'} onClose={close} title="Hapus semua data?" description="Tindakan ini tidak bisa dibatalkan">
        <p style={{...hint, margin: '0 0 16px'}}>Catatan haid, jurnal, PIN, dan data kesehatan di perangkat ini akan dihapus.</p>
        <div className="flex flex-col gap-2.5">
          <PrimaryButton
            style={{backgroundColor: C.danger}}
            onClick={() => {
              onReset();
              close();
            }}
          >
            Hapus semua data
          </PrimaryButton>
          <button type="button" style={secondary} onClick={close}>
            Batal
          </button>
        </div>
      </Sheet>

      <Sheet open={open === 'connector'} onClose={close} title="Konektor AI" description="Salin tautan ke aplikasi AI, lalu setujui di halaman Tide">
        <ConnectorPanel uid={uid || ''} />
      </Sheet>
    </FadeIn>
  );
}
