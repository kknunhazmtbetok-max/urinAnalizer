import { luminansi, persenGlareDaerah, varianLaplacian } from '../camera/frameAnalysis.ts'
import { rgbKeLab } from './color.ts'
import { batasiKotak, potongRgb, rataRataRgbDaerah } from './pixels.ts'
import type { KotakPiksel } from './pixels.ts'

/**
 * Gerbang kualitas sebelum pembacaan pad.
 *
 * Tiga pemeriksaan (sesuai Tahap 3):
 *  1. Blur  — varian Laplacian pada area strip.
 *  2. Glare — persentase piksel > 250 pada area pad.
 *  3. Kartu — selisih L* patch putih kartu terhadap target.
 *
 * Bila gagal, `pesan` berisi instruksi spesifik untuk foto ulang.
 * Fungsi murni, dipakai di Web Worker.
 */

export interface AmbangKualitasVision {
  /** Varian Laplacian minimum agar dianggap tajam. */
  varianLaplacianMin: number
  /** Persentase piksel > 250 maksimum pada area pad. */
  persenGlareMaks: number
  /** Selisih maksimum L* patch putih terhadap target. */
  selisihPutihMaks: number
  /** Luminansi minimum patch kartu agar dianggap terdeteksi. */
  luminansiPutihMin: number
  /** Target L* patch putih kartu referensi. */
  targetPutihL: number
}

export const AMBANG_VISION_DEFAULT: AmbangKualitasVision = {
  varianLaplacianMin: 40,
  persenGlareMaks: 8,
  selisihPutihMaks: 12,
  luminansiPutihMin: 140,
  targetPutihL: 95,
}

export interface MetrikKualitas {
  varianLaplacian: number
  persenGlare: number
  selisihPutih: number
  luminansiPutih: number
}

export interface HasilGerbangKualitas {
  lolos: boolean
  metrik: MetrikKualitas
  alasan: string[]
  pesan: string | null
}

/**
 * Jalankan gerbang kualitas.
 *
 * @param data   RGB 8-bit, 3 komponen/piksel.
 * @param areaPad   Kotak area strip (koordinat piksel).
 * @param areaKartu Kotak kartu referensi (koordinat piksel).
 */
export function gerbangKualitas(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  areaPad: KotakPiksel,
  areaKartu: KotakPiksel,
  ambang: Partial<AmbangKualitasVision> = {},
): HasilGerbangKualitas {
  const a = { ...AMBANG_VISION_DEFAULT, ...ambang }
  const alasan: string[] = []

  const batasPad = batasiKotak(areaPad, lebar, tinggi)
  let varian = 0
  if (batasPad) {
    const potongan = potongRgb(data, lebar, tinggi, batasPad)
    varian = varianLaplacian(potongan, batasPad.lebar, batasPad.tinggi)
  }

  const persenGlare = persenGlareDaerah(
    data,
    lebar,
    tinggi,
    areaPad.x,
    areaPad.y,
    areaPad.lebar,
    areaPad.tinggi,
  )

  const patch = rataRataRgbDaerah(data, lebar, tinggi, areaKartu, 0.7)
  const luminansiPutih = luminansi(patch[0], patch[1], patch[2])
  const labPutih = rgbKeLab(patch)
  const selisihPutih = Math.abs(labPutih[0] - a.targetPutihL)

  if (luminansiPutih < a.luminansiPutihMin) {
    alasan.push(
      'Kartu referensi tidak terdeteksi. Pastikan kartu putih terlihat penuh di dalam bingkai.',
    )
  } else if (selisihPutih > a.selisihPutihMaks) {
    alasan.push(
      'Warna kartu referensi menyimpang. Perbaiki pencahayaan dan hindari bayangan di kartu.',
    )
  }

  if (varian < a.varianLaplacianMin) {
    alasan.push('Foto buram. Tahan kamera stabil dan pastikan strip berada di area fokus.')
  }

  if (persenGlare > a.persenGlareMaks) {
    alasan.push('Ada pantulan cahaya pada strip. Ubah sudut pencahayaan lalu ambil ulang.')
  }

  const metrik: MetrikKualitas = {
    varianLaplacian: varian,
    persenGlare,
    selisihPutih,
    luminansiPutih,
  }

  return {
    lolos: alasan.length === 0,
    metrik,
    alasan,
    pesan: alasan.length > 0 ? alasan.join(' ') : null,
  }
}
