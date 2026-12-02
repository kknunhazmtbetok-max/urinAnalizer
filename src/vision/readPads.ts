import type { Lab, PadReading, Rgb, StripConfig, StripPad } from '../types/strip.ts'
import { deltaE2000, jarakTerdekat, rgbKeLab } from './color.ts'
import type { HasilDeteksiPad } from './padDetect.ts'
import { medianRgbDaerah } from './pixels.ts'
import type { KotakPiksel } from './pixels.ts'

/**
 * Pembacaan warna tiap pad.
 *
 * Warna pad = median piksel di 50% area tengah pad (tahan glare lokal).
 * Lab terukur dibandingkan dengan Lab acuan tiap tingkat memakai CIEDE2000.
 * Tingkat terpilih = jarak terdekat; keyakinan = 1 - d1/d2.
 */

export interface HasilBacaPad {
  pad: StripPad
  rgb: Rgb
  lab: Lab
  label: string
  nilai?: number
  /** Jarak CIEDE2000 ke tingkat terpilih. */
  deltaE: number
  /** Jarak CIEDE2000 ke tingkat terdekat kedua. */
  deltaEKedua: number
  /** 0..1 */
  keyakinan: number
}

/** Keyakinan dari dua jarak terdekat. */
export function keyakinanDariJarak(d1: number, d2: number, jumlahTingkat: number): number {
  if (jumlahTingkat <= 1) return 1
  if (!Number.isFinite(d2)) return 0
  if (d2 <= 1e-9) return d1 <= 1e-9 ? 1 : 0
  return Math.max(0, Math.min(1, 1 - d1 / d2))
}

/** Baca satu pad dari kotak piksel. */
export function bacaSatuPad(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  pad: StripPad,
  kotak: KotakPiksel,
): HasilBacaPad {
  if (pad.tingkat.length === 0) {
    throw new Error(`Pad ${pad.id} tidak memiliki tingkat warna acuan.`)
  }

  const rgb = medianRgbDaerah(data, lebar, tinggi, kotak, 0.5)
  const lab = rgbKeLab(rgb)
  const jarak = jarakTerdekat(
    lab,
    pad.tingkat.map((t) => t.lab),
  )

  // jarakTerdekat tidak mungkin null karena tingkat sudah dicek tidak kosong.
  const { indeks, d1, d2, keyakinan } = jarak ?? { indeks: 0, d1: 0, d2: 0, keyakinan: 0 }
  const tingkat = pad.tingkat[indeks]

  const hasil: HasilBacaPad = {
    pad,
    rgb,
    lab,
    label: tingkat.label,
    deltaE: d1,
    deltaEKedua: d2,
    keyakinan: Math.round(keyakinan * 100) / 100,
  }
  if (tingkat.nilai !== undefined) hasil.nilai = tingkat.nilai
  return hasil
}

/**
 * Baca seluruh pad sesuai urutan konfigurasi.
 * Jumlah baris mengikuti jumlah pad yang berhasil dideteksi.
 */
export function bacaSemuaPad(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  cfg: StripConfig,
  deteksi: HasilDeteksiPad,
): PadReading[] {
  const rows: PadReading[] = []
  const jumlah = Math.min(cfg.pad.length, deteksi.yPad.length)

  for (let i = 0; i < jumlah; i++) {
    const pad = cfg.pad[i]
    const kotak: KotakPiksel = {
      x: deteksi.x - deteksi.lebar / 2,
      y: deteksi.yPad[i] - deteksi.tinggiPad / 2,
      lebar: deteksi.lebar,
      tinggi: deteksi.tinggiPad,
    }
    const baca = bacaSatuPad(data, lebar, tinggi, pad, kotak)
    const row: PadReading = {
      padId: pad.id,
      parameter: pad.parameter,
      satuan: pad.satuan,
      label: baca.label,
      keyakinan: baca.keyakinan,
      lab: baca.lab,
      rgb: baca.rgb,
    }
    if (baca.nilai !== undefined) row.nilai = baca.nilai
    rows.push(row)
  }

  return rows
}

/** Jarak CIEDE2000 antara dua Lab (re-export untuk kenyamanan pemanggil). */
export { deltaE2000 }
