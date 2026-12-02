import { describe, expect, it } from 'vitest'
import { gerbangKualitas } from './quality.ts'
import type { KotakPiksel } from './pixels.ts'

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

const lebar = 200
const tinggi = 400
const areaPad: KotakPiksel = { x: 60, y: 40, lebar: 80, tinggi: 320 }
const areaKartu: KotakPiksel = { x: 10, y: 100, lebar: 30, tinggi: 200 }

/** Strip bertekstur (tajam) + kartu putih. */
function gambarLolos(): Uint8ClampedArray {
  return buatGambar(lebar, tinggi, (x, y) => {
    const diPad = x >= areaPad.x && x < areaPad.x + areaPad.lebar && y >= areaPad.y && y < areaPad.y + areaPad.tinggi
    if (diPad) {
      const n = (x + y) % 2 === 0 ? 8 : -8
      return [180 + n, 120 + n, 120 + n]
    }
    return [240, 240, 240]
  })
}

describe('gerbangKualitas', () => {
  it('lolos untuk gambar tajam, tanpa glare, dan kartu putih wajar', () => {
    const hasil = gerbangKualitas(gambarLolos(), lebar, tinggi, areaPad, areaKartu)
    expect(hasil.lolos).toBe(true)
    expect(hasil.alasan).toHaveLength(0)
    expect(hasil.pesan).toBeNull()
    expect(hasil.metrik.varianLaplacian).toBeGreaterThan(40)
    expect(hasil.metrik.persenGlare).toBeLessThan(1)
  })

  it('menolak gambar buram dengan pesan spesifik', () => {
    const buram = buatGambar(lebar, tinggi, () => [180, 180, 180])
    const hasil = gerbangKualitas(buram, lebar, tinggi, areaPad, areaKartu)
    expect(hasil.lolos).toBe(false)
    expect(hasil.pesan).toContain('buram')
    expect(hasil.metrik.varianLaplacian).toBeLessThan(40)
  })

  it('menolak glare berlebih pada area pad', () => {
    const glare = buatGambar(lebar, tinggi, (x, y) => {
      const diPad = x >= areaPad.x && x < areaPad.x + areaPad.lebar && y >= areaPad.y && y < areaPad.y + areaPad.tinggi
      if (diPad) {
        const n = (x + y) % 2 === 0 ? 255 : 200
        return [n, n, n]
      }
      return [240, 240, 240]
    })
    const hasil = gerbangKualitas(glare, lebar, tinggi, areaPad, areaKartu)
    expect(hasil.lolos).toBe(false)
    expect(hasil.pesan).toContain('pantulan')
    expect(hasil.metrik.persenGlare).toBeGreaterThan(8)
  })

  it('menolak bila kartu referensi tidak terlihat', () => {
    const tanpaKartu = buatGambar(lebar, tinggi, (x, y) => {
      const diKartu = x >= areaKartu.x && x < areaKartu.x + areaKartu.lebar && y >= areaKartu.y && y < areaKartu.y + areaKartu.tinggi
      if (diKartu) return [0, 0, 0]
      const n = (x + y) % 2 === 0 ? 8 : -8
      return [180 + n, 120 + n, 120 + n]
    })
    const hasil = gerbangKualitas(tanpaKartu, lebar, tinggi, areaPad, areaKartu)
    expect(hasil.lolos).toBe(false)
    expect(hasil.pesan).toContain('Kartu referensi tidak terdeteksi')
  })

  it('menolak bila warna kartu menyimpang dari target', () => {
    const kartuGelap = buatGambar(lebar, tinggi, (x, y) => {
      const diKartu = x >= areaKartu.x && x < areaKartu.x + areaKartu.lebar && y >= areaKartu.y && y < areaKartu.y + areaKartu.tinggi
      if (diKartu) return [171, 171, 171]
      const n = (x + y) % 2 === 0 ? 8 : -8
      return [180 + n, 120 + n, 120 + n]
    })
    const hasil = gerbangKualitas(kartuGelap, lebar, tinggi, areaPad, areaKartu)
    expect(hasil.lolos).toBe(false)
    expect(hasil.pesan).toContain('menyimpang')
    expect(hasil.metrik.selisihPutih).toBeGreaterThan(12)
  })
})
