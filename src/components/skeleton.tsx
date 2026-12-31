import React from 'react';
import {C} from './theme';

// Kerangka pemuatan: meniru struktur halaman Tide terbaru agar tidak "melompat" saat data atau modul datang.
export function Bone({
  w = '100%',
  h = 12,
  r = 8,
  className = '',
  style,
}: {
  w?: number | string;
  h?: number | string;
  r?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={`bk-bone ${className}`}
      style={{width: w, height: h, borderRadius: r, ...style}}
    />
  );
}

const Busy = ({
  label,
  className = '',
  innerClassName = 'flex flex-col gap-3',
  children,
}: {
  label: string;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}) => (
  <div role="status" aria-busy="true" aria-label={label} className={className}>
    <div aria-hidden="true" className={innerClassName}>
      {children}
    </div>
  </div>
);

function SkeletonCard({
  className = '',
  radius = 22,
  children,
}: {
  className?: string;
  radius?: number;
  children: React.ReactNode;
}) {
  return (
    <div
      className={className}
      style={{
        backgroundColor: C.card,
        border: `1px solid ${C.line}`,
        borderRadius: radius,
        boxShadow: '0 6px 20px -18px var(--c-drop-shadow)',
      }}
    >
      {children}
    </div>
  );
}

export function TextSkeleton({lines = 3, label = 'Memuat'}: {lines?: number; label?: string}) {
  return (
    <Busy label={label}>
      {Array.from({length: lines}, (_, i) => (
        <Bone key={i} w={i === lines - 1 ? '62%' : '100%'} />
      ))}
    </Busy>
  );
}

// Baris dengan lingkaran foto: balasan komentar, daftar anggota.
export function RowSkeleton({count = 2, label = 'Memuat'}: {count?: number; label?: string}) {
  return (
    <Busy label={label}>
      {Array.from({length: count}, (_, i) => (
        <div key={i} className="flex items-center gap-2.5">
          <Bone w={32} h={32} r={99} />
          <div className="flex flex-1 flex-col gap-1.5">
            <Bone w="34%" h={10} />
            <Bone w={i % 2 ? '64%' : '82%'} h={10} />
          </div>
        </div>
      ))}
    </Busy>
  );
}

// Kartu utas / riwayat aktivitas komunitas & profil.
export function CardSkeleton({count = 3, label = 'Memuat'}: {count?: number; label?: string}) {
  return (
    <Busy label={label}>
      {Array.from({length: count}, (_, i) => (
        <SkeletonCard key={i} className="p-4" radius={22}>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <Bone w={38} h={38} r={99} />
              <div className="flex flex-1 flex-col gap-1.5">
                <Bone w="32%" h={12} />
                <Bone w="18%" h={9} />
              </div>
              <Bone w={56} h={22} r={99} />
            </div>
            <Bone w={i % 2 ? '72%' : '86%'} h={14} />
            <Bone w="100%" h={11} />
            <Bone w={i % 2 ? '52%' : '68%'} h={11} />
            <div
              className="mt-1 flex items-center gap-4 pt-3"
              style={{borderTop: `1px solid ${C.line}`}}
            >
              <Bone w={54} h={12} r={6} />
              <Bone w={62} h={12} r={6} />
              <Bone w={46} h={12} r={6} className="ml-auto" />
            </div>
          </div>
        </SkeletonCard>
      ))}
    </Busy>
  );
}

