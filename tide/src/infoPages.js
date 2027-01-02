import React, { useState } from 'react';
import { Modal, Pressable, SafeAreaView, ScrollView, View } from 'react-native';
import { Logo } from './doodles';
import { AppIcon } from './icons';
import { BText, C } from './theme';

export const INFO_PAGE_META = {
  privacy: { label: 'Kebijakan Privasi', shortLabel: 'Privasi', updated: 'Desember 2026' },
  terms: { label: 'Syarat & Ketentuan', shortLabel: 'Syarat', updated: 'Desember 2026' },
  medical: { label: 'Disclaimer Medis', shortLabel: 'Medis', updated: 'Desember 2026' },
  help: { label: 'Bantuan & FAQ', shortLabel: 'Bantuan' },
  about: { label: 'Tentang Tide', shortLabel: 'Tentang' },
};

const PAGE_ORDER = ['privacy', 'terms', 'medical', 'help', 'about'];

const FAQ_ITEMS = [
  {
    q: 'Apakah data siklus saya aman jika tidak masuk akun?',
    a: 'Ya. Secara bawaan semua catatan haid, mood, dan air minum disimpan langsung di penyimpanan lokal perangkatmu. Kamu dapat menyalin cadangan JSON kapan saja di Pengaturan.',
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

function SectionTitle({ children }) {
  return (
    <BText title variant="subheadline" weight={700} color={C.ink} style={{ marginTop: 12, marginBottom: 4 }}>
      {children}
    </BText>
  );
}

function BodyText({ children }) {
  return (
    <BText variant="footnote" color={C.soft} style={{ lineHeight: 21 }}>
      {children}
    </BText>
  );
}

export function InfoPageModal({ page, onSelectPage, onClose }) {
  const [openFaq, setOpenFaq] = useState(0);
  if (!page) return null;
  const meta = INFO_PAGE_META[page] || INFO_PAGE_META.about;

  return (
    <Modal visible={Boolean(page)} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: 'rgba(24, 18, 36, 0.42)',
          justifyContent: 'flex-end',
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            maxHeight: '86%',
            backgroundColor: C.card,
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderColor: C.line,
            overflow: 'hidden',
          }}
        >
          <SafeAreaView>
            {/* Header */}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 12,
                borderBottomWidth: 1,
                borderBottomColor: C.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <BText title variant="callout" weight={800}>{meta.label}</BText>
                {meta.updated && (
                  <BText variant="caption1" color={C.soft}>Diperbarui {meta.updated}</BText>
                )}
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Tutup halaman informasi"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  backgroundColor: C.paper,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppIcon name="x" size={18} color={C.ink} />
              </Pressable>
            </View>

            {/* Tab bar */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.paper }}
              contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 8, gap: 6 }}
            >
              {PAGE_ORDER.map((id) => {
                const active = id === page;
                return (
                  <Pressable
                    key={id}
                    onPress={() => onSelectPage(id)}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 12,
                      backgroundColor: active ? C.card : 'transparent',
                    }}
                  >
                    <BText variant="caption1" weight={active ? 700 : 600} color={active ? C.berry : C.soft}>
                      {INFO_PAGE_META[id].shortLabel}
                    </BText>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Body */}
            <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32 }}>
              {page === 'privacy' && (
                <View>
                  <BodyText>
                    Tide menghormati privasi data kesehatan pribadimu. Berikut ringkasan jelas mengenai data apa yang disimpan dan bagaimana kamu mengendalikannya.
                  </BodyText>
                  <SectionTitle>1. Penyimpanan Lokal Utama</SectionTitle>
                  <BodyText>
                    Catatan siklus, suasana hati, gejala, tidur, energi, nyeri, dan air minum secara bawaan tersimpan langsung di penyimpanan lokal perangkatmu. Kamu dapat menggunakan Tide tanpa membuat akun.
                  </BodyText>
                  <SectionTitle>2. Sinkronisasi Akun (Opsional)</SectionTitle>
                  <BodyText>
                    Jika kamu memilih masuk dengan Google atau Apple, data profil dan catatan siklusmu dapat disinkronkan melalui layanan cloud agar aman saat berganti perangkat.
                  </BodyText>
                  <SectionTitle>3. Obrolan Binar AI</SectionTitle>
                  <BodyText>
                    Saat kamu mengirim pesan ke Binar, ringkasan konteks yang relevan diproses melalui rute server aman untuk memberikan tanggapan dan pencatatan otomatis. Tide tidak menjual data pribadimu untuk iklan.
                  </BodyText>
                  <SectionTitle>4. Kendali & Penghapusan Data</SectionTitle>
                  <BodyText>
                    Kamu bebas mengunci layar dengan PIN 4 angka, mengekspor seluruh data dalam format JSON, atau menghapus seluruh catatan kapan saja melalui menu Pengaturan.
                  </BodyText>
                  <SectionTitle>5. Kontak Privasi</SectionTitle>
                  <BodyText>Untuk pertanyaan mengenai privasi data, hubungi kami di halo@tideapp.id.</BodyText>
                </View>
              )}

              {page === 'terms' && (
                <View>
                  <BodyText>
                    Dengan menggunakan Tide, kamu menyetujui ketentuan penggunaan berikut agar aplikasi tetap nyaman dan aman untuk semua pengguna.
                  </BodyText>
                  <SectionTitle>1. Penggunaan Pribadi</SectionTitle>
                  <BodyText>
                    Tide ditujukan untuk pencatatan kesehatan harian secara pribadi. Kamu bertanggung jawab menjaga kerahasiaan perangkat, PIN aplikasi, serta akun yang terhubung.
                  </BodyText>
                  <SectionTitle>2. Etika Komunitas</SectionTitle>
                  <BodyText>
                    Saat berinteraksi di fitur Komunitas, mohon gunakan bahasa yang sopan, saling mendukung, serta tidak membagikan informasi pribadi sensitif milik orang lain atau saran medis yang menyesatkan.
                  </BodyText>
                  <SectionTitle>3. Akurasi & Ketersediaan Layanan</SectionTitle>
                  <BodyText>
                    Fitur prediksi siklus dan hidrasi dibuat berdasarkan data yang kamu masukkan. Kami terus merawat layanan sebaik mungkin, namun kami menyarankan untuk menyimpan cadangan berkala.
                  </BodyText>
                  <SectionTitle>4. Pembaruan Ketentuan</SectionTitle>
                  <BodyText>
                    Ketentuan ini dapat diperbarui seiring penambahan fitur baru. Tanggal pembaruan selalu tertera di bagian atas halaman ini.
                  </BodyText>
                </View>
              )}

              {page === 'medical' && (
                <View>
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 16,
                      backgroundColor: C.paper,
                      borderWidth: 1,
                      borderColor: C.line,
                      marginBottom: 8,
                    }}
                  >
                    <BText variant="footnote" weight={700} color={C.ink} style={{ lineHeight: 20 }}>
                      Tide bukan alat medis, bukan alat kontrasepsi, dan bukan pengganti pemeriksaan atau diagnosis dokter.
                    </BText>
                  </View>
                  <SectionTitle>Perkiraan Siklus & Ovulasi</SectionTitle>
                  <BodyText>
                    Tanggal haid berikutnya, masa subur, dan ovulasi dihitung dari rata-rata riwayat yang kamu catat. Siklus setiap orang dapat berubah akibat stres, tidur, aktivitas, obat, maupun kondisi kesehatan.
                  </BodyText>
                  <SectionTitle>Rekomendasi Air Minum</SectionTitle>
                  <BodyText>
                    Target hidrasi harian merupakan panduan umum gaya hidup sehat. Jika kamu memiliki kondisi medis tertentu seperti gangguan ginjal atau jantung, ikuti anjuran dokter mengenai batas cairan harian.
                  </BodyText>
                  <SectionTitle>Kapan Perlu Berkonsultasi</SectionTitle>
                  <BodyText>
                    Segera konsultasikan ke tenaga kesehatan apabila siklus terus-menerus di luar 21–35 hari, perdarahan berlangsung lebih dari 7 hari, nyeri sangat berat, atau muncul gejala yang mengkhawatirkan.
                  </BodyText>
                </View>
              )}

              {page === 'help' && (
                <View style={{ gap: 8 }}>
                  <BodyText>Temukan jawaban singkat untuk pertanyaan yang paling sering diajukan tentang Tide.</BodyText>
                  {FAQ_ITEMS.map((item, idx) => {
                    const expanded = openFaq === idx;
                    return (
                      <View
                        key={item.q}
                        style={{
                          borderRadius: 16,
                          backgroundColor: C.paper,
                          borderWidth: 1,
                          borderColor: C.line,
                          overflow: 'hidden',
                        }}
                      >
                        <Pressable
                          onPress={() => setOpenFaq(expanded ? -1 : idx)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingHorizontal: 12,
                            paddingVertical: 12,
                            gap: 12,
                          }}
                        >
                          <BText variant="footnote" weight={700} color={C.ink} style={{ flex: 1 }}>
                            {item.q}
                          </BText>
                          <AppIcon name={expanded ? 'chevron-up' : 'chevron-down'} size={15} color={C.soft} />
                        </Pressable>
                        {expanded && (
                          <View style={{ paddingHorizontal: 12, paddingBottom: 12 }}>
                            <BText variant="footnote" color={C.soft} style={{ lineHeight: 20 }}>
                              {item.a}
                            </BText>
                          </View>
                        )}
                      </View>
                    );
                  })}
                  <View
                    style={{
                      marginTop: 6,
                      padding: 12,
                      borderRadius: 16,
                      backgroundColor: C.paper,
                      borderWidth: 1,
                      borderColor: C.line,
                    }}
                  >
                    <BText variant="footnote" weight={700} color={C.ink}>Masih butuh bantuan?</BText>
                    <BText variant="caption1" color={C.berry} weight={700} style={{ marginTop: 2 }}>
                      halo@tideapp.id
                    </BText>
                  </View>
                </View>
              )}

              {page === 'about' && (
                <View style={{ alignItems: 'center', gap: 12, paddingTop: 8 }}>
                  <Logo size={72} />
                  <View style={{ alignItems: 'center' }}>
                    <BText title variant="title3" weight={800}>Tide</BText>
                    <BText variant="caption1" weight={600} color={C.soft} style={{ marginTop: 2 }}>
                      Versi 1.0.0 · Teman siklus & hidrasi harian
                    </BText>
                  </View>
                  <BText variant="footnote" color={C.soft} style={{ textAlign: 'center', lineHeight: 21, maxWidth: 320 }}>
                    Dirancang dengan tenang dan lembut agar kamu dapat memahami ritme tubuhmu sendiri tanpa terasa rumit atau mengganggu.
                  </BText>
                  <View style={{ width: '100%', flexDirection: 'row', gap: 6, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line }}>
                    {[
                      { t: 'Lokal-first', d: 'Tetap jalan offline' },
                      { t: 'Maskot pink', d: 'Tenang & bersahabat' },
                      { t: 'Privasi utama', d: 'Kendali penuh di tanganmu' },
                    ].map((it) => (
                      <View key={it.t} style={{ flex: 1, alignItems: 'center' }}>
                        <BText variant="caption1" weight={700}>{it.t}</BText>
                        <BText variant="caption2" color={C.soft} style={{ marginTop: 2 }}>{it.d}</BText>
                      </View>
                    ))}
                  </View>
                  <BText variant="caption1" color={C.soft} style={{ marginTop: 8 }}>
                    © 2026 Tide · halo@tideapp.id
                  </BText>
                </View>
              )}
            </ScrollView>
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
