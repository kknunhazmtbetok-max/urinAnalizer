import type { Rgb } from '../types/strip.ts'
import { linearKeSrgb, srgbKeLinear } from './color.ts'

/**
 * Color Correction Matrix (CCM) 3x3 dengan kuadrat terkecil.
 *
 * CCM mengoreksi respons warna kamera terhadap warna acuan yang diketahui.
 * Dibutuhkan minimal 3 pasangan acuan yang tidak kolinear; semakin banyak
 * pasangan (mis. kartu warna 24 patch), semakin stabil hasilnya.
 *
 * Semua perhitungan dilakukan di ruang linier RGB, lalu dikembalikan ke sRGB.
 */

export type MatriksCcm = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
]

export interface PasanganCcm {
  /** Warna terukur kamera (sRGB 8-bit). */
  terukur: Rgb
  /** Warna acuan sebenarnya (sRGB 8-bit). */
  acuan: Rgb
}

const IDENTITAS: MatriksCcm = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]

/** Matriks identitas (tidak mengubah warna). */
export function ccmIdentitas(): MatriksCcm {
  return IDENTITAS
}

/**
 * Hitung CCM dari pasangan terukur -> acuan.
 * Mengembalikan null bila pasangan kurang dari 3 atau sistem singular.
 */
export function hitungCcm(pasangan: readonly PasanganCcm[]): MatriksCcm | null {
  if (pasangan.length < 3) return null

  // S = X^T X (3x3), B[c] = X^T y_c (3 vektor)
  const s: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]
  const b: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ]

  for (const { terukur, acuan } of pasangan) {
    const x = [srgbKeLinear(terukur[0]), srgbKeLinear(terukur[1]), srgbKeLinear(terukur[2])]
    const y = [srgbKeLinear(acuan[0]), srgbKeLinear(acuan[1]), srgbKeLinear(acuan[2])]

    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) s[i][j] += x[i] * x[j]
      for (let c = 0; c < 3; c++) b[c][i] += x[i] * y[c]
    }
  }

  const baris: number[][] = []
  for (let c = 0; c < 3; c++) {
    const solusi = pecahkanLinear(s, b[c])
    if (!solusi) return null
    baris.push(solusi)
  }

  return [
    [baris[0][0], baris[0][1], baris[0][2]],
    [baris[1][0], baris[1][1], baris[1][2]],
    [baris[2][0], baris[2][1], baris[2][2]],
  ]
}

/**
 * Selesaikan A x = b dengan eliminasi Gauss + pivot parsial.
 * A tidak diubah (disalin dulu).
 */
export function pecahkanLinear(a: readonly number[][], b: readonly number[]): number[] | null {
  const n = b.length
  const m = a.map((baris, i) => [...baris, b[i]])

  for (let kolom = 0; kolom < n; kolom++) {
    let pivot = kolom
    for (let i = kolom + 1; i < n; i++) {
      if (Math.abs(m[i][kolom]) > Math.abs(m[pivot][kolom])) pivot = i
    }
    if (Math.abs(m[pivot][kolom]) < 1e-12) return null
    if (pivot !== kolom) {
      const tmp = m[pivot]
      m[pivot] = m[kolom]
      m[kolom] = tmp
    }

    const pembagi = m[kolom][kolom]
    for (let j = kolom; j <= n; j++) m[kolom][j] /= pembagi

    for (let i = 0; i < n; i++) {
      if (i === kolom) continue
      const faktor = m[i][kolom]
      if (faktor === 0) continue
      for (let j = kolom; j <= n; j++) m[i][j] -= faktor * m[kolom][j]
    }
  }

  return m.map((baris) => baris[n])
}

/** Terapkan CCM ke data RGB (3 komponen/piksel). */
export function terapkanCcm(data: Uint8ClampedArray, matriks: MatriksCcm): Uint8ClampedArray {
  const keluar = new Uint8ClampedArray(data.length)
  for (let i = 0; i < data.length; i += 3) {
    const r = srgbKeLinear(data[i])
    const g = srgbKeLinear(data[i + 1])
    const b = srgbKeLinear(data[i + 2])

    const r2 = matriks[0][0] * r + matriks[0][1] * g + matriks[0][2] * b
    const g2 = matriks[1][0] * r + matriks[1][1] * g + matriks[1][2] * b
    const b2 = matriks[2][0] * r + matriks[2][1] * g + matriks[2][2] * b

    keluar[i] = linearKeSrgb(r2)
    keluar[i + 1] = linearKeSrgb(g2)
    keluar[i + 2] = linearKeSrgb(b2)
  }
  return keluar
}
