import { describe, expect, it } from 'vitest'
import type { AreaPanduan } from '../camera/overlayGeometry.ts'
import { cariLembah, cariPuncak, deteksiPad, haluskan, profilKecerahan } from './padDetect.ts'

function buatGambar(
  lebar: number,
  tinggi: number,
  isi: (x: number, y: number) => [number, number, number],
): Uint8ClampedArray {
  const data = new Uint8ClampedArray(lebar * tinggi * 3)
  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      const [r, g, b] = isi(x, y)
      const i = (y * lebar + x) * 3
      data[i] = r
      data[i + 1] = g
      data[i + 2] = b
    }
  }
  return data
}

const panduan: AreaPanduan = {
  x: 60,
  lebar: 60,
  yPad: [60, 150, 240],
  tinggiTanda: 4,
  bingkaiKartu: { x: 0, y: 0, lebar: 0, tinggi: 0 },
}

/** Tiga pad gelap di latar putih. */
function gambarTigaPad(): Uint8ClampedArray {
  const padY = [60, 150, 240]
  return buatGambar(120, 360, (x, y) => {
    const dalamStrip = x >= 30 && x < 90
    const padaPad = padY.some((cy) => Math.abs(y - cy) <= 20)
    return dalamStrip && padaPad ? [80, 80, 80] : [240, 240, 240]
  })
}

describe('profilKecerahan', () => {
  it('menghasilkan satu nilai per baris wilayah', () => {
    const profil = profilKecerahan(gambarTigaPad(), 120, 360, 30, 90, 15, 285)
    expect(profil).toHaveLength(270)
    // Baris tengah pad lebih gelap daripada celah.
    expect(profil[60 - 15]).toBeLessThan(profil[105 - 15])
  })

  it('mengembalikan array kosong untuk wilayah tidak valid', () => {
    expect(profilKecerahan(gambarTigaPad(), 120, 360, 90, 30, 0, 100)).toHaveLength(0)
  })
})

describe('cariPuncak', () => {
  it('menemukan celah putih di antara pad', () => {
    const profil = haluskan(profilKecerahan(gambarTigaPad(), 120, 360, 30, 90, 15, 285), 1)
    const puncak = cariPuncak(profil, 20)
    expect(puncak.length).toBeGreaterThanOrEqual(4)
    // Celah di antara pad pertama dan kedua ada di sekitar y=105 -> indeks 90.
    expect(puncak.some((p) => Math.abs(p - 90) <= 5)).toBe(true)
  })
})

describe('cariLembah', () => {
  it('mengembalikan pusat bila profil datar', () => {
    const datar = new Float64Array(10).fill(100)
    expect(cariLembah(datar, 5, 2)).toBe(5)
  })

  it('menemukan nilai minimum dalam radius', () => {
    const profil = Float64Array.from([100, 100, 40, 100, 100])
    expect(cariLembah(profil, 2, 1)).toBe(2)
  })
})

describe('deteksiPad', () => {
  it('menemukan tiga titik tengah pad dari projection profile', () => {
    const hasil = deteksiPad(gambarTigaPad(), 120, 360, panduan, 3)
    expect(hasil.sumber).toBe('proyeksi')
    expect(hasil.yPad).toHaveLength(3)
    expect(hasil.yPad[0]).toBeCloseTo(60, -1)
    expect(hasil.yPad[1]).toBeCloseTo(150, -1)
    expect(hasil.yPad[2]).toBeCloseTo(240, -1)
    expect(hasil.tinggiPad).toBeGreaterThan(0)
  })

  it('fallback ke panduan bila tidak ada puncak (gambar datar)', () => {
    const datar = buatGambar(120, 360, () => [200, 200, 200])
    const hasil = deteksiPad(datar, 120, 360, panduan, 3)
    expect(hasil.sumber).toBe('panduan')
    expect(hasil.yPad).toEqual([60, 150, 240])
  })

  it('mengikuti jumlah pad dari konfigurasi', () => {
    const hasil = deteksiPad(gambarTigaPad(), 120, 360, panduan, 2)
    expect(hasil.yPad).toHaveLength(2)
  })
})
