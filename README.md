# StripScan

PWA pembaca strip urin berbasis computer vision. **Alat skrining, bukan diagnosis.**

Pembacaan memakai computer vision klasik (bukan machine learning): koreksi white
balance, konversi CIELAB, dan jarak Delta E (CIEDE2000).

## Status

| Tahap | Isi | Status |
|-------|-----|--------|
| 1 | Tampilan dan alur (data dummy) | ✅ Selesai |
| 2 | Kamera dan garis panduan | ✅ Selesai |
| 3 | Pipeline pembacaan di Web Worker | ✅ Selesai |
| UI | shadcn/ui, lucide-react, Sonner, tema terang/gelap/glass | ✅ Selesai |
| 4 | Riwayat Dexie, mode penelitian, ekspor CSV/PDF, PWA, deploy | ✅ Selesai |

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
```

Perintah lain:

```bash
npm run lint       # ESLint
npm test           # Vitest (unit test)
npm run build      # typecheck + build produksi ke dist/
npm run check      # lint + test + build sekaligus
```

## Cara memeriksa Tahap 1

1. Jalankan `npm run dev`, lalu buka `http://localhost:5173` di browser.
   - Di Chrome/Edge DevTools, set emulator perangkat ke **mobile 390×844** agar
     tampilan mobile-first kelihatan benar.
2. **Onboarding** (muncul sekali):
   - Bahasa Indonesia, ada peringatan "bukan diagnosis".
   - Ada daftar persiapan jig + kartu referensi.
   - Tombol "Izinkan akses kamera" dan "Mulai memeriksa".
   - Menekan "Mulai memeriksa" menyimpan flag selesai; tidak muncul lagi.
     Bisa diulang lewat **Pengaturan → Tampilkan onboarding lagi**.
3. **Beranda**:
   - Banner amber "Peta warna dummy, belum divalidasi" terlihat.
   - Daftar merek strip dengan jumlah pad masing-masing.
4. **Pilih strip**:
   - Merek A (11 pad) dan Merek B (8 pad) — jumlah dan urutan pad berbeda
     sesuai berkas JSON, bukan hardcode.
   - Chips urutan pad (COLOUR, BLD, BIL, …) berbeda tiap merek.
   - Pilih tanggal kedaluwarsa lewat masa lalu → banner "Strip sudah kedaluwarsa".
5. **Persiapan**:
   - 6 item checklist. Tombol lanjut tetap nonaktif sampai semua dicentang.
6. **Timer**:
   - Lingkaran progres per pad; durasi mengikuti `waktuBacaDetik` tiap pad
     dari konfigurasi (bukan angka tetap).
   - Pad aktif ditandai; bisa dijeda/dilanjutkan, atau dilewati.
7. **Kamera** (Tahap 2–3):
   - Pratinjau kamera + overlay panduan; tombol tangkap mengirim frame ke worker
     vision lalu membuka layar Hasil.
8. **Hasil**:
   - Panel gelap, font monospace putih.
   - Nomor sampel `000001` di kiri atas, merek strip di kanan atas.
   - Baris: COLOUR, BLD, BIL, URO, KET, GLU, PRO, PH, NIT, LEU, SG dengan
     satuan ERY/µL, mg/dL, LEU/µL.
   - Titik kecil di kanan tiap baris = keyakinan (hijau ≥ 75 %, amber < 75 %).
   - Teks "* Hasil skrining, bukan diagnosis".
   - Tombol Foto ulang, Simpan hasil, Bagikan PDF.
9. **Riwayat / Detail**: hasil sesi berjalan tampil sebagai kartu → detail.
10. **Pengaturan**: saklar mode penelitian, daftar konfigurasi strip, info versi.
    Mengaktifkan mode penelitian memunculkan link ke layar **Penelitian**
    (tabel nilai RGB/Lab per pad + kolom input manual acuan & waktu baca).

### Memeriksa tema

Buka **Pengaturan → Tema tampilan**, lalu pilih **Terang / Gelap / Sistem / Glass**:

- **Sistem** mengikuti `prefers-color-scheme` perangkat. Di Chrome DevTools bisa
  disimulasikan lewat ⋮ → **More tools → Rendering → Emulate CSS
  `prefers-color-scheme: dark`**.
- **Glass** menampilkan latar gelap plum-violet dengan kartu frosted glass
  (backdrop blur) dan aksen lavender. Bottom nav dan dialog ikut transparan.
- Pilihan disimpan di `localStorage` (`stripscan.theme.v1`) dan diterapkan
  sebelum React render lewat skrip kecil di `index.html`, sehingga tidak ada
  kedipan tema.
- **Panel Hasil dan overlay kamera tetap gelap/monospace** dengan warna slate
  eksplisit, tidak ikut berubah saat tema diganti.

### Memeriksa target sentuh 48 px

