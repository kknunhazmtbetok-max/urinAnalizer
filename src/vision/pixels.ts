import type { Rgb } from '../types/strip.ts'

/**
 * Utilitas piksel murni untuk pipeline vision.
 *
 * Konvensi:
 * - `FrameRgba`  : data RGBA 8-bit (seperti `ImageData.data`), 4 komponen/piksel.
 * - Data RGB     : data RGB 8-bit, 3 komponen/piksel, dipakai seluruh modul vision.
 *
 * Tidak ada akses DOM di sini supaya bisa dijalankan di Web Worker dan diuji.
 */

export interface FrameRgba {
  data: Uint8ClampedArray
  lebar: number
  tinggi: number
}

export interface KotakPiksel {
  x: number
  y: number
  lebar: number
  tinggi: number
}

/** Rata-ratakan beberapa frame RGBA (noise sensor & auto-exposure). */
export function rataRataRgba(frames: readonly FrameRgba[]): FrameRgba {
  if (frames.length === 0) throw new Error('Tidak ada frame untuk dirata-ratakan.')

  const { lebar, tinggi } = frames[0]
  const panjang = lebar * tinggi * 4
  const akum = new Float64Array(panjang)

  for (const frame of frames) {
    if (frame.lebar !== lebar || frame.tinggi !== tinggi) {
      throw new Error('Ukuran frame tidak konsisten.')
    }
    if (frame.data.length < panjang) {
      throw new Error('Data frame tidak lengkap.')
    }
    for (let i = 0; i < panjang; i++) akum[i] += frame.data[i]
  }

  const keluar = new Uint8ClampedArray(panjang)
  for (let i = 0; i < panjang; i++) keluar[i] = Math.round(akum[i] / frames.length)
  return { data: keluar, lebar, tinggi }
}

/** Buang kanal alpha: RGBA (4/piksel) -> RGB (3/piksel). */
export function rgbaKeRgb(data: Uint8ClampedArray): Uint8ClampedArray {
  const jumlahPiksel = Math.floor(data.length / 4)
  const keluar = new Uint8ClampedArray(jumlahPiksel * 3)
  for (let i = 0; i < jumlahPiksel; i++) {
    keluar[i * 3] = data[i * 4]
    keluar[i * 3 + 1] = data[i * 4 + 1]
    keluar[i * 3 + 2] = data[i * 4 + 2]
  }
  return keluar
}

/** Batasi kotak ke dalam batas gambar, dalam koordinat piksel bulat. */
export function batasiKotak(
  kotak: KotakPiksel,
  lebar: number,
  tinggi: number,
): KotakPiksel | null {
  const x = Math.max(0, Math.floor(kotak.x))
  const y = Math.max(0, Math.floor(kotak.y))
  const xAkhir = Math.min(lebar, Math.floor(kotak.x + kotak.lebar))
  const yAkhir = Math.min(tinggi, Math.floor(kotak.y + kotak.tinggi))
  if (xAkhir <= x || yAkhir <= y) return null
  return { x, y, lebar: xAkhir - x, tinggi: yAkhir - y }
}

/** Potong wilayah RGB menjadi array RGB baru (3 komponen/piksel). */
export function potongRgb(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  kotak: KotakPiksel,
): Uint8ClampedArray {
  const batas = batasiKotak(kotak, lebar, tinggi)
  if (!batas) return new Uint8ClampedArray(0)

  const keluar = new Uint8ClampedArray(batas.lebar * batas.tinggi * 3)
  let tulis = 0
  for (let y = batas.y; y < batas.y + batas.tinggi; y++) {
    let baca = (y * lebar + batas.x) * 3
    for (let x = 0; x < batas.lebar; x++) {
      keluar[tulis++] = data[baca++]
      keluar[tulis++] = data[baca++]
      keluar[tulis++] = data[baca++]
    }
  }
  return keluar
}

/**
 * Rata-rata RGB pada bagian tengah sebuah kotak.
 * `fraksi` = 0.7 berarti hanya 70% area tengah yang dipakai, sehingga tepi
 * pad (bayangan/transisi) tidak ikut terukur.
 */
export function rataRataRgbDaerah(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  kotak: KotakPiksel,
  fraksi = 0.7,
): Rgb {
  const f = Math.min(1, Math.max(0.05, fraksi))
  const dalam: KotakPiksel = {
    x: kotak.x + (kotak.lebar * (1 - f)) / 2,
    y: kotak.y + (kotak.tinggi * (1 - f)) / 2,
    lebar: kotak.lebar * f,
    tinggi: kotak.tinggi * f,
  }
  const batas = batasiKotak(dalam, lebar, tinggi)
  if (!batas) return [0, 0, 0]

  let r = 0
  let g = 0
  let b = 0
  let n = 0
  for (let y = batas.y; y < batas.y + batas.tinggi; y++) {
    for (let x = batas.x; x < batas.x + batas.lebar; x++) {
      const i = (y * lebar + x) * 3
      r += data[i]
      g += data[i + 1]
      b += data[i + 2]
      n++
    }
  }
  if (n === 0) return [0, 0, 0]
  return [r / n, g / n, b / n]
}

/**
 * Median RGB pada bagian tengah sebuah kotak.
 * Median lebih tahan terhadap highlight/glare lokal daripada rata-rata.
 */
export function medianRgbDaerah(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  kotak: KotakPiksel,
  fraksi = 0.5,
): Rgb {
  const f = Math.min(1, Math.max(0.05, fraksi))
  const dalam: KotakPiksel = {
    x: kotak.x + (kotak.lebar * (1 - f)) / 2,
    y: kotak.y + (kotak.tinggi * (1 - f)) / 2,
    lebar: kotak.lebar * f,
    tinggi: kotak.tinggi * f,
  }
  const batas = batasiKotak(dalam, lebar, tinggi)
  if (!batas) return [0, 0, 0]

  const jumlah = batas.lebar * batas.tinggi
  const merah = new Float64Array(jumlah)
  const hijau = new Float64Array(jumlah)
  const biru = new Float64Array(jumlah)

  let k = 0
  for (let y = batas.y; y < batas.y + batas.tinggi; y++) {
    for (let x = batas.x; x < batas.x + batas.lebar; x++) {
      const i = (y * lebar + x) * 3
      merah[k] = data[i]
      hijau[k] = data[i + 1]
      biru[k] = data[i + 2]
      k++
    }
  }

  return [median(merah), median(hijau), median(biru)]
}

/** Median array angka (mengembalikan 0 untuk array kosong). */
export function median(nilai: Float64Array): number {
  if (nilai.length === 0) return 0
  const terurut = Float64Array.from(nilai).sort()
  const tengah = Math.floor(terurut.length / 2)
  if (terurut.length % 2 === 0) {
    return (terurut[tengah - 1] + terurut[tengah]) / 2
  }
  return terurut[tengah]
}
