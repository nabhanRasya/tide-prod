import React, {useEffect, useState} from 'react';
import {Sheet} from './Sheet';
import {
  ChevronDown,
  Download,
  FileText,
  HelpCircle,
  HeartPulse,
  Info,
  Mail,
  ShieldCheck,
  X,
} from 'lucide-react';
import {FadeIn} from './motion';
import {BText, Button, C} from './theme';

export type InfoPageId = 'privacy' | 'terms' | 'medical' | 'help' | 'about';

export const INFO_PAGE_META: Record<
  InfoPageId,
  {label: string; shortLabel: string; updated?: string}
> = {
  privacy: {label: 'Kebijakan Privasi', shortLabel: 'Privasi', updated: 'Desember 2026'},
  terms: {label: 'Syarat & Ketentuan', shortLabel: 'Syarat', updated: 'Desember 2026'},
  medical: {label: 'Disclaimer Medis', shortLabel: 'Medis', updated: 'Desember 2026'},
  help: {label: 'Bantuan & FAQ', shortLabel: 'Bantuan'},
  about: {label: 'Tentang Tide', shortLabel: 'Tentang'},
};

const PAGE_ORDER: InfoPageId[] = ['privacy', 'terms', 'medical', 'help', 'about'];

const FAQ_ITEMS = [
  {
    q: 'Apakah data siklus saya aman jika tidak masuk akun?',
    a: 'Ya. Secara bawaan semua catatan haid, mood, dan air minum disimpan langsung di penyimpanan lokal perangkatmu. Kamu dapat mengunduh cadangan JSON kapan saja di Pengaturan.',
  },
  {
    q: 'Bagaimana target air minum disesuaikan?',
    a: 'Tide menyesuaikan target harian berdasarkan fase siklusmu: sedikit lebih tinggi saat fase haid dan luteal untuk membantu hidrasi dan mengurangi rasa kembung.',
  },
  {
    q: 'Bagaimana jika saya lupa PIN 4 angka?',
    a: 'Karena PIN disimpan langsung di perangkat tanpa dikirim ke server, satu-satunya cara membukanya kembali adalah mengatur ulang data lokal. Pastikan kamu menyimpan cadangan berkala.',
  },
  {
    q: 'Bagaimana cara menyinkronkan data ke perangkat lain?',
    a: 'Buka menu Profilku → Akun, lalu masuk dengan Google atau Apple. Catatan siklusmu akan otomatis tersinkron secara aman ke akunmu.',
  },
  {
    q: 'Bagaimana cara menghapus semua data saya?',
    a: 'Kamu bisa menghapus seluruh catatan lokal langsung dari Pengaturan → Profil & penyimpanan → Hapus semua data.',
  },
];

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

export function usePWAInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & {standalone?: boolean}).standalone === true;
    if (standalone) setInstalled(true);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const isIOS =
    typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const {outcome} = await deferred.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setDeferred(null);
  };

  return {isInstallable: Boolean(deferred), installed, isIOS, install};
}

function SectionHeading({children}: {children: React.ReactNode}) {
  return (
    <BText title variant="subheadline" weight={700} color={C.ink} style={{display: 'block', marginTop: 12, marginBottom: 4}}>
      {children}
    </BText>
  );
}

function BodyText({children}: {children: React.ReactNode}) {
  return (
    <BText variant="footnote" color={C.soft} style={{display: 'block', lineHeight: 1.6}}>
      {children}
    </BText>
  );
}

