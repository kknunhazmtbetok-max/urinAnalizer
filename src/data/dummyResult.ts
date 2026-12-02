import type { Lab, PadReading, Rgb, ScanResult, StripConfig } from '../types/strip.ts'

/**
 * Generator hasil dummy untuk Tahap 1.
 *
 * Menghasilkan pembacaan "meyakinkan" agar layar Hasil dapat diuji dan
 * dinavigasi sebelum pipeline vision (Tahap 3) siap. Nilai di sini BUKAN
 * data klinis — nilainya dibangkitkan acak dari peta warna dummy.
 *
 * Fungsi murni: seed sama -> hasil sama (berguna untuk uji).
 */

/** PRNG mulberry32: deterministik dari seed. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Konversi Lab -> sRGB (D65), kebalikan dari src/vision/color.ts. */
export function labToSrgb(lab: Lab): Rgb {
  const [L, a, b] = lab
  const fy = (L + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200

  const finv = (t: number) =>
    t > 6 / 29 ? t * t * t : 3 * (6 / 29) ** 2 * (t - 4 / 29)

  const X = 0.95047 * finv(fx)
  const Y = finv(fy)
  const Z = 1.08883 * finv(fz)

  const r = X * 3.2404542 + Y * -1.5371385 + Z * -0.4985314
  const g = X * -0.969266 + Y * 1.8760108 + Z * 0.041556
  const bl = X * 0.0556434 + Y * -0.2040259 + Z * 1.0572252

  const enc = (c: number) => {
    const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
  }

  return [enc(r), enc(g), enc(bl)]
}

/**
 * Bangkitkan hasil pembacaan dummy untuk sebuah strip.
 * `seed` menentukan tingkat pad yang terpilih dan keyakinannya.
 */
export function buatHasilDummy(cfg: StripConfig, seed: number): Omit<ScanResult, 'id' | 'dibuatPada'> {
  const rand = mulberry32(seed)
  const rows: PadReading[] = cfg.pad.map((pad) => {
    // Pilih tingkat acuan acak, dengan kecenderungan ke tingkat normal.
    const indexTingkat = Math.floor(rand() * pad.tingkat.length)
    const tingkat = pad.tingkat[indexTingkat]
    const rgb = labToSrgb(tingkat.lab)

    // Keyakinan dummy 0.55..0.97
    const keyakinan = 0.55 + rand() * 0.42

    const reading: PadReading = {
      padId: pad.id,
      parameter: pad.parameter,
      satuan: pad.satuan,
      label: tingkat.label,
      keyakinan: Math.round(keyakinan * 100) / 100,
      lab: tingkat.lab,
      rgb,
    }
    if (tingkat.nilai !== undefined) reading.nilai = tingkat.nilai
    return reading
  })

  return {
    nomorSampel: '000000',
    merek: cfg.merek,
    versi: cfg.versi,
    dummy: cfg.dummy,
    rows,
  }
}

/** Format nomor sampel 6 digit, mis. 2 -> "000002". */
export function formatNomorSampel(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(6, '0')
}