Chrome DevTools → device emulator. Tombol aksi memakai `min-h-12` (48 px) atau
lebih; input/textarea minimal 48 px; bottom nav 64 px.

## Cara memeriksa Tahap 2

1. Jalankan `npm run dev`, lalu buka di **Chrome Android** (HTTPS atau
   `localhost`, karena kamera butuh secure context). Di desktop bisa memakai
   webcam atau emulator kamera DevTools
   (⋮ → **More tools → Sensors → Camera**).
2. Buka alur sampai layar **Kamera**. Yang harus terlihat:
   - Pratinjau kamera belakang aktif. Bila izin ditolak, muncul pesan spesifik.
   - **Satu** garis vertikal hijau di tengah (tempat strip diluruskan).
   - **N tanda horizontal** sesuai `jumlahPad` merek (11 untuk Merek A,
     8 untuk Merek B) — bukan angka hardcode.
   - Bingkai kartu referensi di sisi kiri strip.
   - Banner amber "Sebagian fitur kamera tidak tersedia" bila kamera tidak
     mendukung exposure / white balance / fokus / torch; alur tetap berjalan.
   - Tombol sentera hanya muncul bila `torch` didukung.
3. **Indikator live** (Posisi, Cahaya, Fokus, Kartu) diperbarui tiap ~350 ms:
   hijau = siap, amber = peringatan, merah = gagal. **Shutter hanya aktif bila
   keempat indikator hijau.**
4. Geser slider **Frame burst** (5–10). Saat shutter ditekan, aplikasi mengambil
   frame berurutan lalu mengirimnya ke worker vision (Tahap 3).
5. Unit test: `npm test` — mencakup geometri overlay, indikator kualitas,
   capabilities, dan capture burst.

> Catatan: penguncian exposure/white balance/fokus memakai `applyConstraints`
> dengan `advanced` dan hanya dikirim untuk fitur yang dilaporkan
> `getCapabilities()`. Kegagalan tidak menghentikan alur.

## Cara memeriksa Tahap 3

Pipeline berjalan di Web Worker (`src/workers/vision.worker.ts`), tanpa ML:

1. **Rata-rata frame** burst 5–10 (mengurangi noise dan auto-exposure).
2. **Gerbang kualitas** (`src/vision/quality.ts`):
   - blur = varian Laplacian area strip,
   - glare = persen piksel > 250 pada area pad,
   - kartu = selisih L* patch putih terhadap target.
   Gagal → kembali ke kamera dengan pesan spesifik (mis. "Foto buram…").
3. **White balance** dari patch kartu referensi (`whitebalance.ts`), lalu
   **CCM kuadrat terkecil** bila pasangan acuan ≥ 3 (`ccm.ts`).
4. **Deteksi pad** dari garis panduan + projection profile (`padDetect.ts`):
   celah putih antar pad = puncak, titik tengah pad = pusat daerah gelap.
5. **Warna pad** = median piksel di 50% area tengah (`readPads.ts`).
6. **sRGB → CIELAB D65 → CIEDE2000** (`color.ts`). Tingkat = acuan terdekat,
   keyakinan = `1 - d1/d2`.

Cara mencoba:

1. `npm run dev`, buka layar Kamera, arahkan ke strip + kartu referensi.
2. Pastikan keempat indikator hijau, atur **Frame burst** 5–10, tekan shutter.
3. Hasil pembacaan muncul di layar Hasil. Bila kualitas gagal, pesan penyebab
   tampil di bawah tombol shutter dan tidak berpindah layar.
4. `npm test` — 209 test, termasuk:
   - 34 pasangan uji **CIEDE2000 Sharma** (`color.test.ts`),
   - konversi Lab D65 (putih/merah/hijau/biru + bolak-balik),
   - white balance, CCM, projection profile, gerbang kualitas,
   - pembacaan pad dan pipeline end-to-end dengan frame sintetis.

> Catatan: peta warna strip masih **dummy** (`dummy: true`), jadi hasil belum
> bermakna klinis. Pipeline-nya sudah nyata; yang perlu diisi adalah nilai Lab
> acuan dari kemasan/kalibrasi.

## Cara memeriksa Tahap 4

### Riwayat (IndexedDB)

1. Lakukan pemeriksaan sampai layar **Hasil**.
2. Buka **Riwayat**. Hasil otomatis tersimpan (satu kartu per pemeriksaan) dan
   tetap ada setelah halaman dimuat ulang atau aplikasi ditutup.
3. Buka salah satu kartu → detail dimuat berdasarkan id dari IndexedDB.
4. Tombol **Ekspor CSV** dan **Ekspor PDF** mengunduh seluruh riwayat.
   CSV berisi satu baris per pad (RGB, Lab, keyakinan); PDF berisi ringkasan
   yang otomatis terbagi ke beberapa halaman bila panjang.
