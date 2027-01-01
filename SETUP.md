# Panduan Setup Lengkap Proyek Tide

Dokumen ini menjelaskan cara menyiapkan, menjalankan, menguji, dan membangun **Tide** untuk **Web (React + Vite + Express)** maupun **Mobile (Expo / React Native)** beserta konfigurasi **Firebase** dan **layanan AI**.

> **Catatan keamanan:** Jangan pernah menyimpan API key, token, atau rahasia produksi ke dalam repositori Git. Gunakan file `.env` lokal dan variabel environment pada lingkungan deployment.

---

## 1. Gambaran Arsitektur

- **Web Frontend**: React 19, Vite 8, TypeScript, Tailwind CSS v4, Motion, Recharts (`src/`).
- **Backend API**: Express 4 via `server.ts` (menjalankan Vite middleware saat `dev` dan melayani hasil build `dist/` saat produksi di port `3000`).
- **Mobile App**: Expo ~53, React Native 0.79, React Native SVG, AsyncStorage, SecureStore (`tide/`).
- **Database & Auth Bersama**: Firebase Authentication & Firestore (berbagi konfigurasi `firebase-applet-config.json` dan aturan keamanan `firestore.rules`).

---

## 2. Struktur Folder Utama

```text
.
├── package.json                 # Dependensi & script Web + Server
├── server.ts                    # Entry point Express + API AI + Vite middleware
├── vite.config.ts               # Konfigurasi build Vite
├── tsconfig.json                # Konfigurasi TypeScript
├── .env.example                 # Template environment variables server
├── groq-keys.example.json       # Template daftar multi API key Groq (auto-failover)
├── firebase-applet-config.json  # Konfigurasi proyek & database ID Firebase
├── firebase-blueprint.json      # Blueprint skema data Firestore
├── firestore.rules              # Aturan keamanan Firestore
├── CONNECTOR_SETUP.md           # Panduan lanjutan Konektor AI / MCP & OAuth
├── public/                      # Aset statis publik
├── src/                         # Kode sumber Web
│   ├── App.tsx                  # Shell utama aplikasi, routing & state
│   ├── components/              # Komponen UI (Onboarding, Auth, Curhat, Screens, dll.)
│   ├── lib/                     # Logika siklus, hidrasi, sync, Firebase, helper Groq, tes
│   └── server/                  # Backend helper, groqKeyPool, vision (Qwen), connector, tes
└── tide/                        # Kode sumber Mobile (Expo / React Native)
    ├── App.js                   # Entry point aplikasi mobile
    ├── app.json                 # Konfigurasi Expo (bundle ID, plugin native)
    ├── metro.config.js          # watchFolders mengarah ke root repositori
    ├── package.json             # Dependensi & script Expo
    └── src/                     # Layar & modul mobile (onboarding, screens, sync, dll.)
```

---

## 3. Prasyarat

- **Node.js** versi 20 LTS atau lebih baru (disarankan).
- **npm** (atau `bun` jika ingin memakai `bun.lock`).
- **Akun & proyek Firebase** dengan Firestore dan Authentication aktif.
- *(Opsional untuk Mobile)* **Android Studio** (Android Emulator) / **Xcode** (iOS Simulator) atau **Expo Go** / development build.

---

## 4. Setup & Menjalankan Web + Server

### 4.1 Install dependensi

Dari root proyek:

```bash
npm install
```

### 4.2 Siapkan file environment

Salin template `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu isi variabel yang dibutuhkan (lihat bagian **5. Environment Variables**).

### 4.3 Jalankan mode development

```bash
npm run dev
```

Server akan berjalan di `http://localhost:3000` (port dapat diubah melalui variabel `PORT`).

### 4.4 Script penting lainnya

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan Express (`server.ts`) + Vite middleware pada port 3000 |
| `npm run lint` | Pengecekan tipe TypeScript (`tsc --noEmit`) |
| `npm test` | Menjalankan seluruh unit test (`src/lib/*.test.ts` & `src/server/*.test.ts`) |
| `npm run build` | Build frontend produksi ke folder `dist/` |
| `npm start` | Menjalankan server produksi (`NODE_ENV=production tsx server.ts`) |
| `npm run preview` | Preview hasil build statis Vite pada port 3000 |

---

## 5. Environment Variables (`.env`)

