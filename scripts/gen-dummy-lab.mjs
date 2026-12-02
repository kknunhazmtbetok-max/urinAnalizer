/**
 * Generator nilai Lab untuk konfigurasi strip DUMMY.
 *
 * Konfigurasi strip di src/data/strips/*.json menyimpan nilai acuan warna
 * sebagai Lab (L*, a*, b*) — itu yang dipakai pipeline pembacaan.
 * Untuk data dummy, kita mulai dari warna sRGB placeholder lalu menurunkannya
 * ke Lab memakai rumus CIE Lab D65 yang sama dengan src/vision/color.ts.
 *
 * Pakai:  node scripts/gen-dummy-lab.mjs
 *
 * CATATAN: skrip ini hanya untuk data dummy (dummy:true). Data acuan asli
 * diisi manual dari kemasan strip + kalibrasi, dengan menuliskan `lab` langsung.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const STRIPS_DIR = join(here, '..', 'src', 'data', 'strips')

/** sRGB (0-255) -> CIE Lab D65 */
export function srgbToLab(r, g, b) {
  const lin = (c) => {
    const v = c / 255
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const R = lin(r)
  const G = lin(g)
  const B = lin(b)

  const X = (R * 0.4124564 + G * 0.3575761 + B * 0.1804375) / 0.95047
  const Y = R * 0.2126729 + G * 0.7151522 + B * 0.072175
  const Z = (R * 0.0193339 + G * 0.1191920 + B * 0.9503041) / 1.08883

  const f = (t) => (t > 0.008856451679 ? Math.cbrt(t) : t / 3 * 29 * 29 / 3 + 4 / 29)
  const fx = f(X)
  const fy = f(Y)
  const fz = f(Z)

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

const round1 = (n) => Math.round(n * 10) / 10

let changed = 0
for (const file of readdirSync(STRIPS_DIR).filter((f) => f.endsWith('.json'))) {
  const path = join(STRIPS_DIR, file)
  const cfg = JSON.parse(readFileSync(path, 'utf8'))
  if (!cfg.dummy) continue

  for (const pad of cfg.pad) {
    for (const level of pad.tingkat) {
      if (!Array.isArray(level.rgb) || level.rgb.length !== 3) continue
      const lab = srgbToLab(level.rgb[0], level.rgb[1], level.rgb[2]).map(round1)
      const prev = JSON.stringify(level.lab)
      level.lab = lab
      if (prev !== JSON.stringify(lab)) changed++
    }
  }

  writeFileSync(path, JSON.stringify(cfg, null, 2) + '\n', 'utf8')
  console.log(`[gen-dummy-lab] ${file} -> ${cfg.merek} (${cfg.jumlahPad} pad)`)
}
console.log(`[gen-dummy-lab] ${changed} nilai lab diperbarui dari rgb placeholder`)