5. Di **Detail hasil** tersedia ekspor CSV/PDF untuk satu pemeriksaan.
6. Data tersimpan di browser ini saja. Menghapus data situs (Chrome:
   **Settings → Privacy → Site data**) juga menghapus riwayat.

### Mode penelitian

1. Aktifkan **Pengaturan → Mode Penelitian**.
2. Lakukan pemeriksaan. Saat memindai, satu frame mentah (JPEG) ikut disimpan
   bersama hasil; RGB dan Lab per pad sudah tersimpan di setiap hasil.
3. Buka **Mode Penelitian** (dari Pengaturan). Pilih sampel terbaru, isi kolom
   **Acuan** dan **Waktu (s)** per pad, lalu **Simpan data penelitian**.
   Menyimpan ulang memperbarui rekaman yang sama, bukan menduplikasi.
4. **Ekspor CSV penelitian** mengunduh semua rekaman: nomor sampel, waktu, merek,
   pad, hasil terbaca, RGB, Lab, keyakinan, acuan, waktu baca, catatan, dan
   penanda foto.
5. Foto mentah hanya tersedia bila Mode Penelitian sudah aktif **sebelum**
   pemindaian. Bila diaktifkan belakangan, tabel tetap bisa diisi tanpa foto.

### PWA dan offline

```bash
npm run build
npm run preview   # http://localhost:4173
```

1. Buka di Chrome. DevTools → **Application → Manifest**:
   nama, ikon 192/512, dan ikon maskable tampil tanpa error.
2. **Application → Service Workers**: `sw.js` berstatus *activated and is
   running*. Muat ulang sekali agar seluruh aset masuk precache.
3. Centang **Offline** di DevTools lalu muat ulang. Aplikasi tetap terbuka,
   navigasi antar layar berjalan, dan riwayat dari IndexedDB tetap terbaca.
   (Kamera tetap butuh izin/akses perangkat.)
4. Prompt **Pasang StripScan** muncul dari bawah layar di Chrome/Edge/Android
   setelah kriteria install terpenuhi. Di iOS Safari gunakan
   **Share → Add to Home Screen**.

Ikon PWA dibuat ulang tanpa dependensi dengan `node scripts/buat-ikon.mjs`.

> Service worker tidak aktif di `npm run dev` (agar hot reload tidak
> terganggu). Selalu uji offline lewat `npm run build && npm run preview`.

### Jika Riwayat/Pengaturan tampak tidak berfungsi

Biasanya browser masih menyajikan build lama dari service worker. Setelah
pembaruan Tahap 4, lakukan salah satu:

1. **Dari aplikasi:** buka **Pengaturan → Penyimpanan lokal → Bersihkan cache &
   muat ulang**. Tombol ini melepas service worker dan menghapus Cache API,
   tetapi **tidak** menghapus riwayat/IndexedDB.
2. **Dari Chrome DevTools:** **Application → Service Workers → Unregister**,
   lalu **Application → Storage → Clear site data**, kemudian muat ulang.
3. **Di HP/PWA:** tutup aplikasi, buka di browser, lakukan langkah 2, atau
   hapus lalu pasang ulang PWA.

Kartu **Penyimpanan lokal** di Pengaturan juga menampilkan jumlah hasil dan
rekaman penelitian. Bila tertulis **Tidak tersedia**, browser memblokir
IndexedDB (mode privat/izin situs); riwayat tidak akan bertahan. Tombol
**Hapus semua data** menghapus riwayat + data penelitian secara permanen.

Di `npm run dev`, service worker lama otomatis dilepas saat aplikasi dimuat
agar tidak ada lagi versi usang.

## UI: shadcn/ui dan tema

Komponen UI memakai **shadcn/ui** (Radix + Tailwind v4) dengan ikon
**lucide-react** dan toast **Sonner**. Konfigurasi ada di `components.json`;
komponen hasil generate berada di `src/components/ui/`.

- **Button** — `PrimaryButton`/`SecondaryButton` di `src/components/ui.tsx`
  membungkus `Button` dengan target sentuh 48 px. Tombol ikon, dialog, dan sheet
  memakai varian shadcn.
- **Card** — dipakai di Beranda, Pilih strip, Persiapan, Riwayat, Pengaturan,
  Penelitian, dan Onboarding.
- **Tabs** — pemilih tema di Pengaturan dan tab Data/Catatan di Mode Penelitian.
- **Dialog** — konfirmasi "Tampilkan onboarding lagi".
- **Sheet** — prompt pasang PWA dari bawah layar.
- **Progress** — kesiapan checklist di Beranda dan progres timer.
- **Switch** — Mode Penelitian di Pengaturan.
- **Badge** — penanda `DUMMY`, status keyakinan, dan chip pad pada timer.
- **Sonner** — menggantikan `alert()` untuk aksi ekspor/simpan Tahap 4.