Seluruh variabel di bawah tercantum di `.env.example` dan dibaca di sisi server (`server.ts`). **Jangan gunakan prefix `VITE_` untuk API key rahasia.**

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `PORT` | Tidak | Port HTTP server (default: `3000`). |
| `APP_URL` | Direkomendasikan | URL publik aplikasi (contoh: `https://domain-kamu.app`), dipakai untuk tautan/redirect Konektor AI & SEO. |
| `GROQ_API_KEY` | Untuk fitur AI | API key utama Groq (opsional jika sudah memakai `GROQ_API_KEYS` atau `groq-keys.json`). |
| `GROQ_API_KEYS` | Opsional | Daftar beberapa API key Groq dipisah koma/baris baru untuk auto-failover. |
| `GROQ_KEYS_FILE` | Opsional | Nama file JSON daftar API key di dalam root proyek (default: `groq-keys.json`). |
| `GROQ_BASE_URL` | Tidak | Base URL alternatif jika memakai endpoint kompatibel OpenAI lain (default: `https://api.groq.com/openai/v1`). |
| `GROQ_MODEL` | Tidak | Nama model teks utama (default: `openai/gpt-oss-120b`, fallback otomatis ditangani server). |
| `GROQ_VISION_MODEL` | Tidak | Model pembaca gambar Groq (default: `qwen/qwen3.8-27b`). |
| `GROQ_STT_MODEL` | Tidak | Model Speech-to-Text Groq untuk input suara Curhat (default: `whisper-large-v3-turbo`). |
| `TINYFISH_API_KEY` | Tidak | API key pencarian referensi tambahan bila diaktifkan. |
| `CONNECTOR_SECRET` | Untuk Konektor AI | Secret server untuk menandatangani token/state OAuth Konektor AI (lihat `CONNECTOR_SETUP.md`). |
| `CONNECTOR_REDIRECT_HOSTS` | Tidak | Daftar host redirect tambahan yang diizinkan untuk OAuth Konektor AI. |

### 5.1 Multi API Key Groq (Auto-Failover & Pilih Key Paling Penuh)

Server (`src/server/groqKeyPool.ts`) mendukung rotasi otomatis beberapa API key Groq untuk chat, analisis, komunitas, vision (`qwen/qwen3.8-27b`), dan STT (`whisper-large-v3-turbo`). Ketika satu key terkena limit (`429`) atau error autentikasi (`401`/`403`), server langsung berpindah ke key berikutnya, mencatat header sisa kuota & waktu reset, lalu memprioritaskan key yang sudah pulih dan paling penuh.

Sumber kunci dimuat dari (dan otomatis dideduplikasi):

1. **File JSON lokal** (direkomendasikan untuk pengembangan lokal):
   ```bash
   cp groq-keys.example.json groq-keys.json
   ```
   Lalu isi array `keys` dengan `{ "label": "akun-1", "key": "gsk_...", "enabled": true }` (atau array string `["gsk_...", ...]`). File `groq-keys.json` dan `*.keys.json` sudah masuk `.gitignore` sehingga tidak ikut ter-commit. Perubahan file dibaca otomatis tanpa restart.
2. **Environment variable `GROQ_API_KEYS`** (direkomendasikan untuk deploy produksi): isi beberapa key dipisah koma di panel Secrets/Environment hosting.
3. **Environment variable `GROQ_API_KEY`**: key tunggal standar.

> **Alternatif lebih aman untuk produksi:** Gunakan panel **Secrets / Environment Variables** hosting (Railway, Render, Fly.io, Vercel) atau **Secret Manager** (Google Cloud Secret Manager, Doppler, Infisical) dibandingkan menyimpan file JSON di server.

---

## 6. Endpoint API Backend (`server.ts`)

| Method | Path | Deskripsi |
| --- | --- | --- |
| `GET` | `/api/health` | Status server, ringkasan aman jumlah key aktif (`aiKeys`, tanpa nilai/prefix key), `aiModel`, `aiVisionModel`, dan `aiSttModel`. |
| `POST` | `/api/chat` | Obrolan Binar (maks. payload JSON `4mb` untuk lampiran foto, pembacaan gambar via Groq `qwen/qwen3.8-27b`). |
| `POST` | `/api/stt` | Transkripsi input suara Curhat via Groq `whisper-large-v3-turbo` (base64 audio data URL, validasi MIME, maks. `10 MB`). |
| `POST` | `/api/ai-insights` | Analisis ringkasan siklus & pola bulanan. |
| `POST` | `/api/community-ai` | Bantuan AI di fitur Komunitas (termasuk pembacaan gambar utas via `qwen/qwen3.8-27b`). |

Seluruh endpoint AI dilindungi rate limit (`aiRateLimit`). Pada **Web Curhat**, tombol mikrofon merekam audio via `MediaRecorder`, menampilkan waveform simetris & progres durasi (maks. 60 detik), lalu langsung mengirim hasil transkripsi ke Binar. Efek `ShineBorder` di kotak prompt aktif saat pesan sedang diproses (`busy` / transkripsi suara) dan otomatis hilang setelah balasan AI keluar. Untuk setup endpoint Konektor AI / MCP & OAuth, lihat `CONNECTOR_SETUP.md`.

> **Catatan Mobile (`tide/src/curhat.js`):** Versi mobile saat ini masih memakai `SpeechRecognition` bawaan browser untuk preview web; integrasi `expo-av` / unggah ke `/api/stt` dapat ditambahkan terpisah bila dibutuhkan di build native.

---

## 7. Setup Firebase (Web & Mobile)

Aplikasi Web dan Mobile memakai konfigurasi bersama dari root:

- `firebase-applet-config.json` — diimpor oleh Web (`src/lib/firebase.ts`) dan Mobile (`tide/src/config.js`).
- `firebase-blueprint.json` — referensi struktur koleksi & field Firestore.
- `firestore.rules` — aturan akses dan validasi data Firestore.

Langkah konfigurasi pada proyek Firebase baru:

