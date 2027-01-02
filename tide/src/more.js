import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { fetchConnectorInfo } from './ai';
import { revokeConnector } from './firebase';
import { API_URL } from './config';
import { makeBackup, readBackup } from './backup';
import { buildCycleCalendarEvents, buildCycleIcs, buildGoogleCalendarUrl } from './calendarSync';
import { fmt, fromDay, stats, summary, todayStr, toDay } from './cycle';
import { Mascot, TideLogo } from './doodles';
import { CYCLE_GOAL_CHOICES, formatHourMinute, normalizeCycleGoal, normalizeWaterSettings } from './hydration';
import { AppIcon } from './icons';
import { report, structuredDoctorSummary, warnings } from './insights';
import { FadeIn } from './motion';
import { canNotify } from './notify';
import { askBiometric, hasBiometric } from './secure';
import { canPdf, shareHtmlPdf, shareText } from './share';
import { BText, Box, Button, C, Chip, Glyph, Heading, RoughLine, Sketch } from './theme';

function Stepper({ label, value, min, max, onChange }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6 }}>
      <BText>{label}</BText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Button label="−" size="sm" disabled={value <= min} onPress={() => onChange(Math.max(min, value - 1))} />
        <BText variant="body" tabular style={{ minWidth: 68, textAlign: 'center' }}>{value} hari</BText>
        <Button label="+" size="sm" disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} />
      </View>
    </View>
  );
}

export function ResetButton({ onReset, label = 'Hapus semua data' }) {
  const [sure, setSure] = useState(false);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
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
      {sure && <Button label="Batal" size="sm" onPress={() => setSure(false)} />}
    </View>
  );
}

