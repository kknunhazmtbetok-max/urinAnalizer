import type { Rgb } from '../types/strip.ts'

/**
 * Koreksi white balance dari patch abu-abu/putih kartu referensi.
 *
 * Strategi: netralkan warna patch tanpa mengubah kecerahan totalnya.
 * Bila patch memiliki cast (mis. [200, 180, 160]), faktor per kanal
 * menyeimbangkan kanal ke rata-rata patch sehingga hasilnya abu-abu netral.
 */

export interface FaktorWhiteBalance {
  r: number
  g: number
  b: number
}

/** Faktor pengali per kanal RGB. */
export function hitungFaktorWhiteBalance(
  patch: Rgb,
  target?: Rgb,
  batas = 3,
): FaktorWhiteBalance {
  const rata = (patch[0] + patch[1] + patch[2]) / 3
  const tujuan = target ?? [rata, rata, rata]
  const faktor = (nilaiPatch: number, nilaiTarget: number) => {
    if (nilaiPatch < 1) return 1
    const f = nilaiTarget / nilaiPatch
    return Math.min(batas, Math.max(1 / batas, f))
  }
  return {
    r: faktor(patch[0], tujuan[0]),
    g: faktor(patch[1], tujuan[1]),
    b: faktor(patch[2], tujuan[2]),
  }
}

/** Terapkan faktor white balance ke data RGB (3 komponen/piksel). */
export function terapkanWhiteBalance(
  data: Uint8ClampedArray,
  faktor: FaktorWhiteBalance,
): Uint8ClampedArray {
  const keluar = new Uint8ClampedArray(data.length)
  for (let i = 0; i < data.length; i += 3) {
    keluar[i] = data[i] * faktor.r
    keluar[i + 1] = data[i + 1] * faktor.g
    keluar[i + 2] = data[i + 2] * faktor.b
  }
  return keluar
}

/** Koreksi white balance sekaligus: hitung faktor lalu terapkan. */
export function koreksiWhiteBalance(
  data: Uint8ClampedArray,
  patch: Rgb,
  target?: Rgb,
): { data: Uint8ClampedArray; faktor: FaktorWhiteBalance } {
  const faktor = hitungFaktorWhiteBalance(patch, target)
  return { data: terapkanWhiteBalance(data, faktor), faktor }
}
