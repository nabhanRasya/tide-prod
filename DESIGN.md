# Design system Tide

Satu sumber: `design/tokens.json`. Setelah mengubahnya, jalankan `npm run design:gen` (membuat `src/tokens.css`, `src/lib/tokens.ts`, `tide/src/tokens.js`). `npm test` memastikan semuanya sinkron.

## Font
- iPhone, iPad, Mac: San Francisco (font sistem). SF Pro tidak disertakan sebagai file karena lisensinya.
- Perangkat lain: Inter, yang bentuknya paling dekat.
- Web: `font-sans`. App: `font(weight)` dari `tide/src/font.js`.
- Ketebalan: 500 teks, 600 penekanan, 700 judul, 800 angka besar.

## Logo
Tulisan "tide" tetap memakai Urbanist ExtraBold (`font-logo` di web, `TideLogo` di app). Urbanist tidak dipakai untuk teks lain.

## Tipografi (skala iOS, ukuran/tinggi baris)
| Token | px | Dipakai untuk |
|---|---|---|
| caption2 | 11/13 | label tab, penanda kecil |
| caption1 | 12/16 | keterangan |
| footnote | 13/18 | teks pendukung, tombol kecil |
| subheadline | 15/20 | item daftar, tombol |
| callout | 16/21 | teks isi |
| body | 17/22 | judul baris, tombol besar, judul bagian |
| title3 / title2 / title1 | 20/25 · 22/28 · 28/34 | judul kartu dan halaman |
| largeTitle | 34/41 | judul utama |
| display / hero | 48/56 · 72/76 | angka besar dan landing |

Web: `<BText variant="body">` atau kelas `text-body`, `text-large-title`. App: `<BText variant="body">`.

## Jarak (kelipatan 4, dengan 2 dan 6 untuk detail kecil)
0 · 2 · 4 · 6 · 8 · 12 · 16 · 20 · 24 · 32 · 40 · 48 · 64 · 80

## Sudut
xs 4 · sm 8 · md 12 · lg 16 · xl 20 · xxl 24 · pill 999

## Ikon dan kontrol
- Ikon: 12 · 16 · 20 · 24 · 28 · 32
- Tinggi tombol: sm 32 · md 44 · lg 52 (44 adalah target sentuh minimum iOS)

## Pengecualian
Koordinat di dalam ilustrasi SVG (maskot, stiker, onboarding) dan judul fluid `clamp()` di landing mengikuti gambar dan lebar layar, bukan skala ini.
