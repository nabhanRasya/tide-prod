import {CONTACT_EMAIL} from './config';
import type {Locale, WaitlistPlatform} from './submissions';

export const LOCALE_STORAGE_KEY = 'tide_locale';

export function getInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'id';
  const param = new URLSearchParams(window.location.search).get('lang');
  if (param === 'en' || param === 'id') return param;
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'en' || saved === 'id') return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return 'id';
}

export function persistLocale(locale: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access restrictions
    }
  }
}

export interface TranslationContent {
  metaTitle: string;
  metaDescription: string;
  navAria: string;
  brandAria: string;
  menuAria: string;
  languageLabel: string;
  nav: readonly (readonly [string, string])[];
  navCta: string;
  hero: {
    title: string;
    subtitle: string;
    cta: string;
    note: string;
    phoneHomeAlt: string;
    phoneChatAlt: string;
  };
  meet: {
    tag: string;
    parts: readonly [string, string, string, string];
    phases: readonly (readonly ['haid' | 'folikular' | 'subur' | 'luteal', string, string])[];
    note: string;
  };
  features: {
    tag: string;
    title: string;
    sub: string;
    screenshotPrefix: string;
    items: readonly {title: string; text: string}[];
  };
  how: {
    tag: string;
    title: string;
    sub: string;
    phoneAlt: string;
    steps: readonly {title: string; text: string}[];
  };
  extras: {
    tag: string;
    title: string;
    sub: string;
    items: readonly (readonly [string, string])[];
  };
  privacy: {
    tag: string;
    title: string;
    sub: string;
    items: readonly (readonly [string, string])[];
    link: string;
  };
  faq: {
    tag: string;
    title: string;
    sub: string;
    contactLead: string;
    contactLink: string;
    items: readonly (readonly [string, string])[];
  };
  closing: {
    tag: string;
    title: string;
    sub: string;
    cta: string;
  };
  footer: {
    tagline: string;
    navAria: string;
    newsletterLabel: string;
    newsletterSub: string;
    newsletterPlaceholder: string;
    newsletterSubmitAria: string;
    newsletterSending: string;
    newsletterSuccess: string;
    newsletterInvalid: string;
    newsletterQuota: string;
    newsletterError: string;
    columns: readonly [string, readonly (readonly [string, string])[]][];
    getApp: string;
    openAppLabel: string;
    storeWaitlistNote: string;
    storeDownloadNote: string;
    disclaimer: string;
    backToTop: string;
  };
  waitlist: {
    closeAria: string;
    badge: string;
    title: string;
    sub: string;
    openWebTitle: string;
    openWebNote: string;
    dividerWaitlist: string;
    platformGroupAria: string;
    platforms: Record<WaitlistPlatform, {title: string; note: string}>;
    emailLabel: string;
    emailPlaceholder: string;
    submit: string;
    submitting: string;
    privacyHint: string;
    invalidEmail: string;
    quotaError: string;
    genericError: string;
    successTitle: string;
    successLead: string;
    successPlatformPrefix: string;
    done: string;
    registerAnother: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationContent> = {
  id: {
    metaTitle: 'Tide — Tracker Siklus Haid, Mood & Hidrasi Harian',
    metaDescription: 'Catat siklus haid, prediksi masa subur, suasana hati, tidur, dan hidrasi harian secara privat bersama Luna. Gratis dan langsung pakai tanpa akun.',
    navAria: 'Utama',
    brandAria: 'Tide — beranda',
    menuAria: 'Menu',
    languageLabel: 'Bahasa',
    nav: [
      ['Beranda', '#atas'],
      ['Fitur', '#fitur'],
      ['Cara kerja', '#cara'],
      ['Privasi', '#privasi'],
      ['FAQ', '#faq'],
    ],
    navCta: 'Coba Tide',
    hero: {
      title: 'Rasa lebih ringan, kenali tubuhmu lebih baik',
      subtitle: 'Pendamping lembut untuk mencatat siklus, memahami suasana hati, dan merawat diri setiap hari.',
      cta: 'Mulai mencatat',
      note: 'Bisa langsung dipakai tanpa membuat akun.',
      phoneHomeAlt: 'Layar Beranda Tide',
      phoneChatAlt: 'Layar Luna di Tide',
    },
    meet: {
      tag: 'Kenalan dengan Tide',
      parts: [
        'Tide memadukan catatan siklus',
        'dan teman curhat',
        'untuk membantumu memahami diri dan merawat tubuh',
        'kapan saja.',
      ],
      phases: [
        ['haid', 'Haid', 'Waktunya istirahat dan dengarkan tubuhmu.'],
        ['folikular', 'Folikular', 'Energi biasanya mulai naik lagi.'],
        ['subur', 'Subur', 'Sekitar ovulasi, peluang hamil paling tinggi.'],
        ['luteal', 'Luteal', 'PMS bisa muncul. Pelan-pelan saja.'],
      ],
      note: 'Gambaran umum, tiap tubuh bisa berbeda.',
    },
    features: {
      tag: 'Fitur',
      title: 'Semua yang kamu butuhkan untuk merawat diri',
      sub: 'Alat sederhana untuk keseharianmu, dari memahami siklus sampai membangun kebiasaan baik.',
      screenshotPrefix: 'Cuplikan layar',
      items: [
        {title: 'Prediksi Siklus', text: 'Lihat haid, masa subur, dan ovulasi dari riwayat yang kamu catat.'},
        {title: 'Teman Curhat Luna', text: 'Cerita atau bertanya kepada Luna kapan pun kamu perlu.'},
        {title: 'Riwayat & Pola', text: 'Pantau panjang siklus, lama haid, dan keluhan tersering.'},
        {title: 'Konek ke AI Mana Pun', text: 'Sambungkan Tide ke asisten AI pilihanmu lewat plugin atau konektor.'},
        {title: 'Komunitas', text: 'Berbagi cerita dan tips, bisa juga secara anonim.'},
      ],
    },
    how: {
      tag: 'Cara kerja',
      title: 'Langkah sederhana untuk lebih kenal dirimu',
      sub: 'Mulai dalam beberapa langkah dan biarkan Tide menemani perjalananmu.',
      phoneAlt: 'Layar Beranda Tide',
      steps: [
        {title: 'Isi Namamu', text: 'Langsung mulai, tanpa harus membuat akun.'},
        {title: 'Tandai Haid Terakhir', text: 'Jadi dasar perkiraan siklusmu berikutnya.'},
        {title: 'Ngobrol dengan Luna', text: 'Ceritakan harimu dan dapatkan teman bicara.'},
        {title: 'Pantau Perkembangan', text: 'Catat rutin dan lihat polamu dari waktu ke waktu.'},
      ],
    },
    extras: {
      tag: 'Lainnya',
      title: 'Lebih dari sekadar kalender',
      sub: 'Hal kecil di aplikasi yang membuat mencatat terasa ringan.',
      items: [
        ['Catatan Harian', 'Catat mood, kondisi tubuh, keluhan, dan jurnal di satu tempat.'],
        ['Stiker & Pencapaian', 'Kumpulkan stiker lucu sambil membangun kebiasaan mencatat.'],
        ['Nyaman & Privat', 'Pilih mode gelap dan kunci catatanmu dengan PIN.'],
      ],
    },
    privacy: {
      tag: 'Privasi',
      title: 'Catatanmu, kendalimu',
      sub: 'Hal yang perlu kamu tahu sebelum mulai mencatat.',
      items: [
        ['Tanpa akun', 'Kamu bisa langsung mencatat hanya dengan mengisi nama.'],
        ['Tersimpan di perangkat', 'Ini pengaturan bawaan. Sinkron akun bersifat opsional.'],
        ['Kunci PIN', 'Lindungi catatanmu dengan empat angka.'],
        ['Bukan alat medis', 'Prediksi hanyalah perkiraan, bukan diagnosis atau kontrasepsi.'],
      ],
      link: 'Baca kebijakan privasi',
    },
    faq: {
      tag: 'FAQ',
      title: 'Semua yang perlu kamu tahu',
      sub: 'Jawaban singkat sebelum kamu memulai bersama Tide.',
      contactLead: 'Masih ada pertanyaan?',
      contactLink: 'Hubungi kami',
      items: [
        ['Apa itu Tide?', 'Tide adalah pencatat siklus dan suasana hati harian, dengan Luna sebagai teman curhat.'],
        ['Apakah data pribadi saya aman?', 'Secara bawaan catatanmu disimpan di perangkat dan bisa dikunci dengan PIN. Sinkron akun bersifat opsional. Saat kamu mengirim pesan ke Luna, ringkasan konteks yang relevan diproses di server.'],
        ['Apakah Tide bisa menggantikan dokter?', 'Tidak. Tide bukan alat medis, bukan alat kontrasepsi, dan bukan pengganti pemeriksaan atau diagnosis dokter.'],
        ['Data apa yang dibagikan lewat konektor AI?', 'Hanya data yang kamu izinkan saat menghubungkan. Penyedia AI yang kamu pilih memprosesnya sesuai kebijakan mereka. Kamu bisa memutus sambungan lewat Pengaturan.'],
        ['Apakah harus membuat akun?', 'Tidak untuk mencatat. Akun Google atau Apple dipakai untuk sinkron antar perangkat dan diminta saat mengirim utas di Komunitas.'],
        ['Bagaimana cara memulai?', 'Buka Tide, isi namamu, lalu tandai tanggal haid terakhir.'],
      ],
    },
    closing: {
      tag: 'Gabung dengan Tide',
      title: 'Mulai perjalanan mengenal dirimu hari ini',
      sub: 'Pahami ritmemu, temukan keseimbangan, dan tumbuh pelan-pelan.',
      cta: 'Buka Tide',
    },
    footer: {
      tagline: 'Menemanimu memahami siklus dan membangun kebiasaan yang lebih sehat.',
      navAria: 'Kaki halaman',
      newsletterLabel: 'Berlangganan kabar Tide',
      newsletterSub: 'Tips merawat diri dan pembaruan aplikasi lewat email.',
      newsletterPlaceholder: 'Alamat email kamu',
      newsletterSubmitAria: 'Berlangganan',
      newsletterSending: 'Mengirim…',
      newsletterSuccess: 'Terima kasih, kamu sudah terdaftar untuk menerima kabar Tide.',
      newsletterInvalid: 'Masukkan alamat email yang valid.',
      newsletterQuota: 'Kuota harian penuh. Coba lagi besok.',
      newsletterError: 'Belum berhasil mengirim. Coba lagi sebentar lagi.',
      columns: [
        ['Produk', [['Fitur', '#fitur'], ['Cara kerja', '#cara'], ['Lainnya', '#lainnya'], ['Gabung waitlist', '__waitlist__']]],
        ['Tentang', [['Kenalan', '#tentang'], ['Catatanmu, kendalimu', '#privasi']]],
        ['Bantuan', [['FAQ', '#faq'], ['Hubungi kami', `mailto:${CONTACT_EMAIL}`]]],
        ['Legal', [['Privasi', '/privasi.html'], ['Ketentuan', '/ketentuan.html']]],
      ],
      getApp: 'Dapatkan aplikasi',
      openAppLabel: 'Buka aplikasi',
      storeWaitlistNote: 'Daftar tunggu',
      storeDownloadNote: 'Download di',
      disclaimer: 'Bukan alat medis atau alat kontrasepsi.',
      backToTop: 'Ke atas',
    },
    waitlist: {
      closeAria: 'Tutup',
      badge: 'Peluncuran Segera',
      title: 'Gabung daftar tunggu Tide',
      sub: 'Pilih toko aplikasi pilihanmu dan dapatkan kabar pertama saat Tide tersedia.',
      openWebTitle: 'Masuk dengan web',
      openWebNote: 'Lanjut ke onboarding Tide di browser',
      dividerWaitlist: 'Atau daftar kabar aplikasi ponsel',
      platformGroupAria: 'Pilih platform toko aplikasi',
      platforms: {
        ios: {title: 'App Store', note: 'iPhone & iPad'},
        android: {title: 'Google Play', note: 'Perangkat Android'},
        both: {title: 'Keduanya', note: 'iOS & Android'},
      },
      emailLabel: 'Alamat email',
      emailPlaceholder: 'nama@email.com',
      submit: 'Daftar Waitlist',
      submitting: 'Menyimpan…',
      privacyHint: 'Kami hanya mengirim kabar peluncuran. Tanpa spam.',
      invalidEmail: 'Masukkan alamat email yang valid.',
      quotaError: 'Kuota pendaftaran harian penuh. Coba lagi besok.',
      genericError: 'Belum berhasil menyimpan pendaftaran. Coba lagi sebentar lagi.',
      successTitle: 'Kamu sudah masuk daftar tunggu!',
      successLead: 'Kami akan mengirim kabar ke',
      successPlatformPrefix: 'saat Tide meluncur di',
      done: 'Selesai',
      registerAnother: 'Daftarkan email lain',
    },
  },
  en: {
    metaTitle: 'Tide — Period Cycle, Mood & Daily Hydration Tracker',
    metaDescription: 'Track periods, fertile window, mood, sleep, and daily hydration privately with Luna. Free, gentle, and ready to use without creating an account.',
    navAria: 'Primary',
    brandAria: 'Tide — home',
    menuAria: 'Menu',
    languageLabel: 'Language',
    nav: [
      ['Home', '#atas'],
      ['Features', '#fitur'],
      ['How it works', '#cara'],
      ['Privacy', '#privasi'],
      ['FAQ', '#faq'],
    ],
    navCta: 'Try Tide',
    hero: {
      title: 'Feel lighter, understand your body better',
      subtitle: 'A gentle companion to log your cycle, reflect on your mood, and care for yourself every day.',
      cta: 'Start tracking',
      note: 'Ready to use right away without creating an account.',
      phoneHomeAlt: 'Tide Home Screen',
      phoneChatAlt: 'Tide Luna Chat Screen',
    },
    meet: {
      tag: 'Meet Tide',
      parts: [
        'Tide brings together cycle tracking',
        'and a thoughtful companion',
        'to help you understand yourself and care for your body',
        'anytime.',
      ],
      phases: [
        ['haid', 'Menstrual', 'Time to rest and listen closely to your body.'],
        ['folikular', 'Follicular', 'Energy usually starts lifting again.'],
        ['subur', 'Fertile', 'Around ovulation, when fertility peaks.'],
        ['luteal', 'Luteal', 'PMS may show up. Take things gently.'],
      ],
      note: 'General overview — every body has its own rhythm.',
    },
    features: {
      tag: 'Features',
      title: 'Everything you need to care for yourself',
      sub: 'Simple tools for your daily routine, from understanding your cycle to building healthy habits.',
      screenshotPrefix: 'Screenshot of',
      items: [
        {title: 'Cycle Predictions', text: 'See upcoming periods, fertile days, and ovulation from your logged history.'},
        {title: 'Luna Chat Companion', text: 'Share your thoughts or ask Luna questions whenever you need someone to listen.'},
        {title: 'History & Patterns', text: 'Follow cycle lengths, period duration, and recurring symptoms at a glance.'},
        {title: 'Connect Any AI', text: 'Link Tide with your preferred AI assistant through plugins or connectors.'},
        {title: 'Community', text: 'Exchange stories and gentle tips — anonymously whenever you prefer.'},
      ],
    },
    how: {
      tag: 'How it works',
      title: 'Simple steps to know yourself better',
      sub: 'Get started in moments and let Tide grow alongside your daily rhythm.',
      phoneAlt: 'Tide Home Screen',
      steps: [
        {title: 'Add Your Name', text: 'Jump straight in without creating an account.'},
        {title: 'Mark Your Last Period', text: 'Sets the baseline for your upcoming cycle estimates.'},
        {title: 'Talk with Luna', text: 'Share how your day feels with a calm companion.'},
        {title: 'Spot Your Patterns', text: 'Log consistently and watch your insights take shape.'},
      ],
    },
    extras: {
      tag: 'More inside',
      title: 'More than just a calendar',
      sub: 'Thoughtful touches inside Tide that make daily check-ins feel effortless.',
      items: [
        ['Daily Notes', 'Keep track of mood, physical feelings, symptoms, and journals in one place.'],
        ['Stickers & Milestones', 'Collect playful stickers as you build a steady tracking habit.'],
        ['Comfortable & Private', 'Switch to dark mode and protect your entries with a 4-digit PIN.'],
      ],
    },
    privacy: {
      tag: 'Privacy',
      title: 'Your notes, your control',
      sub: 'What you should know before you start logging.',
      items: [
        ['No account needed', 'Start logging right away just by adding your name.'],
        ['Stored on device', 'Local storage is the default. Account sync is always optional.'],
        ['PIN lock', 'Keep your personal entries behind a four-digit passcode.'],
        ['Not a medical tool', 'Predictions are estimates, never medical diagnoses or contraception.'],
      ],
      link: 'Read privacy policy',
    },
    faq: {
      tag: 'FAQ',
      title: 'Everything you might wonder',
      sub: 'Quick answers before you begin with Tide.',
      contactLead: 'Still have questions?',
      contactLink: 'Contact us',
      items: [
        ['What is Tide?', 'Tide is a daily cycle and mood tracker paired with Luna, a calm conversational companion.'],
        ['Is my personal data safe?', 'By default your notes stay on your device and can be locked with a PIN. Account sync is optional. When you message Luna, relevant context summaries are processed on our server to reply.'],
        ['Can Tide replace a doctor?', 'No. Tide is not a medical device, not contraception, and not a substitute for professional medical diagnosis or care.'],
        ['What data is shared via AI connectors?', 'Only the data you explicitly authorize when connecting. Your chosen AI provider processes it under their own policies, and you can disconnect anytime in Settings.'],
        ['Do I need an account?', 'Not for tracking. Google or Apple sign-in is only used for cross-device sync or posting threads in Community.'],
        ['How do I get started?', 'Open Tide, enter your name, and mark the start date of your last period.'],
      ],
    },
    closing: {
      tag: 'Join Tide',
      title: 'Start getting to know yourself today',
      sub: 'Understand your rhythm, find your balance, and grow at your own pace.',
      cta: 'Open Tide',
    },
    footer: {
      tagline: 'Helping you understand your cycle and nurture steadier daily habits.',
      navAria: 'Footer',
      newsletterLabel: 'Subscribe to Tide updates',
      newsletterSub: 'Self-care notes and release updates delivered by email.',
      newsletterPlaceholder: 'Your email address',
      newsletterSubmitAria: 'Subscribe',
      newsletterSending: 'Sending…',
      newsletterSuccess: "Thanks, you're subscribed to Tide updates.",
      newsletterInvalid: 'Please enter a valid email address.',
      newsletterQuota: 'Daily registration limit reached. Please try again tomorrow.',
      newsletterError: "Couldn't send right now. Please try again in a moment.",
      columns: [
        ['Product', [['Features', '#fitur'], ['How it works', '#cara'], ['More inside', '#lainnya'], ['Join waitlist', '__waitlist__']]],
        ['About', [['Meet Tide', '#tentang'], ['Your notes, your control', '#privasi']]],
        ['Support', [['FAQ', '#faq'], ['Contact us', `mailto:${CONTACT_EMAIL}`]]],
        ['Legal', [['Privacy', '/privasi.html'], ['Terms', '/ketentuan.html']]],
      ],
      getApp: 'Get the app',
      openAppLabel: 'Open app',
      storeWaitlistNote: 'Join waitlist',
      storeDownloadNote: 'Download on',
      disclaimer: 'Not a medical device or form of contraception.',
      backToTop: 'Back to top',
    },
    waitlist: {
      closeAria: 'Close',
      badge: 'Launching Soon',
      title: 'Join the Tide waitlist',
      sub: 'Pick your preferred store and be the first to know when Tide launches.',
      openWebTitle: 'Sign in on web',
      openWebNote: 'Continue to Tide onboarding in your browser',
      dividerWaitlist: 'Or join the mobile app waitlist',
      platformGroupAria: 'Select app store platform',
      platforms: {
        ios: {title: 'App Store', note: 'iPhone & iPad'},
        android: {title: 'Google Play', note: 'Android devices'},
        both: {title: 'Both stores', note: 'iOS & Android'},
      },
      emailLabel: 'Email address',
      emailPlaceholder: 'you@example.com',
      submit: 'Join Waitlist',
      submitting: 'Saving…',
      privacyHint: 'Launch updates only. Zero spam.',
      invalidEmail: 'Please enter a valid email address.',
      quotaError: 'Daily registration limit reached. Please try again tomorrow.',
      genericError: "Couldn't save your spot right now. Please try again shortly.",
      successTitle: "You're on the waitlist!",
      successLead: "We'll email",
      successPlatformPrefix: 'as soon as Tide launches on',
      done: 'Done',
      registerAnother: 'Register another email',
    },
  },
};

export function formatPlatformLabel(platform: WaitlistPlatform, locale: Locale): string {
  if (platform === 'ios') return 'App Store';
  if (platform === 'android') return 'Google Play';
  return locale === 'en' ? 'App Store & Google Play' : 'App Store & Google Play';
}
