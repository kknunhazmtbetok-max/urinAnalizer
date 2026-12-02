import { statistikLuminance, varianLaplacian } from './frameAnalysis.ts'

/**
 * Penilaian indikator kualitas untuk overlay kamera.
 *
 * Empat indikator wajib (semua harus hijau sebelum shutter aktif):
 *  - Posisi      : strip lurus di garis panduan
 *  - Cahaya      : pencahayaan cukup, tidak gelap dan tidak over-expose
 *  - Fokus       : frame cukup tajam (varian Laplacian tinggi)
 *  - Kartu       : kartu referensi terdeteksi
 *
 * Fungsi-fungsi ini murni dan bisa diuji.
 */

/** Status satu indikator. */
export type StatusIndikator = 'ok' | 'warn' | 'bad' | 'unknown'

/** Ambang batas penilaian kualitas. */
export interface AmbangKualitas {
  /** Varian Laplacian minimum agar dianggap tajam. */
  varianLaplacianMin: number
  /** Luminansi rata-rata minimum (terlalu gelap bila di bawah). */
  luminansiMin: number
  /** Luminansi rata-rata maksimum (terlalu terang bila di atas). */
  luminansiMaks: number
  /** Persentil 5 minimum — mendeteksi bayangan gelap di frame. */
  persentil5Min: number
  /** Persentase piksel > 250 maksimum sebelum dianggap glare. */
  persenGlareMaks: number
  /** Perbedaan maksimum L* patch putih terhadap target. */
  selisihPutihMaks: number
}

export const AMBANG_DEFAULT: AmbangKualitas = {
  varianLaplacianMin: 55,
  luminansiMin: 45,
  luminansiMaks: 225,
  persentil5Min: 12,
  persenGlareMaks: 8,
  selisihPutihMaks: 12,
}

/** Hasil penilaian untuk satu indikator. */
export interface PenilaianIndikator {
  status: StatusIndikator
  /** Nilai terukur (untuk ditampilkan ke pengguna). */
  nilai: number | null
  /** Penjelasan singkat bila tidak hijau. */
  pesan: string | null
}

/** Empat indikator yang ditampilkan pada overlay. */
export type NamaIndikator = 'posisi' | 'cahaya' | 'fokus' | 'kartu'

/** Keempat indikator beserta statusnya. */
export type StatusIndikatorKamera = Record<NamaIndikator, PenilaianIndikator>

/**
 * Penilaian indikator Cahaya.
 * Rentang: terlalu gelap, terlalu terang, dan bayangan (persentil 5 rendah).
 */
export function nilaiCahaya(
  data: Uint8ClampedArray | Uint8Array,
  ambang: AmbangKualitas = AMBANG_DEFAULT,
): PenilaianIndikator {
  const s = statistikLuminance(data)
  if (s.rata < ambang.luminansiMin) {
    return {
      status: 'bad',
      nilai: Math.round(s.rata),
      pesan: 'Cahaya terlalu gelap. Tambahkan penerangan.',
    }
  }
  if (s.rata > ambang.luminansiMaks) {
    return {
      status: 'bad',
      nilai: Math.round(s.rata),
      pesan: 'Cahaya terlalu terang. Kurangi penerangan atau hindari sinar matahari langsung.',
    }
  }
  if (s.persentil5 < ambang.persentil5Min) {
    return {
      status: 'warn',
      nilai: Math.round(s.persentil5),
      pesan: 'Ada bayangan gelap. Ratakan cahaya pada strip.',
    }
  }
  if (s.persenGlare > ambang.persenGlareMaks) {
    return {
      status: 'warn',
      nilai: Math.round(s.persenGlare * 10) / 10,
      pesan: 'Ada pantulan glare. Ubah sudut cahaya.',
    }
  }
  return { status: 'ok', nilai: Math.round(s.rata), pesan: null }
}

/**
 * Penilaian indikator Fokus.
 * Varian Laplacian tinggi = tajam.
 */
export function nilaiFokus(
  data: Uint8ClampedArray | Uint8Array,
  lebar: number,
  tinggi: number,
  ambang: AmbangKualitas = AMBANG_DEFAULT,
): PenilaianIndikator {
  const varian = varianLaplacian(data, lebar, tinggi)
  if (varian < ambang.varianLaplacianMin) {
    return {
      status: 'bad',
      nilai: Math.round(varian),
      pesan: 'Gambar belum tajam. Tahan kamera stabil dan jangan gerakkan.',
    }
  }
  return { status: 'ok', nilai: Math.round(varian), pesan: null }
}

/**
 * Penilaian indikator Posisi: apakah strip lurus di garis panduan.
 * `deviasiRata` = rata-rata jarak horizontal strip terhadap garis tengah.
 */
export function nilaiPosisi(
  deviasiRata: number | null,
  toleransiPiksel: number = 12,
): PenilaianIndikator {
  if (deviasiRata === null) {
    return { status: 'unknown', nilai: null, pesan: 'Belum ada strip terdeteksi.' }
  }
  if (deviasiRata > toleransiPiksel) {
    return {
      status: 'bad',
      nilai: Math.round(deviasiRata),
      pesan: 'Strip belum lurus di garis panduan. Luruskan strip.',
    }
  }
  return { status: 'ok', nilai: Math.round(deviasiRata), pesan: null }
}

/**
 * Penilaian indikator Kartu: apakah patch kartu referensi ditemukan.
 * `selisihL` = selisih L* patch putih terhadap target (semakin kecil semakin baik).
 */
export function nilaiKartu(
  selisihL: number | null,
  ambang: AmbangKualitas = AMBANG_DEFAULT,
): PenilaianIndikator {
  if (selisihL === null) {
    return { status: 'bad', nilai: null, pesan: 'Kartu referensi belum terdeteksi.' }
  }
  if (selisihL > ambang.selisihPutihMaks) {
    return {
      status: 'warn',
      nilai: Math.round(selisihL * 10) / 10,
      pesan: 'Warna kartu referensi menyimpang. Perbaiki pencahayaan atau posisi kartu.',
    }
  }
  return { status: 'ok', nilai: Math.round(selisihL * 10) / 10, pesan: null }
}

/**
 * Gabungkan keempat indikator.
 * Shutter hanya aktif bila SEMUA indikator berstatus 'ok'.
 */
export function gabungIndikator(
  posisi: PenilaianIndikator,
  cahaya: PenilaianIndikator,
  fokus: PenilaianIndikator,
  kartu: PenilaianIndikator,
): StatusIndikatorKamera {
  return { posisi, cahaya, fokus, kartu }
}

/** Apakah shutter boleh ditekan? Semua indikator wajib harus 'ok'. */
export function shutterAktif(indikator: StatusIndikatorKamera): boolean {
  return (Object.keys(indikator) as NamaIndikator[]).every((k) => indikator[k].status === 'ok')
}

/** Daftar indikator yang belum hijau (untuk pesan ringkas). */
export function indikatorBelumSiap(
  indikator: StatusIndikatorKamera,
): { nama: NamaIndikator; pesan: string }[] {
  return (Object.keys(indikator) as NamaIndikator[])
    .filter((k) => indikator[k].status !== 'ok')
    .map((k) => ({
      nama: k,
      pesan: indikator[k].pesan ?? 'Belum siap.',
    }))
}