export function Settings({ data, hasPin, onSettings, onPin, onRestore, onReset, onName, onShareApp, onOpenInfo, uid }) {
  const s = data.settings;
  const auto = stats(data.periods, { ...s, manual: false });
  const [pin, setPinText] = useState('');
  const [msg, setMsg] = useState('');
  const [connectorOpen, setConnectorOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const [backupError, setBackupError] = useState('');
  const [pendingRestore, setPendingRestore] = useState(null);
  const fileRef = useRef(null);
  const [nick, setNick] = useState(s.name || '');
  const [savedNick, setSavedNick] = useState(false);
  const [connectorPlatforms, setConnectorPlatforms] = useState([]);
  const [openGuide, setOpenGuide] = useState(null);
  const [copiedId, setCopiedId] = useState('');
  const [revokeMsg, setRevokeMsg] = useState('');
  const todayIso = useMemo(() => todayStr(), []);
  const cycleSummary = useMemo(() => summary(data.periods, todayIso, s), [data.periods, todayIso, s]);
  const waterSettings = useMemo(() => normalizeWaterSettings(s), [s]);
  const upcomingEvents = useMemo(
    () => buildCycleCalendarEvents(data.periods, s, todayIso, 2).slice(0, 3),
    [data.periods, s, todayIso],
  );
  const activeGoal = normalizeCycleGoal(s.cycleGoal);

  useEffect(() => {
    setNick(s.name || '');
  }, [s.name]);

  const submitPin = () => {
    if (pin.length !== 4) {
      setMsg('PIN harus 4 angka.');
      return;
    }
    onPin(pin);
    setPinText('');
    setMsg('');
  };

  const submitNick = () => {
    if (nick.trim()) {
      onName(nick.trim());
      setSavedNick(true);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetchConnectorInfo()
      .then((json) => {
        if (!mounted || !Array.isArray(json?.platforms)) return;
        setConnectorPlatforms(json.platforms);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const mobileConnectors =
    connectorPlatforms.length > 0
      ? connectorPlatforms
      : ['Claude', 'ChatGPT', 'Gemini'].map((name) => ({
          id: name.toLowerCase(),
          name,
          protocol: 'Server MCP',
          url: `${API_URL}/api/mcp`,
        }));

  const guideByPlatform = {
    claude: 'Di Claude, tambah konektor kustom di pengaturan Konektor, tempel tautan, lalu masuk dan tekan Izinkan.',
    chatgpt: 'Di ChatGPT web, buka Plugins, tambah server MCP kustom, tempel tautan, pilih OAuth, lalu tekan Izinkan.',
    gemini: 'Konektor kustom Gemini belum tersedia merata dan belum kami uji.',
  };

  const disconnectAi = async () => {
    try {
      await revokeConnector(uid);
      setRevokeMsg('Semua akses AI sudah diputus.');
    } catch {
      setRevokeMsg('Gagal memutus akses. Coba lagi.');
    }
  };

  return (
    <FadeIn style={{ gap: 12 }}>
      <Sketch>
        <Heading>Siklusku</Heading>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Chip label="Otomatis" on={!s.manual} fill={C.lilac} onPress={() => onSettings({ manual: false })} />
          <Chip label="Atur sendiri" on={s.manual} fill={C.lilac} onPress={() => onSettings({ manual: true })} />
        </View>
        <BText variant="footnote" color={C.soft} style={{ marginTop: 8 }}>
          {s.manual
            ? 'Prediksi memakai angkamu sendiri.'
            : `Otomatis: ${auto.cycle} hari siklus, ${auto.period} hari haid. Angka di bawah dipakai jika catatan belum cukup.`}
        </BText>
        <RoughLine style={{ marginVertical: 12 }} />
        <Stepper label="Panjang siklus" value={s.cycle} min={21} max={45} onChange={(cycle) => onSettings({ cycle })} />
        <Stepper label="Lama haid" value={s.period} min={2} max={10} onChange={(period) => onSettings({ period })} />
        <RoughLine style={{ marginVertical: 12 }} />
        <BText variant="footnote" weight={600} color={C.soft} style={{ marginBottom: 6 }}>Tujuan siklus</BText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CYCLE_GOAL_CHOICES.map((choice) => (
            <Chip
              key={choice.id}
              label={choice.label}
              on={activeGoal === choice.id}
              fill={C.lilac}
              onPress={() => onSettings({ cycleGoal: choice.id })}
            />
          ))}
        </View>
        <BText variant="caption1" color={C.soft} style={{ marginTop: 6 }}>
          {CYCLE_GOAL_CHOICES.find((c) => c.id === activeGoal)?.desc}
        </BText>
      </Sketch>

      <Sketch>
        <Heading>Pengingat & Kalender</Heading>
        <BText variant="footnote" weight={600} color={C.soft} style={{ marginTop: 12 }}>Pengingat jadwal haid</BText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
          {[0, 1, 3, 5].map((d) => (
            <Chip
              key={d}
              label={d ? `H-${d}` : 'Mati'}
              on={s.remindDays === d}
              fill={C.lilac}
              onPress={() => onSettings({ remindDays: d })}
            />
          ))}
        </View>
        <BText variant="caption1" color={C.soft} style={{ marginTop: 6 }}>
          {s.remindDays > 0
            ? !cycleSummary.empty && cycleSummary.next
              ? `Pengingat H-${s.remindDays} sebelum perkiraan haid (${fmt(cycleSummary.next)}).`
              : canNotify
                ? 'Notifikasi dijadwalkan pukul 08.00 sebelum perkiraan haid.'
                : 'Pengingat muncul di Beranda saat aplikasi dibuka.'
            : 'Aktifkan agar muncul pengingat lembut sebelum perkiraan hari haid.'}
        </BText>

        <RoughLine style={{ marginVertical: 12 }} />
        <BText variant="footnote" weight={600} color={C.soft}>Pengingat air minum (sesuai fase siklus)</BText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
          <Chip label="Mati" on={!waterSettings.waterRemind} fill={C.lilac} onPress={() => onSettings({ waterRemind: false })} />
          {[1, 2, 3, 4].map((hrs) => (
            <Chip
              key={hrs}
              label={`${hrs} jam`}
              on={waterSettings.waterRemind && waterSettings.waterIntervalHours === hrs}
              fill={C.lilac}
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
        </View>

        {waterSettings.waterRemind && (
          <View style={{ marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 8 }}>
            <View style={{ gap: 6 }}>
              <BText variant="caption1" weight={600} color={C.soft}>
                Jam mulai: {formatHourMinute(waterSettings.waterStartHour)}
              </BText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {[6, 7, 8, 9, 10].map((h) => {
                  const active = waterSettings.waterStartHour === h;
                  return (
                    <Pressable
                      key={h}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => onSettings({ waterStartHour: h })}
                      style={{
                        minHeight: 30,
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: active ? C.berry : C.line,
                        backgroundColor: active ? C.lilac : C.card,
                        justifyContent: 'center',
                      }}
                    >
                      <BText variant="caption1" weight={600} color={active ? C.berry : C.soft} tabular>
                        {formatHourMinute(h)}
                      </BText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <BText variant="caption1" weight={600} color={C.soft}>
                Jam selesai: {formatHourMinute(waterSettings.waterEndHour)}
              </BText>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {[18, 19, 20, 21, 22, 23].map((h) => {
                  const active = waterSettings.waterEndHour === h;
                  return (
                    <Pressable
                      key={h}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => onSettings({ waterEndHour: h })}
                      style={{
                        minHeight: 30,
                        paddingHorizontal: 12,
                        paddingVertical: 4,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: active ? C.berry : C.line,
                        backgroundColor: active ? C.lilac : C.card,
                        justifyContent: 'center',
                      }}
                    >
                      <BText variant="caption1" weight={600} color={active ? C.berry : C.soft} tabular>
                        {formatHourMinute(h)}
                      </BText>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            <BText variant="caption1" color={C.soft} tabular>
              Aktif tiap {waterSettings.waterIntervalHours} jam ({formatHourMinute(waterSettings.waterStartHour)}–{formatHourMinute(waterSettings.waterEndHour)}).
            </BText>
          </View>
        )}

        {upcomingEvents.length > 0 && (
          <>
            <RoughLine style={{ marginVertical: 12 }} />
            <BText variant="footnote" weight={600} color={C.soft} style={{ marginBottom: 8 }}>Sinkron kalender</BText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button
                label="Ekspor jadwal (.ics)"
                size="sm"
                fill={C.card}
                onPress={async () => {
                  const ics = buildCycleIcs(data.periods, s, todayIso, 3);
                  if (Platform.OS === 'web' && typeof document !== 'undefined') {
                    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `tide-jadwal-siklus-${todayIso}.ics`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } else {
                    await shareText(ics);
                  }
                }}
              />
              {upcomingEvents.map((ev) => (
                <Button
                  key={ev.id}
                  label={`+ Google: ${ev.title.replace(' (Tide)', '')}`}
                  size="sm"
                  fill={C.muted}
                  color={C.ink}
                  onPress={() => void Linking.openURL(buildGoogleCalendarUrl(ev))}
                />
              ))}
            </View>
          </>
        )}
      </Sketch>

      <Sketch>
        <Heading>Tampilan & Kunci PIN</Heading>
        <BText variant="footnote" weight={600} color={C.soft} style={{ marginTop: 12 }}>Mode warna</BText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
          <Chip label="Terang" on={(s.colorMode || 'light') !== 'dark'} fill={C.lilac} onPress={() => onSettings({ colorMode: 'light' })} />
          <Chip label="Gelap" on={s.colorMode === 'dark'} fill={C.lilac} onPress={() => onSettings({ colorMode: 'dark' })} />
        </View>

        <RoughLine style={{ marginVertical: 12 }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <BText variant="footnote" weight={700}>Kunci PIN layar</BText>
          {hasPin && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Glyph name="lock" size={15} color={C.leaf} />
              <BText variant="footnote" weight={700} color={C.leaf}>Aktif</BText>
            </View>
          )}
        </View>
        {hasPin ? (
          <View style={{ marginTop: 12, alignItems: 'flex-start' }}>
            <Button label="Matikan kunci" size="sm" onPress={() => { onPin(null); setMsg(''); }} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' }}>
            <Box
              value={pin}
              keyboardType="number-pad"
              secureTextEntry
              placeholder="PIN 4 angka"
              style={{ flex: 1 }}
              onSubmitEditing={submitPin}
              onChangeText={(t) => {
                setPinText(t.replace(/\D/g, '').slice(0, 4));
                if (msg) setMsg('');
              }}
            />
            <Button
              label="Aktifkan"
              fill={C.muted}
              color={C.ink}
              onPress={submitPin}
            />
          </View>
        )}
        {!!msg && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
            <Glyph name="alert" size={15} color={C.berry} />
            <BText variant="footnote" weight={600} color={C.berry}>{msg}</BText>
          </View>
        )}
        <BText variant="caption1" color={C.soft} style={{ marginTop: 8 }}>
          PIN ini menjaga privasi layar aplikasi di perangkatmu.
        </BText>
      </Sketch>

      <Sketch>
        <Heading>Profil & penyimpanan</Heading>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' }}>
          <Box
            value={nick}
            onChangeText={(v) => {
              setNick(v);
              setSavedNick(false);
            }}
            maxLength={30}
            placeholder="Nama panggilan"
            style={{ flex: 1 }}
            onSubmitEditing={submitNick}
          />
          <Button
            label={savedNick ? 'Tersimpan' : 'Simpan'}
            fill={savedNick ? C.muted : C.card}
            color={savedNick ? C.leaf : C.ink}
            onPress={submitNick}
          />
        </View>
        <BText variant="footnote" color={C.soft} style={{ marginTop: 8 }}>
          Semua data tersimpan pribadi langsung di perangkat ini (atau tersinkron saat masuk akun).
        </BText>
        <RoughLine style={{ marginVertical: 12 }} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          {onShareApp && <Button label="Bagikan Tide ke teman" size="sm" fill={C.muted} color={C.ink} onPress={onShareApp} />}
          <ResetButton onReset={onReset} />
        </View>
      </Sketch>

      <Sketch>
        <Heading>Cadangan berkas</Heading>
        <BText variant="footnote" color={C.soft} style={{ marginTop: 6 }}>
          Unduh cadangan data pribadi atau andalkan sinkronisasi akun otomatis saat masuk di Profilku.
        </BText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          <Button
            label="Ekspor cadangan (.json)"
            fill={C.muted}
            color={C.ink}
            size="sm"
            onPress={async () => {
              const text = makeBackup(data);
              if (Platform.OS === 'web' && typeof document !== 'undefined') {
                const blob = new Blob([text], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `tide-backup-${todayIso}.json`;
                a.click();
                URL.revokeObjectURL(url);
                setBackupError('');
                setBackupNotice('Berkas cadangan (.json) berhasil diunduh.');
              } else {
                setBackupError('');
                setBackupNotice(await shareText(text));
              }
            }}
          />
          {Platform.OS === 'web' && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setBackupError('');
                  setBackupNotice('');
                  try {
                    const parsed = readBackup(await file.text());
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
                }}
              />
              <Button
                label="Unggah berkas (.json)"
                size="sm"
                fill={C.card}
                onPress={() => fileRef.current?.click()}
              />
            </>
          )}
        </View>
        {!!backupNotice && <BText variant="footnote" weight={600} color={C.leaf} style={{ marginTop: 8 }}>{backupNotice}</BText>}
        {!!backupError && <BText variant="footnote" weight={600} color={C.berry} style={{ marginTop: 8 }}>{backupError}</BText>}
        {pendingRestore && (
          <View style={{ marginTop: 12, padding: 12, borderRadius: 12, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 8 }}>
            <BText variant="footnote" weight={700}>
              Berkas valid ({pendingRestore.periods?.length || 0} haid · {Object.keys(pendingRestore.logs || {}).length} hari jurnal)
            </BText>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                label="Terapkan cadangan"
                size="sm"
                fill={C.berry}
                color="#FFFFFF"
                onPress={() => {
                  onRestore(pendingRestore);
                  setPendingRestore(null);
                  setBackupNotice('Data berhasil dipulihkan dari berkas.');
                }}
              />
              <Button label="Batal" size="sm" fill={C.card} onPress={() => setPendingRestore(null)} />
            </View>
          </View>
        )}
      </Sketch>

      {onOpenInfo && (
        <Sketch>
          <Heading>Informasi & Legal</Heading>
          <View style={{ marginTop: 8 }}>
            {[
              { id: 'privacy', label: 'Kebijakan Privasi', desc: 'Cara data siklusmu disimpan & dilindungi', icon: 'shield' },
              { id: 'terms', label: 'Syarat & Ketentuan', desc: 'Ketentuan penggunaan pribadi & komunitas', icon: 'file-text' },
              { id: 'medical', label: 'Disclaimer Medis', desc: 'Prediksi bukan alat kontrasepsi atau diagnosis', icon: 'heart' },
              { id: 'help', label: 'Bantuan & FAQ', desc: 'Jawaban cepat & kontak halo@tideapp.id', icon: 'help-circle' },
              { id: 'about', label: 'Tentang Tide', desc: 'Versi 1.0.0 & info aplikasi', icon: 'info' },
            ].map((item, idx) => (
              <Pressable
                key={item.id}
                onPress={() => onOpenInfo(item.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                  borderTopWidth: idx > 0 ? 1 : 0,
                  borderTopColor: C.line,
                  gap: 12,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: C.muted, alignItems: 'center', justifyContent: 'center' }}>
                    <AppIcon name={item.icon} size={16} color={C.ink} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <BText variant="footnote" weight={700} color={C.ink}>{item.label}</BText>
                    <BText variant="caption1" color={C.soft}>{item.desc}</BText>
                  </View>
                </View>
                <AppIcon name="chevron-right" size={16} color={C.soft} />
              </Pressable>
            ))}
          </View>
        </Sketch>
      )}

      <Sketch>
        <Pressable
          onPress={() => setConnectorOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: connectorOpen }}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}
        >
          <View>
            <Heading>Konektor AI</Heading>
            <BText variant="caption1" color={C.soft} style={{ marginTop: 2 }}>
              Integrasi lanjutan · Claude · ChatGPT · Gemini
            </BText>
          </View>
          <AppIcon name={connectorOpen ? 'chevron-up' : 'chevron-down'} size={18} color={C.soft} />
        </Pressable>
        {connectorOpen && (
          <View style={{ gap: 8, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
            <BText variant="footnote" color={C.soft}>
              Salin tautan di bawah ke aplikasi AI, lalu masuk dan setujui di halaman Tide.
            </BText>
            {mobileConnectors.map((item) => {
              const expanded = openGuide === item.id;
              return (
                <View
                  key={item.id}
                  style={{
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: C.line,
                    backgroundColor: C.paper,
                    padding: 12,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <BText variant="footnote" weight={700} color={C.ink}>{item.name}</BText>
                      <BText variant="caption2" color={C.soft}>{item.protocol}</BText>
                    </View>
                  </View>
                  <BText variant="caption2" color={C.soft} numberOfLines={1}>{item.url}</BText>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Button
                      label={copiedId === item.id ? 'Tersalin!' : 'Salin URL'}
                      size="sm"
                      fill={copiedId === item.id ? C.muted : C.card}
                      color={copiedId === item.id ? C.leaf : C.ink}
                      onPress={async () => {
                        await shareText(item.url);
                        setCopiedId(item.id);
                        setTimeout(() => setCopiedId((prev) => (prev === item.id ? '' : prev)), 1800);
                      }}
                    />
                    <Pressable onPress={() => setOpenGuide(expanded ? null : item.id)} style={{ paddingVertical: 6, paddingHorizontal: 4 }}>
                      <BText variant="caption1" weight={600} color={C.soft}>{expanded ? 'Tutup' : 'Panduan'}</BText>
                    </Pressable>
                  </View>
                  {expanded && (
                    <View style={{ borderRadius: 12, backgroundColor: C.muted, padding: 8 }}>
                      <BText variant="caption1" color={C.ink}>{guideByPlatform[item.id]}</BText>
                    </View>
                  )}
                </View>
              );
            })}
            {!!uid && <Button label="Putuskan semua akses AI" size="sm" onPress={disconnectAi} />}
            {!!revokeMsg && <BText variant="caption1" color={C.soft}>{revokeMsg}</BText>}
          </View>
        )}
      </Sketch>
    </FadeIn>
  );
}

function buildDoctorHtml(doc) {
  const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rows = doc.recentPeriods.slice(0, 6)
    .map((p) => `<tr><td>${esc(p.startLabel)} – ${esc(p.endLabel)}</td><td style="text-align:right">${p.durationDays ? `${p.durationDays} hr` : 'Aktif'}</td></tr>`)
    .join('');
  const chips = [
    ...doc.topSymptoms.map((s) => `${s.name} (${s.count}×)`),
    ...doc.topCervical.map((c) => `Serviks: ${c.name} (${c.count}×)`),
    ...doc.topMeds.map((m) => `${m.name} (${m.count}×)`),
    ...doc.topExercise.map((ex) => `${ex.name} (${ex.count}×)`),
  ].map((t) => `<span class="chip">${esc(t)}</span>`).join(' ');
  return `<!doctype html><html><head><meta charset="utf-8"/><style>body{font-family:-apple-system,sans-serif;padding:28px;color:#221833;line-height:1.45}h1{font-size:20px;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:8px}td{padding:6px 4px;border-bottom:1px solid #ece7f4;font-size:13px}.grid{display:flex;gap:10px;margin:14px 0}.card{flex:1;border:1px solid #ece7f4;border-radius:10px;padding:10px}.lbl{font-size:11px;color:#665c78}.val{font-size:16px;font-weight:700}.chip{display:inline-block;padding:3px 8px;border-radius:8px;background:#f4effa;font-size:12px;margin:3px 4px 3px 0}</style></head><body><h1>Laporan Siklus &amp; Kesehatan Tide</h1><div class="lbl">${doc.patientName ? `Nama: ${esc(doc.patientName)} · ` : ''}Dibuat ${esc(doc.generatedLabel)}${doc.isExample ? ' · Data Contoh' : ''}</div><div class="grid"><div class="card"><div class="lbl">Siklus</div><div class="val">${doc.avgCycle} hr</div></div><div class="card"><div class="lbl">Lama haid</div><div class="val">${doc.avgPeriod} hr</div></div><div class="card"><div class="lbl">Hari tercatat</div><div class="val">${doc.loggedDays} hr</div></div><div class="card"><div class="lbl">BBT rata-rata</div><div class="val">${doc.wellness.avgBbt !== null ? `${doc.wellness.avgBbt.toFixed(2)} °C` : '—'}</div></div></div><h3>Riwayat haid (6 bulan)</h3><table>${rows || '<tr><td>Belum ada catatan haid.</td></tr>'}</table><h3>Keluhan &amp; indikator tubuh</h3><div>${chips || '<span class="lbl">Belum ada indikator tercatat.</span>'}</div><p class="lbl" style="margin-top:20px">Ringkasan pribadi dari Tide. Bukan pengganti diagnosis medis profesional.</p></body></html>`;
}

export function Extras({ data, today }) {
  const warn = warnings(data.periods);
  const doc = useMemo(() => structuredDoctorSummary(data, today), [data, today]);
  const [msg, setMsg] = useState('');

  return (
    <View style={{ gap: 12 }}>
      {warn.length > 0 && (
        <Sketch fill={C.sun}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Glyph name="alert" size={20} color={C.amberInk} />
            <BText title variant="title3" color={C.amberInk}>Perlu diperhatikan</BText>
          </View>
          {warn.map((w) => (
            <BText key={w} color={C.amberInk} style={{ marginTop: 4 }}>{w}</BText>
          ))}
          <BText variant="subheadline" color={C.amberInk} style={{ marginTop: 6 }}>
            Sesekali bisa terjadi. Kalau berulang atau mengganggu, bicarakan dengan dokter.
          </BText>
        </Sketch>
      )}

      <Sketch>
        <BText title variant="title3">Laporan Dokter (6 Bulan)</BText>
        <BText variant="footnote" color={C.soft} style={{ marginTop: 4 }}>
          Ringkasan riwayat haid dan catatan 6 bulan terakhir dalam format siap cetak atau PDF.
        </BText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {canPdf && (
            <Button
              label="Ekspor PDF"
              fill={C.berry}
              color="#FFFFFF"
              size="sm"
              onPress={() => shareHtmlPdf(buildDoctorHtml(doc))}
            />
          )}
          <Button
            label="Salin ringkasan"
            fill={C.lilac}
            size="sm"
            onPress={async () => {
              setMsg(await shareText(report(data, today)));
            }}
          />
        </View>
        {!!msg && <BText variant="footnote" color={C.leaf} style={{ marginTop: 8 }}>{msg}</BText>}

        <View style={{ marginTop: 12, padding: 12, borderRadius: 16, backgroundColor: C.paper, borderWidth: 1, borderColor: C.line, gap: 12 }}>
          <View>
            <BText variant="callout" weight={800}>Laporan Siklus & Kesehatan Tide</BText>
            <BText variant="caption1" color={C.soft}>
              {doc.patientName ? `Nama: ${doc.patientName} · ` : ''}Dibuat {doc.generatedLabel}
              {doc.isExample ? ' · Data Contoh' : ''}
            </BText>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <View style={{ flex: 1, minWidth: '45%', backgroundColor: C.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line }}>
              <BText variant="caption2" color={C.soft}>Rata-rata siklus</BText>
              <BText variant="subheadline" weight={800} tabular>{doc.avgCycle} hr</BText>
            </View>
            <View style={{ flex: 1, minWidth: '45%', backgroundColor: C.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line }}>
              <BText variant="caption2" color={C.soft}>Lama haid</BText>
              <BText variant="subheadline" weight={800} tabular>{doc.avgPeriod} hr</BText>
            </View>
            <View style={{ flex: 1, minWidth: '45%', backgroundColor: C.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line }}>
              <BText variant="caption2" color={C.soft}>Hari tercatat</BText>
              <BText variant="subheadline" weight={800} tabular>{doc.loggedDays} hr</BText>
            </View>
            <View style={{ flex: 1, minWidth: '45%', backgroundColor: C.card, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.line }}>
              <BText variant="caption2" color={C.soft}>Rata-rata BBT</BText>
              <BText variant="subheadline" weight={800} tabular>{doc.wellness.avgBbt !== null ? `${doc.wellness.avgBbt.toFixed(2)} °C` : '—'}</BText>
            </View>
          </View>
          <View style={{ gap: 6 }}>
            <BText variant="caption1" weight={700} color={C.ink}>Riwayat haid (6 bulan)</BText>
            {doc.recentPeriods.length === 0 ? (
              <BText variant="caption1" color={C.soft}>Belum ada catatan haid.</BText>
            ) : (
              doc.recentPeriods.slice(0, 6).map((p) => (
                <View key={p.start} style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 6 }}>
                  <BText variant="caption1" weight={600}>{p.startLabel} – {p.endLabel}</BText>
                  <BText variant="caption1" color={C.soft} tabular>{p.durationDays ? `${p.durationDays} hr` : 'Aktif'}</BText>
                </View>
              ))
            )}
          </View>
          <View style={{ gap: 6 }}>
            <BText variant="caption1" weight={700} color={C.ink}>Keluhan & indikator tubuh</BText>
            {doc.topSymptoms.length === 0 && doc.topMeds.length === 0 && doc.topCervical.length === 0 && doc.topExercise.length === 0 ? (
              <BText variant="caption1" color={C.soft}>Belum ada gejala atau indikator tubuh tercatat.</BText>
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {doc.topSymptoms.map((s) => (
                  <View key={`s-${s.name}`} style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: C.blush }}>
                    <BText variant="caption1" weight={600} color={C.ink}>{s.name} ({s.count}×)</BText>
                  </View>
                ))}
                {doc.topCervical.map((c) => (
                  <View key={`c-${c.name}`} style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: C.mint }}>
                    <BText variant="caption1" weight={600} color={C.leaf}>Serviks: {c.name} ({c.count}×)</BText>
                  </View>
                ))}
                {doc.topMeds.map((m) => (
                  <View key={`m-${m.name}`} style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: C.lilac }}>
                    <BText variant="caption1" weight={600} color={C.violet}>{m.name} ({m.count}×)</BText>
                  </View>
                ))}
                {doc.topExercise.map((ex) => (
                  <View key={`e-${ex.name}`} style={{ borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: C.sky }}>
                    <BText variant="caption1" weight={600} color={C.ink}>{ex.name} ({ex.count}×)</BText>
                  </View>
                ))}
              </View>
            )}
          </View>
          <BText variant="caption2" color={C.soft}>Bukan pengganti diagnosis medis profesional.</BText>
        </View>
      </Sketch>
    </View>
  );
}

export function Lock({ pin, onOpen, onForget }) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  const [bio, setBio] = useState(false);

  useEffect(() => {
    hasBiometric().then((ok) => {
      setBio(ok);
      if (ok) askBiometric().then((s) => s && onOpen());
    }).catch(() => {});
  }, [onOpen]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Sketch pad={22} style={{ width: '100%', maxWidth: 340 }}>
            <View style={{ alignItems: 'center', gap: 12 }}>
              <Mascot phase="kunci" size={120} />
              <BText title variant="title2">Tide terkunci</BText>
              <Box
                value={text}
                keyboardType="number-pad"
                secureTextEntry
                placeholder="PIN 4 angka"
                style={{ width: 170 }}
                inputStyle={{ textAlign: 'center', letterSpacing: 6 }}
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
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Glyph name="alert" size={16} color={C.berry} />
                  <BText color={C.berry}>PIN salah.</BText>
                </View>
              )}
              {bio && (
                <Button label="Buka dengan biometrik" size="sm" fill={C.lilac} onPress={() => askBiometric().then((s) => s && onOpen())} />
              )}
              <BText variant="subheadline" color={C.soft} style={{ textAlign: 'center' }}>
                Lupa PIN? Satu-satunya jalan adalah menghapus semua data.
              </BText>
              <ResetButton onReset={onForget} />
            </View>
          </Sketch>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// "05-12-2026" menjadi "2026-12-05"; undefined kalau tanggalnya tidak ada atau masih di masa depan.
function toIsoDate(text) {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(text);
  if (!m) return undefined;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  if (fromDay(toDay(iso)) !== iso || toDay(iso) > toDay(todayStr())) return undefined;
  return iso;
}

export function QuickSetup({
  name,
  initialCycle = 28,
  initialPeriod = 5,
  initialMode = 'light',
  onThemeChange,
  onComplete,
  onSkip,
}) {
  const [cycle, setCycle] = useState(initialCycle);
  const [period, setPeriod] = useState(initialPeriod);
  const [colorMode, setColorMode] = useState(initialMode === 'dark' ? 'dark' : 'light');
  const [lastStart, setLastStart] = useState('');
  const [dateError, setDateError] = useState('');

  const pickMode = (mode) => {
    setColorMode(mode);
    onThemeChange?.({ colorMode: mode });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}>
        <Sketch pad={22} style={{ width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <View style={{ gap: 12 }}>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <TideLogo size={24} />
              <BText title variant="title3" style={{ textAlign: 'center' }}>
                Atur cepat{name ? `, ${name}` : ''}
              </BText>
              <BText variant="footnote" color={C.soft} style={{ textAlign: 'center' }}>
                Sesuaikan siklus dan suasanamu dalam sekejap.
              </BText>
            </View>
            <View
              style={{
                borderRadius: 20,
                backgroundColor: C.paper,
                borderWidth: 1,
                borderColor: C.line,
                padding: 12,
                gap: 8,
              }}
            >
              <View style={{ gap: 6 }}>
                <BText variant="caption1" weight={700}>Haid terakhir (opsional)</BText>
                <Box
                  value={lastStart}
                  onChangeText={(v) => {
                    const d = v.replace(/\D/g, '').slice(0, 8);
                    setLastStart([d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('-'));
                    setDateError('');
                  }}
                  keyboardType="number-pad"
                  placeholder="HH-BB-TTTT"
                />
                {!!dateError && <BText variant="caption1" color={C.berry}>{dateError}</BText>}
              </View>
              <RoughLine style={{ marginVertical: 4 }} />
              <Stepper label="Panjang siklus" value={cycle} min={21} max={45} onChange={setCycle} />
              <Stepper label="Lama haid" value={period} min={2} max={10} onChange={setPeriod} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <BText variant="footnote" weight={700}>Tampilan</BText>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <Chip label="Terang" on={colorMode === 'light'} fill={C.lilac} onPress={() => pickMode('light')} />
                <Chip label="Gelap" on={colorMode === 'dark'} fill={C.lilac} onPress={() => pickMode('dark')} />
              </View>
            </View>
            <Button
              label="Simpan & mulai"
              fill={C.berry}
              color="#FFFFFF"
              stroke={C.berryHover}
              size="lg"
              onPress={() => {
                const iso = toIsoDate(lastStart);
                if (lastStart && !iso) {
                  setDateError('Tanggal belum pas. Gunakan format HH-BB-TTTT.');
                  return;
                }
                onComplete({ lastStart: iso, cycle, period, colorMode });
              }}
            />
            <Pressable onPress={onSkip} style={{ paddingVertical: 6, alignSelf: 'center' }}>
              <BText variant="footnote" weight={600} color={C.soft}>Lewati dulu</BText>
            </Pressable>
          </View>
        </Sketch>
      </ScrollView>
    </SafeAreaView>
  );
}

