# Tide Mobile (Expo / React Native)

Aplikasi pendamping HP untuk **Tide** dengan fitur, tampilan pastel buku catatan, sinkronisasi Firebase Firestore & Firebase Auth, serta asisten AI Luna / Analisis Pola / Cek Fakta Komunitas berbasis Groq API (via server Express di root project).

## Menjalankan

1. Pastikan server utama project sudah berjalan di port `3000` dengan `GROQ_API_KEY` terkonfigurasi.
2. Di folder `tide/`, pasang dependensi dan jalankan Expo:

```bash
npm install
npx expo start
```

Atur `EXPO_PUBLIC_WEB_URL` ke alamat Tide versi web yang sudah online agar "Bagikan profil" mengirim tautan, bukan hanya ID.

Atur `EXPO_PUBLIC_API_URL` jika menjalankan di perangkat fisik agar mengarah ke alamat server (mis. `http://192.168.1.x:3000`).