// Kerangka Beranda 2 kolom (sinkron dengan Home, DayLog, StickerPicker, dan HydrationWidget).
export function PageSkeleton() {
  return (
    <Busy label="Memuat halaman" className="w-full">
      {/* Greeting row on tablet & desktop */}
      <div className="hidden items-baseline justify-between gap-4 md:flex">
        <div className="flex flex-col gap-2">
          <Bone w={240} h={28} r={10} />
          <Bone w={176} h={13} r={7} />
        </div>
        <Bone w={118} h={14} r={7} />
      </div>

      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-5">
        {/* Left column: Hero cycle card + CTA + Ringkasan hari ini */}
        <div className="flex flex-col gap-3 md:col-span-5 lg:gap-3.5">
          <SkeletonCard radius={26} className="p-5">
            <div className="flex flex-col items-center">
              <Bone w={150} h={13} r={99} />
              <div className="my-4 flex items-center justify-center">
                <Bone w={164} h={164} r={999} />
              </div>
              <div className="flex items-center justify-center gap-3">
                <Bone w={42} h={11} r={99} />
                <Bone w={46} h={11} r={99} />
                <Bone w={52} h={11} r={99} />
              </div>
              <Bone w={156} h={28} r={10} className="mt-3.5" />
              <Bone w={216} h={13} r={7} className="mt-2" />
              <div
                className="mt-4 grid w-full grid-cols-3 gap-2 pt-3.5"
                style={{borderTop: `1px solid ${C.line}`}}
              >
                {Array.from({length: 3}, (_, i) => (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-1.5"
                    style={i > 0 ? {borderLeft: `1px solid ${C.line}`} : undefined}
                  >
                    <Bone w={48} h={11} r={6} />
                    <Bone w={44} h={16} r={7} />
                  </div>
                ))}
              </div>
            </div>
          </SkeletonCard>

          <Bone h={48} r={16} />

          <SkeletonCard radius={22} className="hidden p-4 md:block">
            <div
              className="flex items-center justify-between pb-2.5"
              style={{borderBottom: `1px solid ${C.line}`}}
            >
              <Bone w={116} h={13} r={6} />
              <Bone w={44} h={11} r={6} />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {Array.from({length: 3}, (_, i) => (
                <div
                  key={i}
                  className="flex flex-col items-center gap-1.5"
                  style={i > 0 ? {borderLeft: `1px solid ${C.line}`} : undefined}
                >
                  <Bone w={38} h={10} r={6} />
                  <Bone w={48} h={14} r={6} />
                </div>
              ))}
            </div>
          </SkeletonCard>
        </div>

        {/* Right column: WeekStrip + DayLog + Air minum */}
        <div className="flex flex-col gap-3 md:col-span-7 lg:gap-4">
          {/* WeekStrip desktop card */}
          <SkeletonCard radius={22} className="hidden p-2.5 md:block">
            <div className="grid grid-cols-7 gap-2">
              {Array.from({length: 7}, (_, i) => (
                <Bone key={i} h={58} r={14} />
              ))}
            </div>
          </SkeletonCard>

          {/* DayLog card */}
          <SkeletonCard radius={24} className="p-4">
            <div className="flex items-center justify-between">
              <Bone w={118} h={18} r={8} />
              <Bone w={54} h={12} r={6} />
            </div>
            <Bone h={36} r={14} className="mt-3" />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {Array.from({length: 4}, (_, i) => (
                <Bone key={i} h={64} r={16} />
              ))}
            </div>
            <Bone w={88} h={11} r={6} className="mt-3.5" />
            <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
              {Array.from({length: 6}, (_, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5 py-1.5">
                  <Bone w={34} h={34} r={99} />
                  <Bone w={38} h={10} r={5} />
                </div>
              ))}
            </div>
          </SkeletonCard>

          {/* HydrationWidget card */}
          <SkeletonCard radius={24} className="p-4 sm:p-[18px]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bone w={34} h={34} r={11} />
                <div className="flex flex-col gap-1.5">
                  <Bone w={86} h={16} r={7} />
                  <Bone w={122} h={11} r={6} />
                </div>
              </div>
              <Bone w={96} h={34} r={11} />
            </div>
            <div className="mt-3.5 flex items-center gap-4">
              <Bone w={76} h={76} r={999} />
              <div className="flex flex-1 flex-col gap-2">
                <Bone w={132} h={24} r={8} />
                <Bone w={164} h={12} r={6} />
                <Bone h={8} r={99} />
              </div>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <Bone h={40} r={14} />
              <Bone h={40} r={14} />
            </div>
          </SkeletonCard>
        </div>
      </div>
    </Busy>
  );
}

