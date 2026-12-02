import type { Lab, Rgb } from '../types/strip.ts'

/**
 * Konversi warna dan metrik jarak.
 *
 * - sRGB (D65) -> CIELAB (D65)
 * - CIELAB -> sRGB (untuk tampilan/uji)
 * - CIEDE2000 (implementasi sesuai rumus Sharma et al.)
 *
 * Semua fungsi murni dan tidak memakai DOM.
 */

/** Titik putih D65 (2°). */
export const PUTIH_D65 = { x: 0.95047, y: 1, z: 1.08883 } as const

/** sRGB 8-bit -> linier 0..1. */
export function srgbKeLinear(nilai: number): number {
  const c = Math.min(1, Math.max(0, nilai / 255))
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

/** Linier 0..1 -> sRGB 8-bit. */
export function linearKeSrgb(linier: number): number {
  const c = Math.min(1, Math.max(0, linier))
  const v = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055
  return Math.round(Math.min(1, Math.max(0, v)) * 255)
}

/** sRGB 8-bit -> XYZ (D65), skala 0..1. */
export function rgbKeXyz(rgb: Rgb): [number, number, number] {
  const r = srgbKeLinear(rgb[0])
  const g = srgbKeLinear(rgb[1])
  const b = srgbKeLinear(rgb[2])

  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175
  const z = r * 0.0193339 + g * 0.119192 + b * 0.9503041
  return [x, y, z]
}

function fLab(t: number): number {
  const delta = 6 / 29
  return t > delta ** 3 ? Math.cbrt(t) : t / (3 * delta * delta) + 4 / 29
}

function fLabBalik(t: number): number {
  const delta = 6 / 29
  return t > delta ? t * t * t : 3 * delta * delta * (t - 4 / 29)
}

/** XYZ -> CIELAB. */
export function xyzKeLab(
  xyz: readonly [number, number, number],
  putih: { x: number; y: number; z: number } = PUTIH_D65,
): Lab {
  const fx = fLab(xyz[0] / putih.x)
  const fy = fLab(xyz[1] / putih.y)
  const fz = fLab(xyz[2] / putih.z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

/** sRGB 8-bit -> CIELAB D65. */
export function rgbKeLab(rgb: Rgb): Lab {
  return xyzKeLab(rgbKeXyz(rgb))
}

/** CIELAB -> XYZ. */
export function labKeXyz(
  lab: Lab,
  putih: { x: number; y: number; z: number } = PUTIH_D65,
): [number, number, number] {
  const [L, a, b] = lab
  const fy = (L + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200
  return [putih.x * fLabBalik(fx), putih.y * fLabBalik(fy), putih.z * fLabBalik(fz)]
}

/** CIELAB -> sRGB 8-bit (dipakai untuk uji bolak-balik dan data dummy). */
export function labKeRgb(lab: Lab): Rgb {
  const [x, y, z] = labKeXyz(lab)
  const r = x * 3.2404542 + y * -1.5371385 + z * -0.4985314
  const g = x * -0.969266 + y * 1.8760108 + z * 0.041556
  const b = x * 0.0556434 + y * -0.2040259 + z * 1.0572252
  return [linearKeSrgb(r), linearKeSrgb(g), linearKeSrgb(b)]
}

function derajat(radian: number): number {
  return (radian * 180) / Math.PI
}

function radian(derajatNilai: number): number {
  return (derajatNilai * Math.PI) / 180
}

function hue(b: number, ap: number): number {
  if (b === 0 && ap === 0) return 0
  const h = derajat(Math.atan2(b, ap))
  return h >= 0 ? h : h + 360
}

/**
 * Jarak warna CIEDE2000.
 *
 * Referensi: Sharma, Wu, Dalal (2005), "The CIEDE2000 Color-Difference
 * Formula: Implementation Notes, Supplementary Test Data, and Mathematical
 * Observations". Unit test memakai 34 pasangan uji dari paper tersebut.
 */
export function deltaE2000(lab1: Lab, lab2: Lab): number {
  const [L1, a1, b1] = lab1
  const [L2, a2, b2] = lab2

  const c1 = Math.hypot(a1, b1)
  const c2 = Math.hypot(a2, b2)
  const cBar = (c1 + c2) / 2
  const cBar7 = cBar ** 7
  const g = 0.5 * (1 - Math.sqrt(cBar7 / (cBar7 + 25 ** 7)))

  const a1p = (1 + g) * a1
  const a2p = (1 + g) * a2
  const c1p = Math.hypot(a1p, b1)
  const c2p = Math.hypot(a2p, b2)
  const h1p = hue(b1, a1p)
  const h2p = hue(b2, a2p)

  const dLp = L2 - L1
  const dCp = c2p - c1p

  let dhp = 0
  if (c1p * c2p !== 0) {
    dhp = h2p - h1p
    if (dhp > 180) dhp -= 360
    else if (dhp < -180) dhp += 360
  }
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin(radian(dhp) / 2)

  const lBarP = (L1 + L2) / 2
  const cBarP = (c1p + c2p) / 2

  let hBarP: number
  if (c1p * c2p === 0) {
    hBarP = h1p + h2p
  } else if (Math.abs(h1p - h2p) <= 180) {
    hBarP = (h1p + h2p) / 2
  } else if (h1p + h2p < 360) {
    hBarP = (h1p + h2p + 360) / 2
  } else {
    hBarP = (h1p + h2p - 360) / 2
  }

  const t =
    1 -
    0.17 * Math.cos(radian(hBarP - 30)) +
    0.24 * Math.cos(radian(2 * hBarP)) +
    0.32 * Math.cos(radian(3 * hBarP + 6)) -
    0.2 * Math.cos(radian(4 * hBarP - 63))

  const dTheta = 30 * Math.exp(-(((hBarP - 275) / 25) ** 2))
  const cBarP7 = cBarP ** 7
  const rc = 2 * Math.sqrt(cBarP7 / (cBarP7 + 25 ** 7))
  const rt = -Math.sin(radian(2 * dTheta)) * rc

  const sl = 1 + (0.015 * (lBarP - 50) ** 2) / Math.sqrt(20 + (lBarP - 50) ** 2)
  const sc = 1 + 0.045 * cBarP
  const sh = 1 + 0.015 * cBarP * t

  const sukuL = dLp / sl
  const sukuC = dCp / sc
  const sukuH = dHp / sh

  return Math.sqrt(sukuL ** 2 + sukuC ** 2 + sukuH ** 2 + rt * sukuC * sukuH)
}

export interface JarakAcuan {
  indeks: number
  d1: number
  d2: number
  /** 1 - d1/d2, dibatasi 0..1. */
  keyakinan: number
}

/**
 * Cari tingkat acuan terdekat dan keyakinannya.
 * d1 = jarak terdekat, d2 = jarak terdekat kedua; keyakinan = 1 - d1/d2.
 */
export function jarakTerdekat(lab: Lab, acuan: readonly Lab[]): JarakAcuan | null {
  if (acuan.length === 0) return null

  let indeks = 0
  let d1 = Infinity
  let d2 = Infinity

  for (let i = 0; i < acuan.length; i++) {
    const d = deltaE2000(lab, acuan[i])
    if (d < d1) {
      d2 = d1
      d1 = d
      indeks = i
    } else if (d < d2) {
      d2 = d
    }
  }

  let keyakinan: number
  if (acuan.length === 1) {
    keyakinan = 1
  } else if (!Number.isFinite(d2)) {
    keyakinan = 0
  } else if (d2 <= 1e-9) {
    keyakinan = d1 <= 1e-9 ? 1 : 0
  } else {
    keyakinan = 1 - d1 / d2
  }

  return { indeks, d1, d2, keyakinan: Math.max(0, Math.min(1, keyakinan)) }
}