export function InfoPageModal({
  page,
  onSelectPage,
  onClose,
}: {
  page: InfoPageId;
  onSelectPage: (next: InfoPageId) => void;
  onClose: () => void;
}) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const pwa = usePWAInstall();

  const [open, setOpen] = useState(true);

  const meta = INFO_PAGE_META[page];
  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      onExitComplete={onClose}
      title={meta.label}
      description={meta.updated ? `Diperbarui ${meta.updated}` : undefined}
    >
          {/* Section navigation tabs */}
          <div
            role="tablist"
            aria-label="Pilih dokumen informasi"
            className="bk-scroll -mx-5 -mt-4 flex gap-1.5 overflow-x-auto px-5 py-3"
            style={{borderBottom: `1px solid ${C.line}`, backgroundColor: C.paper}}
          >
            {PAGE_ORDER.map((id) => {
              const active = id === page;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectPage(id)}
                  className="bk-press shrink-0 rounded-xl border-none px-3 py-1.5"
                  style={{
                    backgroundColor: active ? C.card : 'transparent',
                    color: active ? C.berry : C.soft,
                    fontWeight: active ? 700 : 600,
                    fontSize: 13,
                    boxShadow: active ? '0 1px 4px rgba(31, 29, 26, 0.08)' : 'none',
                  }}
                >
                  {INFO_PAGE_META[id].shortLabel}
                </button>
              );
            })}
          </div>

          {/* Scrollable content */}
          <div className="pt-4">
            {page === 'privacy' && (
              <div>
                <BodyText>
                  Tide menghormati privasi data kesehatan pribadimu. Berikut ringkasan jelas mengenai data apa yang disimpan dan bagaimana kamu mengendalikannya.
                </BodyText>
                <SectionHeading>1. Penyimpanan Lokal Utama</SectionHeading>
                <BodyText>
                  Catatan siklus, suasana hati, gejala, tidur, energi, nyeri, dan air minum secara bawaan tersimpan langsung di penyimpanan lokal perangkatmu. Kamu dapat menggunakan Tide tanpa membuat akun.
                </BodyText>
                <SectionHeading>2. Sinkronisasi Akun (Opsional)</SectionHeading>
                <BodyText>
                  Jika kamu memilih masuk dengan Google atau Apple, data profil dan catatan siklusmu dapat disinkronkan melalui layanan cloud agar aman saat berganti perangkat.
                </BodyText>
                <SectionHeading>3. Obrolan Binar AI</SectionHeading>
                <BodyText>
                  Saat kamu mengirim pesan ke Binar, ringkasan konteks yang relevan diproses melalui rute server aman untuk memberikan tanggapan dan pencatatan otomatis. Foto yang kamu lampirkan dikirim ke layanan AI untuk dibaca dan tidak disimpan di server Tide. Data kesehatan di Profil hanya disertakan bila kamu mengizinkannya. Tide tidak menjual data pribadimu untuk iklan.
                </BodyText>
                <SectionHeading>4. Kendali & Penghapusan Data</SectionHeading>
                <BodyText>
                  Kamu bebas mengunci layar dengan PIN 4 angka, mengekspor seluruh data dalam format JSON, atau menghapus seluruh catatan kapan saja melalui menu Pengaturan.
                </BodyText>
                <SectionHeading>5. Kontak Privasi</SectionHeading>
                <BodyText>
                  Untuk pertanyaan mengenai privasi data, hubungi kami di halo@tideapp.id.
                </BodyText>
              </div>
            )}

            {page === 'terms' && (
              <div>
                <BodyText>
                  Dengan menggunakan Tide, kamu menyetujui ketentuan penggunaan berikut agar aplikasi tetap nyaman dan aman untuk semua pengguna.
                </BodyText>
                <SectionHeading>1. Penggunaan Pribadi</SectionHeading>
                <BodyText>
                  Tide ditujukan untuk pencatatan kesehatan harian secara pribadi. Kamu bertanggung jawab menjaga kerahasiaan perangkat, PIN aplikasi, serta akun yang terhubung.
                </BodyText>
                <SectionHeading>2. Etika Komunitas</SectionHeading>
                <BodyText>
                  Saat berinteraksi di fitur Komunitas, mohon gunakan bahasa yang sopan, saling mendukung, serta tidak membagikan informasi pribadi sensitif milik orang lain atau saran medis yang menyesatkan.
                </BodyText>
                <SectionHeading>3. Akurasi & Ketersediaan Layanan</SectionHeading>
                <BodyText>
                  Fitur prediksi siklus dan hidrasi dibuat berdasarkan data yang kamu masukkan. Kami terus merawat layanan sebaik mungkin, namun kami menyarankan untuk menyimpan cadangan berkala.
                </BodyText>
                <SectionHeading>4. Pembaruan Ketentuan</SectionHeading>
                <BodyText>
                  Ketentuan ini dapat diperbarui seiring penambahan fitur baru. Tanggal pembaruan selalu tertera di bagian atas halaman ini.
                </BodyText>
              </div>
            )}

            {page === 'medical' && (
              <div>
                <div
                  className="mb-3 rounded-2xl p-4"
                  style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                >
                  <BText variant="footnote" weight={700} color={C.ink} style={{display: 'block', lineHeight: 1.5}}>
                    Tide bukan alat medis, bukan alat kontrasepsi, dan bukan pengganti pemeriksaan atau diagnosis dokter.
                  </BText>
                </div>
                <SectionHeading>Perkiraan Siklus & Ovulasi</SectionHeading>
                <BodyText>
                  Tanggal haid berikutnya, masa subur, dan ovulasi dihitung dari rata-rata riwayat yang kamu catat. Siklus setiap orang dapat berubah akibat stres, tidur, aktivitas, obat, maupun kondisi kesehatan.
                </BodyText>
                <SectionHeading>Rekomendasi Air Minum</SectionHeading>
                <BodyText>
                  Target hidrasi harian merupakan panduan umum gaya hidup sehat. Jika kamu memiliki kondisi medis tertentu seperti gangguan ginjal atau jantung, ikuti anjuran dokter mengenai batas cairan harian.
                </BodyText>
                <SectionHeading>Kapan Perlu Berkonsultasi</SectionHeading>
                <BodyText>
                  Segera konsultasikan ke tenaga kesehatan apabila siklus terus-menerus di luar 21–35 hari, perdarahan berlangsung lebih dari 7 hari, nyeri sangat berat, atau muncul gejala yang mengkhawatirkan.
                </BodyText>
              </div>
            )}

            {page === 'help' && (
              <div className="space-y-3">
                <BodyText>
                  Temukan jawaban singkat untuk pertanyaan yang paling sering diajukan tentang Tide.
                </BodyText>
                <div className="space-y-2 pt-1">
                  {FAQ_ITEMS.map((item, idx) => {
                    const expanded = openFaq === idx;
                    return (
                      <div
                        key={item.q}
                        className="overflow-hidden rounded-2xl"
                        style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                      >
                        <button
                          type="button"
                          aria-expanded={expanded}
                          onClick={() => setOpenFaq(expanded ? null : idx)}
                          className="bk-press flex w-full items-center justify-between gap-3 border-none bg-transparent px-4 py-3 text-left"
                        >
                          <BText variant="footnote" weight={700} color={C.ink}>
                            {item.q}
                          </BText>
                          <ChevronDown
                            size={16}
                            color={C.soft}
                            className="shrink-0"
                            style={{
                              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                              transition: 'transform 200ms ease',
                            }}
                          />
                        </button>
                        {expanded && (
                          <div className="px-4 pb-3">
                            <BText variant="footnote" color={C.soft} style={{lineHeight: 1.55}}>
                              {item.a}
                            </BText>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div
                  className="mt-4 flex items-center gap-3 rounded-2xl p-4"
                  style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                >
                  <Mail size={18} color={C.soft} className="shrink-0" />
                  <div className="min-w-0">
                    <BText variant="footnote" weight={700} color={C.ink} style={{display: 'block'}}>
                      Masih butuh bantuan?
                    </BText>
                    <BText variant="caption1" color={C.soft}>
                      Kirim email ke{' '}
                      <a href="mailto:halo@tideapp.id" style={{color: C.ink, fontWeight: 600, textDecoration: 'underline', textUnderlineOffset: 3}}>
                        halo@tideapp.id
                      </a>
                    </BText>
                  </div>
                </div>
              </div>
            )}

            {page === 'about' && (
              <div className="flex flex-col items-center gap-4 text-center">
                <span
                  aria-label="tide"
                  className="font-display text-display font-extrabold leading-none tracking-[-0.03em] select-none"
                  style={{color: C.berry}}
                >
                  tide
                </span>
                <div>
                  <BText variant="caption1" weight={600} color={C.soft} style={{display: 'block', marginTop: 2}}>
                    Versi 1.0.0 · Teman siklus & hidrasi harian
                  </BText>
                </div>
                <BText variant="footnote" color={C.soft} style={{maxWidth: 400, lineHeight: 1.6}}>
                  Dirancang dengan tenang dan lembut agar kamu dapat memahami ritme tubuhmu sendiri tanpa terasa rumit atau mengganggu.
                </BText>

                <div
                  className="grid w-full grid-cols-3 gap-2 pt-3"
                  style={{borderTop: `1px solid ${C.line}`}}
                >
                  {[
                    {title: 'Lokal-first', desc: 'Tetap jalan offline'},
                    {title: 'Maskot pink', desc: 'Tenang & bersahabat'},
                    {title: 'Privasi utama', desc: 'Kendali penuh di tanganmu'},
                  ].map((item) => (
                    <div key={item.title} className="px-1">
                      <BText variant="caption1" weight={700} color={C.ink} style={{display: 'block'}}>
                        {item.title}
                      </BText>
                      <BText variant="caption2" color={C.soft} style={{display: 'block', marginTop: 2}}>
                        {item.desc}
                      </BText>
                    </div>
                  ))}
                </div>

                {pwa.isInstallable && !pwa.installed && (
                  <Button
                    label="Pasang aplikasi Tide"
                    fill={C.berry}
                    color={C.onBerry}
                    onPress={() => void pwa.install()}
                    style={{width: '100%', maxWidth: 280, marginTop: 4}}
                  />
                )}
                {!pwa.isInstallable && !pwa.installed && pwa.isIOS && (
                  <div
                    className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left"
                    style={{backgroundColor: C.paper, border: `1px solid ${C.line}`}}
                  >
                    <Download size={17} color={C.soft} className="shrink-0" />
                    <BText variant="caption1" color={C.soft} style={{lineHeight: 1.45}}>
                      Di Safari iOS, ketuk tombol Bagikan lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                    </BText>
                  </div>
                )}
                {pwa.installed && (
                  <BText variant="caption1" weight={600} color={C.leaf}>
                    Tide sudah terpasang di perangkat ini.
                  </BText>
                )}

                <BText variant="caption1" color={C.soft} style={{marginTop: 6}}>
                  © 2026 Tide · halo@tideapp.id
                </BText>
              </div>
            )}
          </div>
    </Sheet>
  );
}
