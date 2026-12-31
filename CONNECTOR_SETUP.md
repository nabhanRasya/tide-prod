# Konektor AI: setup

Pengguna menempel satu URL (`https://DOMAIN/api/mcp`) di aplikasi AI, masuk dengan akun Tide,
lalu menekan **Izinkan**. Tidak ada kode atau token yang perlu disalin.

## 1. Environment variable server

| Nama | Wajib | Isi |
| --- | --- | --- |
| `CONNECTOR_SECRET` | Ya | `openssl rand -base64 48`. Simpan sebagai secret; jangan di-commit. Menggantinya memutus semua sambungan. |
| `APP_URL` | Ya | Alamat publik HTTPS, mis. `https://tide.id` (tanpa path). |
| `CONNECTOR_REDIRECT_HOSTS` | Tidak | Host callback tambahan, dipisah koma. |
| `TINYFISH_API_KEY` | Tidak | Untuk tool pencarian web. |

## 2. Firebase Console (project di `firebase-applet-config.json`)

1. **Firestore → pilih database `ai-studio-remixtide-…` → Rules.** Bandingkan dengan yang aktif,
   lalu publish `firestore.rules`. Bagian barunya `match /private/{docId}`.
   Tanpa ini sambungan gagal.
2. **Authentication → Settings → Authorized domains:** tambahkan domain `APP_URL`.
3. **Authentication → Sign-in method:** Google (dan Apple bila dipakai) aktif.
4. Jika API key dibatasi: izinkan referrer domain `APP_URL` dan API **Token Service**.

## 3. Jalankan

    npm install
    npm run build
    npm start

Server harus bisa diakses publik lewat HTTPS. Di GitHub Codespaces, ubah visibilitas port 3000
menjadi **Public** dan isi `APP_URL` dengan alamat `...app.github.dev`. Saat pindah domain,
pengguna harus menyambungkan ulang.

Mobile: set `EXPO_PUBLIC_API_URL` ke domain yang sama.

## 4. Cek setelah deploy

    curl https://DOMAIN/api/connector/info                      # "ready": true
    curl https://DOMAIN/.well-known/oauth-authorization-server  # issuer = https://DOMAIN
    curl -i -X POST https://DOMAIN/api/mcp                      # 401 + WWW-Authenticate

Lalu dengan akun uji:

1. Masuk di Tide web dan buat satu catatan.
2. Sambungkan dari Claude, lalu dari ChatGPT.
3. Minta "ringkasan siklusku" dan "catat mood senang hari ini".
4. Buka Tide: catatan baru muncul (paling lama 1 menit).
5. Tekan **Putuskan semua**: permintaan berikutnya dari AI harus ditolak.

## Gemini (belum diuji)

Jika Gemini meminta Client ID dan Secret, salin redirect URI dari dialognya, masukkan host-nya
ke `CONNECTOR_REDIRECT_HOSTS`, restart, lalu:

    curl -X POST https://DOMAIN/oauth/register -H 'Content-Type: application/json' \
      -d '{"client_name":"Gemini","redirect_uris":["REDIRECT_URI"],"token_endpoint_auth_method":"client_secret_post"}'

## Cara kerja dan batasan

- Token berisi sesi Firebase pengguna yang dienkripsi dengan `CONNECTOR_SECRET`. Server tidak
  menyimpannya. Jika secret bocor, ganti segera.
- Server membaca Firestore sebagai pengguna tersebut, sehingga rules tetap berlaku.
- Tulisan AI masuk antrean `users/{uid}/private/connector`, lalu diterapkan aplikasi.
- Akses token 1 jam, diperbarui otomatis sampai 30 hari tanpa dipakai. Pemutusan dari Tide
  berlaku untuk semua AI sekaligus.
- Kode otorisasi sekali pakai dan rate limit disimpan per instance server. Refresh token lama
  tidak dicabut saat diperbarui.
- Halaman izin hanya menyediakan Google dan Apple. Akun email/password belum bisa menyambung.
- Sinkronisasi Tide menimpa seluruh catatan, jadi perangkat lain yang datanya usang bisa
  menimpa catatan baru (perilaku lama aplikasi).
