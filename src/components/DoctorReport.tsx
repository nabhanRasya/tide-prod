import React, {useMemo, useState} from 'react';
import {AlertTriangle, Check, Copy, Printer} from 'lucide-react';
import {report, structuredDoctorSummary, warnings} from '../lib/insights';
import {shareText} from '../lib/web';
import {C} from './theme';

interface CountItem {
  name: string;
  count: number;
}

interface PeriodRow {
  start: string;
  end: string | null;
  startLabel: string;
  shortStartLabel: string;
  endLabel: string;
  durationDays: number | null;
  durationFlag: 'normal' | 'long' | 'active';
  cycleGapDays: number | null;
  gapFlag: 'normal' | 'short' | 'long' | null;
}

const MOOD_LABELS: Record<string, string> = {
  senang: 'Senang',
  biasa: 'Biasa',
  sedih: 'Sedih',
  kesal: 'Kesal',
  lelah: 'Lelah',
  tenang: 'Tenang',
  cemas: 'Cemas',
};

function FrequencyGroup({
  title,
  items,
  barColor,
}: {
  title: string;
  items: CountItem[];
  barColor: string;
}) {
  if (!items.length) return null;
  const max = Math.max(...items.map((i) => i.count), 1);

  return (
    <div className="print-avoid-break">
      <h4
        className="text-caption1 font-semibold tracking-[0.01em]"
        style={{color: C.soft, marginBottom: 8}}
      >
        {title}
      </h4>
      <div className="space-y-2">
        {items.map((item) => {
          const pct = Math.max(10, Math.round((item.count / max) * 100));
          return (
            <div key={item.name} className="grid grid-cols-[minmax(0,1fr)_88px_36px] items-center gap-3 text-footnote">
              <span className="truncate font-medium" style={{color: C.ink}}>
                {MOOD_LABELS[item.name] || item.name}
              </span>
              <div
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{backgroundColor: 'var(--c-surface-muted)'}}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full"
                  style={{width: `${pct}%`, backgroundColor: barColor}}
                />
              </div>
              <span
                className="text-right font-semibold tabular-nums"
                style={{color: C.ink}}
              >
                {item.count}×
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DoctorReport({data, today}: {data: any; today: string}) {
  const warn = warnings(data.periods);
  const doc = useMemo(() => structuredDoctorSummary(data, today), [data, today]);
  const [consultNote, setConsultNote] = useState('');
  const [copiedMsg, setCopiedMsg] = useState('');

  const recentPeriods = doc.recentPeriods.slice(0, 6) as PeriodRow[];
  const chartPeriods = [...recentPeriods].reverse();
  const hasClinicalCounts =
    doc.topSymptoms.length > 0 ||
    doc.topMeds.length > 0 ||
    doc.topCervical.length > 0 ||
    doc.topExercise.length > 0;
  const hasPatterns = doc.moodBreakdown.length > 0 || doc.flowBreakdown.length > 0;
  const hasWellness =
    doc.wellness.avgSleep !== null ||
    doc.wellness.avgEnergy !== null ||
    doc.wellness.avgPain !== null ||
    doc.wellness.avgWaterMl !== null;

  const maxGapScale = Math.max(
    40,
    ...chartPeriods.map((p) => (typeof p.cycleGapDays === 'number' ? p.cycleGapDays : 0)),
  );
  const normMinPct = (21 / maxGapScale) * 100;
  const normMaxPct = (35 / maxGapScale) * 100;

  const handleCopy = async () => {
    const text = report(data, today, consultNote);
    const res = await shareText(text);
    setCopiedMsg(res);
    window.setTimeout(() => setCopiedMsg(''), 3600);
  };

  return (
    <div className="space-y-4">
      {/* Screen-only action header */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4 px-1">
        <div>
          <h2
            className="font-display text-title2 font-bold tracking-[-0.02em] sm:text-title2"
            style={{color: C.ink}}
          >
            Laporan Dokter (6 Bulan)
          </h2>
          <p className="mt-1 text-footnote" style={{color: C.soft}}>
            Ringkasan siklus, gejala, dan pola kebugaran dalam satu lembar rapi siap cetak atau simpan PDF.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="bk-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-footnote font-semibold whitespace-nowrap transition-colors"
            style={{
              backgroundColor: C.muted,
              color: C.ink,
              border: `1px solid ${C.line}`,
            }}
          >
            {copiedMsg ? <Check size={15} /> : <Copy size={15} />}
            <span>{copiedMsg ? 'Tersalin' : 'Salin teks'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="bk-press inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-footnote font-semibold whitespace-nowrap transition-colors"
            style={{
              backgroundColor: C.berry,
              color: 'var(--c-on-berry)',
              border: 'none',
            }}
          >
            <Printer size={15} />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Printable clinical summary sheet — single elevation, hairline structure */}
      <article
        id="tide-doctor-sheet"
        className="rounded-[24px] p-5 sm:p-8"
        style={{
          backgroundColor: C.card,
          border: `1px solid ${C.line}`,
          boxShadow: '0 16px 38px -28px var(--c-drop-shadow)',
          color: C.ink,
        }}
      >
        {/* Masthead */}
        <header
          className="print-avoid-break flex flex-wrap items-start justify-between gap-4 border-b pb-5"
          style={{borderColor: C.line}}
        >
          <div>
            <span
              className="font-display text-title2 font-extrabold leading-none tracking-[-0.03em]"
              style={{color: C.berry}}
            >
              tide
            </span>
            <h3
              className="font-display mt-2 text-title2 font-bold leading-tight tracking-[-0.02em] sm:text-title1"
              style={{color: C.ink}}
            >
              Ringkasan Siklus &amp; Kesehatan
            </h3>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-footnote" style={{color: C.soft}}>
              {doc.patientName && (
                <>
                  <span>Pasien: <strong className="font-semibold" style={{color: C.ink}}>{doc.patientName}</strong></span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>Periode 6 bulan terakhir</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Dibuat {doc.generatedLabel}</span>
              {doc.isExample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold" style={{color: C.amberInk}}>Data contoh</span>
                </>
              )}
            </p>
          </div>

          <div className="text-left text-caption1 sm:text-right" style={{color: C.soft}}>
            <div className="font-semibold tabular-nums" style={{color: C.ink}}>
              {doc.periodCount6m} catatan haid
            </div>
            <div className="mt-0.5 tabular-nums">
              {doc.loggedDays} hari log harian
            </div>
          </div>
        </header>

        {/* Quiet clinical observation banner (only when warnings exist) */}
        {warn.length > 0 && (
          <section
            className="print-avoid-break mt-5 rounded-2xl px-4 py-3"
            style={{backgroundColor: C.sun, color: C.amberInk}}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-footnote font-bold">
                  Perlu diperhatikan saat konsultasi
                </div>
                <ul className="mt-1 space-y-0.5 text-footnote leading-snug">
                  {warn.map((w: string) => (
                    <li key={w}>• {w}</li>
                  ))}
                </ul>
                <p className="mt-1.5 text-caption1 opacity-90">
                  Variasi sesekali wajar terjadi. Sampaikan ke dokter bila berulang atau mengganggu aktivitas.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 4-Column unified metric strip (hairline dividers, zero nested boxes) */}
        <section
          className="print-avoid-break mt-6 grid grid-cols-2 border-y sm:grid-cols-4"
          style={{borderColor: C.line}}
        >
          <div
            className="py-4 pr-4 sm:border-r"
            style={{borderColor: C.line}}
          >
            <div className="text-caption1 font-medium" style={{color: C.soft}}>
              Rata-rata siklus
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-display text-title1 font-bold leading-none tabular-nums" style={{color: C.ink}}>
              {doc.avgCycle}
              <span className="font-sans text-footnote font-medium" style={{color: C.soft}}>hr</span>
            </div>
            <div className="mt-1.5 text-caption2 tabular-nums" style={{color: C.soft}}>
              {doc.cycleRange
                ? doc.cycleRange.min === doc.cycleRange.max
                  ? `Konsisten ${doc.cycleRange.min} hr`
                  : `Rentang ${doc.cycleRange.min}–${doc.cycleRange.max} hr`
                : 'Normal umum 21–35 hr'}
            </div>
          </div>

          <div
            className="border-l py-4 pl-4 sm:border-l-0 sm:border-r sm:px-4"
            style={{borderColor: C.line}}
          >
            <div className="text-caption1 font-medium" style={{color: C.soft}}>
              Lama haid
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-display text-title1 font-bold leading-none tabular-nums" style={{color: C.ink}}>
              {doc.avgPeriod}
              <span className="font-sans text-footnote font-medium" style={{color: C.soft}}>hr</span>
            </div>
            <div className="mt-1.5 text-caption2" style={{color: C.soft}}>
              Normal umum 2–7 hr
            </div>
          </div>

          <div
            className="border-t py-4 pr-4 sm:border-t-0 sm:border-r sm:px-4"
            style={{borderColor: C.line}}
          >
            <div className="text-caption1 font-medium" style={{color: C.soft}}>
              Hari tercatat
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-display text-title1 font-bold leading-none tabular-nums" style={{color: C.ink}}>
              {doc.loggedDays}
              <span className="font-sans text-footnote font-medium" style={{color: C.soft}}>hr</span>
            </div>
            <div className="mt-1.5 text-caption2 tabular-nums" style={{color: C.soft}}>
              {doc.periodCount6m} periode tercatat
            </div>
          </div>

          <div
            className="border-l border-t py-4 pl-4 sm:border-l-0 sm:border-t-0"
            style={{borderColor: C.line}}
          >
            <div className="text-caption1 font-medium" style={{color: C.soft}}>
              Rata-rata BBT
            </div>
            <div className="mt-1 flex items-baseline gap-1 font-display text-title1 font-bold leading-none tabular-nums" style={{color: C.ink}}>
              {doc.wellness.avgBbt !== null ? doc.wellness.avgBbt.toFixed(2) : '—'}
              {doc.wellness.avgBbt !== null && (
                <span className="font-sans text-footnote font-medium" style={{color: C.soft}}>°C</span>
              )}
            </div>
            <div className="mt-1.5 text-caption2" style={{color: C.soft}}>
              {doc.wellness.avgBbt !== null ? 'Suhu basal tubuh' : 'Belum ada data suhu'}
            </div>
          </div>
        </section>

        {/* Visual 6-month cycle length strip (shows normal 21–35 day band) */}
        {chartPeriods.some((p) => typeof p.cycleGapDays === 'number' && p.cycleGapDays > 0) && (
          <section className="print-avoid-break mt-7">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h4 className="text-footnote font-bold" style={{color: C.ink}}>
                Pola jarak antar siklus
              </h4>
              <span className="text-caption1" style={{color: C.soft}}>
                Area lembut menunjukkan rentang normal 21–35 hari
              </span>
            </div>

            <div className="mt-3 space-y-3">
              {chartPeriods.map((p) => {
                if (typeof p.cycleGapDays !== 'number' || p.cycleGapDays <= 0) return null;
                const barPct = Math.min(100, Math.max(6, (p.cycleGapDays / maxGapScale) * 100));
                const isAlert = p.gapFlag === 'short' || p.gapFlag === 'long';
                return (
                  <div
                    key={`chart-${p.start}`}
                    className="grid grid-cols-[54px_minmax(0,1fr)_64px] items-center gap-3 text-caption1 sm:grid-cols-[64px_minmax(0,1fr)_112px] sm:gap-3"
                  >
                    <span className="font-medium tabular-nums" style={{color: C.soft}}>
                      {p.shortStartLabel}
                    </span>
                    <div
                      className="relative h-5 overflow-hidden rounded-md"
                      style={{backgroundColor: 'var(--c-surface-muted)'}}
                    >
                      <div
                        className="absolute inset-y-0 border-x border-dashed"
                        style={{
                          left: `${normMinPct}%`,
                          width: `${normMaxPct - normMinPct}%`,
                          backgroundColor: C.line,
                          borderColor: 'color-mix(in srgb, var(--c-berry) 30%, transparent)',
                        }}
                        aria-hidden="true"
                      />
                      <div
                        className="absolute inset-y-1 left-0 rounded-r-md"
                        style={{
                          width: `${barPct}%`,
                          backgroundColor: isAlert ? '#D97706' : C.berry,
                        }}
                      />
                    </div>
                    <span
                      className="text-right font-semibold tabular-nums whitespace-nowrap"
                      style={{color: isAlert ? C.amberInk : C.ink}}
                    >
                      {p.cycleGapDays} hr
                      <span className="hidden sm:inline">
                        {p.gapFlag === 'short' ? ' (pendek)' : p.gapFlag === 'long' ? ' (panjang)' : ''}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Two-column clinical ledger & categorized symptoms */}
        <section className="mt-7 grid grid-cols-1 gap-8 md:grid-cols-[1.15fr_0.85fr]">
          {/* Left: Period history ledger table */}
          <div className="print-avoid-break">
            <h4 className="text-footnote font-bold" style={{color: C.ink}}>
              Riwayat haid (6 bulan)
            </h4>
            {recentPeriods.length === 0 ? (
              <p className="mt-3 text-footnote" style={{color: C.soft}}>
                Belum ada catatan haid dalam 6 bulan terakhir.
              </p>
            ) : (
              <div className="mt-3">
                <table className="w-full border-collapse text-left text-footnote">
                  <thead>
                    <tr className="border-b" style={{borderColor: C.line, color: C.soft}}>
                      <th className="py-2 pr-2 font-semibold">Rentang tanggal</th>
                      <th className="px-2 py-2 text-right font-semibold whitespace-nowrap">Durasi</th>
                      <th className="py-2 pl-2 text-right font-semibold whitespace-nowrap sm:px-2">Siklus</th>
                      <th className="hidden py-2 pl-2 text-right font-semibold whitespace-nowrap sm:table-cell">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentPeriods.map((p) => {
                      const statusLabel =
                        p.durationFlag === 'active'
                          ? 'Berlangsung'
                          : p.durationFlag === 'long'
                            ? 'Haid >7 hr'
                            : p.gapFlag === 'short'
                              ? 'Siklus pendek'
                              : p.gapFlag === 'long'
                                ? 'Siklus panjang'
                                : 'Normal';
                      const statusAlert =
                        p.durationFlag === 'long' || p.gapFlag === 'short' || p.gapFlag === 'long';
                      return (
                        <tr
                          key={p.start}
                          className="border-b last:border-b-0"
                          style={{borderColor: C.line}}
                        >
                          <td className="py-3 pr-2 font-medium tabular-nums" style={{color: C.ink}}>
                            <div className="sm:whitespace-nowrap">
                              <span className="sm:hidden">{p.shortStartLabel} – {p.end ? p.endLabel.replace(/\s\d{4}$/, '') : '…'}</span>
                              <span className="hidden sm:inline">{p.startLabel} – {p.end ? p.endLabel : '…'}</span>
                            </div>
                            <div
                              className="mt-0.5 text-caption2 font-medium sm:hidden"
                              style={{color: statusAlert ? C.amberInk : C.soft}}
                            >
                              {statusLabel}
                            </div>
                          </td>
                          <td className="px-2 py-3 text-right align-top whitespace-nowrap tabular-nums sm:align-middle" style={{color: C.ink}}>
                            {p.durationDays ? `${p.durationDays} hr` : '—'}
                          </td>
                          <td className="py-3 pl-2 text-right align-top whitespace-nowrap tabular-nums sm:px-2 sm:align-middle" style={{color: C.soft}}>
                            {p.cycleGapDays ? `${p.cycleGapDays} hr` : '—'}
                          </td>
                          <td
                            className="hidden py-3 pl-2 text-right font-medium whitespace-nowrap sm:table-cell"
                            style={{color: statusAlert ? C.amberInk : C.soft}}
                          >
                            {statusLabel}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right: Structured symptoms, meds, cervical, exercise */}
          <div className="space-y-5">
            <h4 className="text-footnote font-bold" style={{color: C.ink}}>
              Keluhan &amp; indikator tubuh
            </h4>
            {!hasClinicalCounts ? (
              <p className="text-footnote" style={{color: C.soft}}>
                Belum ada gejala, obat, cairan serviks, atau olahraga tercatat.
              </p>
            ) : (
              <div className="space-y-5">
                <FrequencyGroup title="Gejala paling sering" items={doc.topSymptoms} barColor={C.berry} />
                <FrequencyGroup title="Obat & suplemen" items={doc.topMeds} barColor="#A39F96" />
                <FrequencyGroup title="Cairan serviks" items={doc.topCervical} barColor={C.leaf} />
                <FrequencyGroup title="Aktivitas & olahraga" items={doc.topExercise} barColor="#3B82A6" />
              </div>
            )}
          </div>
        </section>

        {/* Mood & flow distribution */}
        {hasPatterns && (
          <section
            className="print-avoid-break mt-7 grid grid-cols-1 gap-8 border-t pt-6 sm:grid-cols-2"
            style={{borderColor: C.line}}
          >
            <FrequencyGroup title="Pola suasana hati" items={doc.moodBreakdown} barColor="#B2AEA6" />
            <FrequencyGroup title="Intensitas darah haid" items={doc.flowBreakdown} barColor="#D1568C" />
          </section>
        )}

        {/* Wellness & vitals averages */}
        {hasWellness && (
          <section
            className="print-avoid-break mt-7 border-t pt-6"
            style={{borderColor: C.line}}
          >
            <h4 className="text-footnote font-bold" style={{color: C.ink}}>
              Rata-rata kebugaran (6 bulan)
            </h4>
            <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {doc.wellness.avgSleep !== null && (
                <div>
                  <div className="text-caption1" style={{color: C.soft}}>Tidur</div>
                  <div className="mt-0.5 text-body font-bold tabular-nums" style={{color: C.ink}}>
                    {doc.wellness.avgSleep} <span className="text-caption1 font-normal" style={{color: C.soft}}>jam</span>
                  </div>
                </div>
              )}
              {doc.wellness.avgEnergy !== null && (
                <div>
                  <div className="text-caption1" style={{color: C.soft}}>Energi</div>
                  <div className="mt-0.5 text-body font-bold tabular-nums" style={{color: C.ink}}>
                    {doc.wellness.avgEnergy} <span className="text-caption1 font-normal" style={{color: C.soft}}>/ 5</span>
                  </div>
                </div>
              )}
              {doc.wellness.avgPain !== null && (
                <div>
                  <div className="text-caption1" style={{color: C.soft}}>Tingkat nyeri</div>
                  <div className="mt-0.5 text-body font-bold tabular-nums" style={{color: C.ink}}>
                    {doc.wellness.avgPain} <span className="text-caption1 font-normal" style={{color: C.soft}}>/ 5</span>
                  </div>
                </div>
              )}
              {doc.wellness.avgWaterMl !== null && (
                <div>
                  <div className="text-caption1" style={{color: C.soft}}>Hidrasi harian</div>
                  <div className="mt-0.5 text-body font-bold tabular-nums" style={{color: C.ink}}>
                    {doc.wellness.avgWaterMl.toLocaleString('id-ID')} <span className="text-caption1 font-normal" style={{color: C.soft}}>ml</span>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Consultation questions / notes */}
        <section
          className="print-avoid-break mt-7 border-t pt-6"
          style={{borderColor: C.line}}
        >
          <div className="no-print">
            <label
              htmlFor="doctor-consult-note"
              className="block text-footnote font-bold"
              style={{color: C.ink}}
            >
              Catatan atau pertanyaan untuk dokter (opsional)
            </label>
            <textarea
              id="doctor-consult-note"
              rows={2}
              value={consultNote}
              onChange={(e) => setConsultNote(e.target.value)}
              placeholder="Contoh: Kram terasa lebih berat di hari ke-2, ingin tanya apakah perlu cek hormon."
              className="mt-2 w-full resize-y rounded-xl px-3 py-3 text-footnote leading-relaxed outline-none"
              style={{
                backgroundColor: C.paper,
                border: `1px solid ${C.line}`,
                color: C.ink,
              }}
            />
          </div>

          {consultNote.trim() && (
            <div className="print-only-note">
              <h4 className="text-footnote font-bold" style={{color: C.ink}}>
                Catatan &amp; pertanyaan untuk dokter
              </h4>
              <p className="mt-1.5 whitespace-pre-wrap text-footnote leading-relaxed" style={{color: C.ink}}>
                {consultNote.trim()}
              </p>
            </div>
          )}
        </section>

        {/* Disclaimer footer */}
        <footer
          className="print-avoid-break mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-caption2"
          style={{borderColor: C.line, color: C.soft}}
        >
          <span>
            Ringkasan ini berasal dari catatan pribadi di Tide. Bukan pengganti diagnosis atau saran medis profesional.
          </span>
          <span className="font-display font-bold" style={{color: C.berry}}>
            tide
          </span>
        </footer>
      </article>
    </div>
  );
}