// Kerangka Kalender bulanan + panel catatan samping (sinkron dengan Calendar).
export function CalendarSkeleton() {
  return (
    <Busy label="Memuat kalender" className="w-full">
      <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-12 lg:gap-5">
        <div className="flex flex-col gap-3 md:col-span-6 lg:gap-4">
          <div className="flex items-center justify-between px-1">
            <Bone w={34} h={34} r={99} />
            <Bone w={144} h={20} r={8} />
            <Bone w={34} h={34} r={99} />
          </div>
          <Bone h={38} r={16} />
          <SkeletonCard radius={24} className="p-4">
            <div className="grid grid-cols-7 gap-2">
              {Array.from({length: 7}, (_, i) => (
                <Bone key={`h-${i}`} h={12} r={6} />
              ))}
              {Array.from({length: 35}, (_, i) => (
                <Bone key={`d-${i}`} h={38} r={12} />
              ))}
            </div>
          </SkeletonCard>
          <div className="flex items-center justify-center gap-4 pt-1">
            {Array.from({length: 4}, (_, i) => (
              <Bone key={i} w={54} h={11} r={99} />
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-3 md:col-span-6 lg:gap-4">
          <SkeletonCard radius={20} className="flex items-center justify-between gap-3 p-4">
            <Bone w={106} h={16} r={7} />
            <div className="flex items-center gap-2">
              <Bone w={88} h={34} r={12} />
              <Bone w={68} h={34} r={12} />
            </div>
          </SkeletonCard>
          <SkeletonCard radius={24} className="p-4">
            <div className="flex items-center justify-between">
              <Bone w={118} h={18} r={8} />
              <Bone w={54} h={12} r={6} />
            </div>
            <Bone h={36} r={14} className="mt-3" />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {Array.from({length: 4}, (_, i) => (
                <Bone key={i} h={64} r={16} />
              ))}
            </div>
          </SkeletonCard>
        </div>
      </div>
    </Busy>
  );
}

// Kerangka Riwayat siklus, Tren & Laporan Dokter (6 Bulan).
export function HistorySkeleton() {
  return (
    <Busy label="Memuat riwayat siklus" className="w-full">
      <div className="grid grid-cols-2 gap-3 lg:gap-4">
        {Array.from({length: 2}, (_, i) => (
          <SkeletonCard key={i} radius={22} className="p-4 sm:p-5">
            <Bone w={46} h={28} r={9} />
            <Bone w={108} h={12} r={6} className="mt-2.5" />
          </SkeletonCard>
        ))}
      </div>
      <Bone w={184} h={12} r={6} />
      <SkeletonCard radius={22} className="p-4 sm:p-5">
        <Bone w={146} h={16} r={7} />
        <Bone w="100%" h={10} r={99} className="mt-3.5" />
      </SkeletonCard>
      <SkeletonCard radius={20} className="p-4">
        <Bone w={168} h={15} r={7} />
        <Bone w={96} h={12} r={6} className="mt-2" />
      </SkeletonCard>
      <SkeletonCard radius={20} className="p-4">
        <Bone w={158} h={15} r={7} />
        <Bone w={92} h={12} r={6} className="mt-2" />
      </SkeletonCard>
    </Busy>
  );
}

// Kerangka Curhat (obrolan): bubble kiri-kanan + kolom ketik bawah.
export function ChatSkeleton() {
  return (
    <Busy
      label="Memuat obrolan"
      className="mx-auto flex h-full w-full max-w-[780px] flex-1 flex-col p-4"
      innerClassName="flex flex-1 flex-col justify-between gap-6"
    >
      <div className="flex flex-col gap-4 pt-2">
        <div className="flex items-start gap-2.5">
          <Bone w={32} h={32} r={99} />
          <Bone w="66%" h={54} r={18} />
        </div>
        <Bone w="50%" h={42} r={18} style={{alignSelf: 'flex-end'}} />
        <div className="flex items-start gap-2.5">
          <Bone w={32} h={32} r={99} />
          <Bone w="74%" h={72} r={18} />
        </div>
      </div>
      <Bone h={50} r={24} />
    </Busy>
  );
}

// Kerangka layar masuk / QuickSetup / kunci PIN (kartu tengah).
export function AuthSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Memuat halaman"
      className="flex min-h-screen items-center justify-center p-4"
      style={{backgroundColor: C.paper}}
    >
      <SkeletonCard radius={28} className="w-full max-w-[440px] p-6 sm:p-7">
        <div aria-hidden="true" className="flex flex-col items-center gap-3">
          <Bone w={68} h={28} r={10} />
          <Bone w={196} h={24} r={9} className="mt-1" />
          <Bone w={248} h={13} r={7} />
          <div className="mt-3 flex w-full flex-col gap-2.5">
            <Bone h={48} r={16} />
            <Bone h={48} r={16} />
            <Bone h={48} r={16} className="mt-2" />
          </div>
          <Bone w={140} h={12} r={6} className="mt-2" />
        </div>
      </SkeletonCard>
    </div>
  );
}

// Layar penuh sebelum data lokal siap (meniru AppBar desktop + mobile & bottom nav).
export function ScreenSkeleton() {
  return (
    <div className="flex min-h-screen flex-col" style={{backgroundColor: C.paper}}>
      {/* Top bar skeleton */}
      <div
        className="w-full"
        style={{
          borderBottom: `1px solid ${C.line}`,
          backgroundColor: 'color-mix(in srgb, var(--c-card) 86%, transparent)',
        }}
      >
        {/* Desktop top bar */}
        <div className="mx-auto hidden h-16 w-full max-w-[1140px] items-center justify-between px-5 md:flex lg:px-8">
          <Bone w={58} h={24} r={8} />
          <div className="flex items-center gap-2">
            {Array.from({length: 5}, (_, i) => (
              <Bone key={i} w={i === 0 ? 96 : 82} h={34} r={12} />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Bone w={36} h={36} r={12} />
            <Bone w={36} h={36} r={12} />
            <Bone w={36} h={36} r={99} />
          </div>
        </div>

        {/* Mobile top bar + WeekStrip */}
        <div className="flex flex-col gap-3 px-4 py-3 md:hidden">
          <div className="flex items-center gap-2.5">
            <Bone w={36} h={36} r={99} />
            <Bone w={164} h={18} r={8} className="flex-1" />
            <Bone w={36} h={36} r={12} />
            <Bone w={36} h={36} r={12} />
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({length: 7}, (_, i) => (
              <Bone key={i} h={52} r={14} />
            ))}
          </div>
        </div>
      </div>

      {/* Main container matching App.tsx */}
      <div className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-5 pb-28 sm:px-5 md:px-5 md:pt-5 md:pb-10 lg:px-8 lg:pt-7 lg:pb-12">
        <PageSkeleton />
      </div>

      {/* Mobile bottom navigation skeleton */}
      <div className="fixed inset-x-0 bottom-0 z-20 px-4 pb-3 md:hidden">
        <SkeletonCard radius={22} className="grid grid-cols-5 gap-2 px-3 py-2.5">
          {Array.from({length: 5}, (_, i) => (
            <div key={i} className="flex justify-center">
              <Bone w={40} h={34} r={12} />
            </div>
          ))}
        </SkeletonCard>
      </div>
    </div>
  );
}
