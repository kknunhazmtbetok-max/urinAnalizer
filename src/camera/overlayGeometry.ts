/**
 * Geometri overlay garis panduan.
 *
 * Semua fungsi murni: menerima ukuran view & konfigurasi strip, menghasilkan
 * posisi garis/penanda. Dipakai baik oleh overlay DOM (Tahap 2) maupun
 * penyempurnaan posisi pad (Tahap 3), sehingga keduanya memakai definisi
 * geometri yang sama.
 */

/** Area Panduan strip pada koordinat video (piksel sumber). */
export interface AreaPanduan {
  /** Titik tengah horizontal garis vertikal (panduan kelurusan strip). */
  x: number
  /** Lebar area strip yang diizinkan. */
  lebar: number
  /** Koordinat Y tiap tanda pad, urut dari atas. */
  yPad: number[]
  /** Tinggi tiap tanda pad. */
  tinggiTanda: number
  /** Bingkai kartu referensi di sisi strip. */
  bingkaiKartu: BingkaiKartu
}

export interface BingkaiKartu {
  x: number
  y: number
  lebar: number
  tinggi: number
}

/** Parameter tata letak overlay. */
export interface ParameterPanduan {
  /** Jumlah pad pada strip (dari konfigurasi merek). */
  jumlahPad: number
  /** Panjang strip sebagai fraksi tinggi frame (0..1). */
  panjangStripFraksi?: number
  /** Lebar strip sebagai fraksi lebar frame (0..1). */
  lebarStripFraksi?: number
  /** Posisi vertikal pusat strip pada frame (0..1). */
  posisiYFraksi?: number
  /** Ruang untuk kartu referensi di sisi (0..0.4). */
  ruangKartuFraksi?: number
}

const DEFAULT_PANJANG_STRIP = 0.72
const DEFAULT_LEBAR_STRIP = 0.14
const DEFAULT_POSISI_Y = 0.5
const DEFAULT_ROOM_KARTU = 0.22
const TINGGI_TANDA = 0.006

/**
 * Hitung geometri garis panduan untuk ukuran frame tertentu.
 *
 * Konvensi: koordinat dalam piksel sumber (seperti videoWidth/videoHeight),
 * sumbu Y ke bawah.
 */
export function hitungPanduan(
  lebarFrame: number,
  tinggiFrame: number,
  params: ParameterPanduan,
): AreaPanduan {
  const panjang = params.panjangStripFraksi ?? DEFAULT_PANJANG_STRIP
  const lebarStrip = params.lebarStripFraksi ?? DEFAULT_LEBAR_STRIP
  const posisiY = params.posisiYFraksi ?? DEFAULT_POSISI_Y
  const ruangKartu = params.ruangKartuFraksi ?? DEFAULT_ROOM_KARTU

  const tinggiStrip = tinggiFrame * panjang
  const lebarStripPx = lebarFrame * lebarStrip
  const xTengah = lebarFrame / 2

  // Tanda pad dibagi rata di sepanjang strip.
  const yAtas = tinggiFrame * posisiY - tinggiStrip / 2
  const jarakTanda = params.jumlahPad > 0 ? tinggiStrip / params.jumlahPad : 0
  const yPad: number[] = []
  for (let i = 0; i < params.jumlahPad; i++) {
    yPad.push(yAtas + jarakTanda * (i + 0.5))
  }

  // Kartu referensi di sisi kiri strip, sejajar vertikal dengan strip.
  const lebarKartu = lebarFrame * ruangKartu * 0.55
  const tinggiKartu = tinggiStrip * 0.5
  const xKartu = xTengah - lebarStripPx / 2 - lebarKartu - lebarFrame * 0.03
  const yKartu = tinggiFrame * posisiY - tinggiKartu / 2

  return {
    x: xTengah,
    lebar: lebarStripPx,
    yPad,
    tinggiTanda: tinggiFrame * TINGGI_TANDA,
    bingkaiKartu: {
      x: xKartu,
      y: yKartu,
      lebar: lebarKartu,
      tinggi: tinggiKartu,
    },
  }
}

/**
 * Konversi geometri dari koordinat sumber ke koordinat viewport DOM.
 * Skala berbeda antara yang ditampilkan dan koordinat sumber.
 */
export interface Viewport {
  lebar: number
  tinggi: number
  /** Ukuran area video yang benar-benar terlihat di dalam viewport. */
  lebarVideo: number
  tinggiVideo: number
  /** Offset area video terhadap viewport (object-fit: contain). */
  offsetX: number
  offsetY: number
}

/** Hitung viewport contain untuk video di dalam sebuah container. */
export function hitungViewport(
  lebarContainer: number,
  tinggiContainer: number,
  lebarVideo: number,
  tinggiVideo: number,
): Viewport {
  if (lebarVideo <= 0 || tinggiVideo <= 0) {
    return {
      lebar: lebarContainer,
      tinggi: tinggiContainer,
      lebarVideo: lebarContainer,
      tinggiVideo: tinggiContainer,
      offsetX: 0,
      offsetY: 0,
    }
  }
  const skala = Math.min(lebarContainer / lebarVideo, tinggiContainer / tinggiVideo)
  const lebarTampil = lebarVideo * skala
  const tinggiTampil = tinggiVideo * skala
  return {
    lebar: lebarContainer,
    tinggi: tinggiContainer,
    lebarVideo: lebarTampil,
    tinggiVideo: tinggiTampil,
    offsetX: (lebarContainer - lebarTampil) / 2,
    offsetY: (tinggiContainer - tinggiTampil) / 2,
  }
}

/** Ubah satu titik koordinat sumber menjadi koordinat viewport. */
export function keViewport(
  x: number,
  y: number,
  viewport: Viewport,
  lebarSumber: number,
  _tinggiSumber: number,
): { x: number; y: number } {
  const skala = viewport.lebarVideo / lebarSumber
  return {
    x: viewport.offsetX + x * skala,
    y: viewport.offsetY + y * skala,
  }
}

/**
 * Posisi tanda pad dalam viewport, urut atas ke bawah.
 * Dipakai untuk menggambar N tanda horizontal.
 */
export function posisiTandaPad(
  panduan: AreaPanduan,
  viewport: Viewport,
  lebarSumber: number,
  tinggiSumber: number,
): { x: number; y: number; lebar: number; tinggi: number }[] {
  const skala = viewport.lebarVideo / lebarSumber
  return panduan.yPad.map((y) => {
    const p = keViewport(panduan.x, y, viewport, lebarSumber, tinggiSumber)
    return {
      x: p.x,
      y: p.y,
      lebar: panduan.lebar * skala,
      tinggi: Math.max(2, panduan.tinggiTanda * skala),
    }
  })
}
