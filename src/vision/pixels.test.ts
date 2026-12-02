import { describe, expect, it } from 'vitest'
import { medianRgbDaerah, potongRgb, rataRataRgba, rgbaKeRgb } from './pixels.ts'

describe('rataRataRgba', () => {
  it('merata-ratakan beberapa frame', () => {
    const a = { data: Uint8ClampedArray.from([10, 20, 30, 255]), lebar: 1, tinggi: 1 }
    const b = { data: Uint8ClampedArray.from([20, 40, 60, 255]), lebar: 1, tinggi: 1 }
    const hasil = rataRataRgba([a, b])
    expect(Array.from(hasil.data)).toEqual([15, 30, 45, 255])
  })

  it('menolak frame kosong', () => {
    expect(() => rataRataRgba([])).toThrow()
  })

  it('menolak ukuran frame tidak konsisten', () => {
    const a = { data: new Uint8ClampedArray(4), lebar: 1, tinggi: 1 }
    const b = { data: new Uint8ClampedArray(16), lebar: 2, tinggi: 2 }
    expect(() => rataRataRgba([a, b])).toThrow()
  })
})

describe('rgbaKeRgb', () => {
  it('membuang kanal alpha', () => {
    const rgba = Uint8ClampedArray.from([1, 2, 3, 255, 4, 5, 6, 128])
    expect(Array.from(rgbaKeRgb(rgba))).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('potongRgb', () => {
  it('memotong wilayah dan menjaga urutan piksel', () => {
    const data = Uint8ClampedArray.from([
      1, 2, 3, 4, 5, 6, 7, 8, 9,
      10, 11, 12, 13, 14, 15, 16, 17, 18,
    ])
    const hasil = potongRgb(data, 3, 2, { x: 1, y: 0, lebar: 2, tinggi: 2 })
    expect(Array.from(hasil)).toEqual([4, 5, 6, 7, 8, 9, 13, 14, 15, 16, 17, 18])
  })

  it('mengembalikan array kosong untuk kotak di luar batas', () => {
    const data = new Uint8ClampedArray(9)
    expect(potongRgb(data, 3, 3, { x: 10, y: 10, lebar: 5, tinggi: 5 })).toHaveLength(0)
  })
})

describe('medianRgbDaerah', () => {
  it('mengabaikan border dan memakai median area tengah', () => {
    // Piksel tengah merah, border hitam.
    const data = Uint8ClampedArray.from(
      Array.from({ length: 100 }, (_, i) => {
        const x = i % 10
        const y = Math.floor(i / 10)
        const dalam = x >= 3 && x <= 6 && y >= 3 && y <= 6
        return dalam ? [200, 40, 40] : [0, 0, 0]
      }).flat(),
    )
    const rgb = medianRgbDaerah(data, 10, 10, { x: 0, y: 0, lebar: 10, tinggi: 10 }, 0.5)
    expect(rgb[0]).toBe(200)
    expect(rgb[1]).toBe(40)
    expect(rgb[2]).toBe(40)
  })

  it('mengembalikan nol untuk kotak tidak valid', () => {
    const data = new Uint8ClampedArray(9)
    expect(medianRgbDaerah(data, 3, 3, { x: 10, y: 10, lebar: 5, tinggi: 5 })).toEqual([0, 0, 0])
  })
})