1. Buat proyek Firebase dan aktifkan **Firestore Database**.
2. Aktifkan **Authentication** dengan metode yang digunakan:
   - Google Sign-In
   - Apple Sign-In *(jika diaktifkan pada web/iOS)*
   - Email/Password
3. Perbarui `firebase-applet-config.json` sesuai kredensial proyek Firebase kamu (pastikan `databaseId` sesuai).
4. Tambahkan domain lokal (`localhost`, `127.0.0.1`) dan domain produksi ke **Authorized domains** di Firebase Auth.
5. Deploy aturan keamanan `firestore.rules` ke Firestore database kamu:
   ```bash
   firebase deploy --only firestore:rules
   ```
   *(Pastikan Firebase CLI sudah login dan mengarah ke proyek/database yang tepat.)*

---

## 8. Setup & Menjalankan Mobile (`tide/`)

### 8.1 Install dependensi mobile

```bash
cd tide
npm install
```

> `tide/metro.config.js` mengatur `watchFolders` ke root repositori agar Mobile dapat membaca `firebase-applet-config.json` secara langsung.

### 8.2 Variabel environment mobile

Buat file `tide/.env` (opsional, untuk mengarahkan Mobile ke backend server yang berjalan):

```env
EXPO_PUBLIC_API_URL=http://127.0.0.1:3000
EXPO_PUBLIC_WEB_URL=https://domain-web-kamu.app
```

Catatan alamat backend (`EXPO_PUBLIC_API_URL`):
- **iOS Simulator / Expo Web**: `http://127.0.0.1:3000`
- **Android Emulator**: `http://10.0.2.2:3000`
- **Perangkat fisik (HP asli)**: gunakan IP LAN komputer kamu, contoh `http://192.168.1.10:3000`, atau URL server HTTPS yang sudah ter-deploy.

### 8.3 Menjalankan Expo

```bash
# Menu interaktif Expo
npm start

# Langsung ke platform tertentu
npm run android
npm run ios
npm run web
```

### 8.4 Catatan Build Native Firebase (iOS & Android)

Karena `tide/package.json` menggunakan `@react-native-firebase/app`, `@react-native-firebase/auth`, dan `@react-native-firebase/firestore` serta plugin di `tide/app.json`:

- Gunakan **Expo Development Build / Prebuild** (`npx expo prebuild` atau EAS Build) apabila ingin menjalankan modul native Firebase di perangkat Android/iOS.
- Letakkan file konfigurasi native dari Firebase Console sesuai `package` / `bundleIdentifier` (`app.tide.cycle`):
  - Android: `google-services.json`
  - iOS: `GoogleService-Info.plist`

---

## 9. Verifikasi Sebelum Deploy

Jalankan rangkaian pengecekan berikut dari root proyek:

```bash
npm run lint
npm test
npm run build
```

Untuk memastikan file JSX di folder mobile bebas error sintaks (dari root proyek):

```bash
node -e '
const fs = require("fs");
const esbuild = require("esbuild");
for (const f of ["tide/App.js", "tide/src/onboarding.js", "tide/src/screens.js", "tide/src/more.js", "tide/src/signin.js", "tide/src/doodles.js", "tide/src/icons.js"]) {
  esbuild.transformSync(fs.readFileSync(f, "utf8"), { loader: "jsx", sourcefile: f });
  console.log("OK:", f);
}
'
```

Setelah `npm start`, verifikasi kesehatan server:

```bash
curl http://127.0.0.1:3000/api/health
```

---

## 10. Troubleshooting Singkat

- **Port 3000 sudah digunakan**: Hentikan proses lama yang memakai port `3000`, atau ubah variabel `PORT` di `.env`.
- **Fitur AI mengembalikan error / tidak merespons**: Cek `GET /api/health` untuk memastikan `aiConfigured: true`, `aiKeys.healthyKeys > 0`, `aiVisionModel: "qwen/qwen3.8-27b"`, dan `aiSttModel: "whisper-large-v3-turbo"`. Pastikan minimal satu API key valid tersedia di `groq-keys.json`, `GROQ_API_KEYS`, atau `GROQ_API_KEY`.
- **Input suara gagal atau tidak terdengar**: Pastikan izin mikrofon aktif di browser dan gunakan HTTPS (atau `localhost` saat development). Rekaman minimal ~0,35 detik dan maksimal 60 detik (`10 MB`).
- **Mobile gagal menghubungi API backend**: Pastikan `EXPO_PUBLIC_API_URL` tidak memakai `127.0.0.1` saat diuji di Android Emulator (`10.0.2.2`) atau HP fisik (gunakan IP LAN / HTTPS).
- **Perubahan Web tidak langsung muncul**: Jalankan ulang `npm run dev` (atau build ulang dengan `npm run build && npm start` untuk mode produksi).
- **Login Firebase ditolak (`auth/unauthorized-domain`)**: Tambahkan domain aktif kamu ke **Authentication → Settings → Authorized domains** di Firebase Console.
- **Permission denied di Firestore**: Pastikan `firestore.rules` sudah di-deploy ke database yang sama dengan `firebase-applet-config.json`.