Token warna ada di `src/index.css`:

| Token | Nilai |
|-------|-------|
| `--primary` | violet `#7C3AED` (mode gelap/glass: `#C4B5FD`) |
| `--warning` | amber `#D97706` |
| `--background` | soft lilac `#F4F1FF` (gelap/glass: `#100B1F`) |
| `--foreground` | deep plum `#191528` |
| `--card` | putih (gelap: plum `#1A1428`; glass: plum tembus pandang + blur) |

Mode gelap memakai class `.dark` pada `<html>`; glass memakai
`data-theme="glass"` sekaligus skema warna gelap. Logika murni ada di
`src/theme/theme.ts` dan diuji di `src/theme/theme.test.ts`.

**Pengecualian tema:** layar Hasil (`src/screens/ResultScreen.tsx`) dan overlay
kamera (`src/components/CameraOverlay.tsx`, `src/screens/CameraScreen.tsx`)
memakai warna slate eksplisit dan font monospace. Keduanya sengaja tidak
memakai `bg-card`/`text-foreground` agar warna pad dan panel analyzer tetap
konsisten di semua tema.

## Data acuan strip

Konfigurasi per merek ada di `src/data/strips/*.json`:

```jsonc
{
  "merek": "Merek A (dummy)",
  "versi": "dummy-v1",
  "jumlahPad": 11,
  "dummy": true,
  "pad": [
    {
      "id": "BLD",
      "parameter": "Blood",
      "satuan": "ERY/µL",
      "waktuBacaDetik": 60,
      "tingkat": [
        { "label": "Negatif", "lab": [93.6, -5.1, 24.1] }
      ]
    }
  ]
}
```

> **Penting:** nilai `lab` saat ini **DUMMY** — placeholder untuk pengembangan
> UI dan uji pipeline, bukan nilai acuan klinis. Selama `dummy: true` aplikasi
> menampilkan banner "Peta warna dummy, belum divalidasi".

Nilai `lab` berasal dari warna `rgb` placeholder, dihitung oleh:

```bash
node scripts/gen-dummy-lab.mjs
```

Untuk mengisi data **asli**: baca warna acuan dari kemasan strip dan alat
acuan, lalu tuliskan `lab` (CIE Lab D65) langsung pada setiap `tingkat`. Set
`dummy: false` setelah data tervalidasi — banner peringatan lalu otomatis
hilang.

Menambah merek baru: salin berkas JSON, sesuaikan `jumlahPad` dan `pad`, lalu
daftarkan di `src/data/strips.ts` (array `REGISTRY`).

## Struktur

```
src/
  screens/    Onboarding, Home, PickStrip, Prepare, Timer, Camera,
              Result, History, HistoryDetail, Settings, Research
  components/ AppShell, BottomNav, InstallPrompt, CameraOverlay,
              RingTimer, StatusIndicators, ui.tsx
  components/ui/  komponen shadcn (button, card, tabs, dialog, sheet,
                  progress, switch, badge, sonner, input, label, textarea)
  camera/     useCamera, constraints, capabilities, overlayGeometry,
              qualityIndicators, capture, frameAnalysis
  vision/     color, whitebalance, ccm, quality, padDetect, readPads,
              pipeline, pixels
  theme/      theme.ts, ThemeProvider.tsx, themeContext.ts, useTheme.ts
  data/       strips/*.json, strips.ts, db.ts (Dexie), dummyResult.ts
  workers/    vision.worker.ts, protocol.ts
  state/      session.tsx, useSession.ts, checklist.ts
  utils/      tanggal.ts, csv.ts, pdf.ts, unduh.ts
public/
  favicon.svg, icons/ (192, 512, maskable, apple-touch)
scripts/      gen-dummy-lab.mjs, buat-ikon.mjs
```

## Deploy ke Vercel

`vercel.json` sudah berisi rewrite SPA ke `index.html`.

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # produksi
```

Atau hubungkan repo di dashboard Vercel: framework **Vite**, build command
`npm run build`, output directory `dist`.

`vercel.json` mengecualikan `sw.js`, `manifest.webmanifest`, `workbox-*`,
`/icons/`, `/assets/`, dan `favicon.svg` dari rewrite SPA, serta mengatur cache:
service worker tidak di-cache lama, aset ber-hash di-cache permanen.

HTTPS otomatis dari Vercel — wajib agar `getUserMedia` dan service worker bisa
diakses (Tahap 2 & 4). Setelah deploy, ulangi pemeriksaan PWA di atas pada
domain produksi.

## Peringatan

StripScan adalah **alat skrining untuk penelitian**. Hasilnya bukan diagnosis
dan tidak menggantikan pemeriksaan laboratorium maupun tenaga kesehatan
berkualifikasi.
