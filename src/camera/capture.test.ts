import { describe, expect, it } from 'vitest'
import {
  JUMLAH_FRAME_MAX,
  JUMLAH_FRAME_MIN,
  normalisasiJumlahFrame,
  patchPutih,
  rataRataFrame,
} from './capture.ts'

describe('normalisasiJumlahFrame', () => {
  it('menjaga jumlah frame dalam rentang 5-10', () => {
    expect(normalisasiJumlahFrame(1)).toBe(JUMLAH_FRAME_MIN)
    expect(normalisasiJumlahFrame(99)).toBe(JUMLAH_FRAME_MAX)
    expect(normalisasiJumlahFrame(7)).toBe(7)
  })

  it('membulatkan nilai pecahan', () => {
    expect(normalisasiJumlahFrame(6.4)).toBe(6)
    expect(normalisasiJumlahFrame(6.6)).toBe(7)
  })
})

describe('rataRataFrame', () => {
  it('mengembalikan null untuk daftar frame kosong', () => {
    expect(rataRataFrame([])).toBeNull()
  })

  it('menghitung rata-rata piksel antar frame', () => {
    const buat = (v: number) => {
      const d = new Uint8ClampedArray(2 * 2 * 4)
      for (let i = 0; i < 4; i++) {
        d[i * 4] = v
        d[i * 4 + 1] = v
        d[i * 4 + 2] = v
        d[i * 4 + 3] = 255
      }
      return new ImageData(d, 2, 2)
    }
    const hasil = rataRataFrame([buat(0), buat(100), buat(200)])
    expect(hasil).not.toBeNull()
    expect(hasil!.width).toBe(2)
    expect(hasil!.height).toBe(2)
    expect(hasil!.data[0]).toBe(100)
  })

  it('mempertahankan kanal alpha', () => {
    const d = new Uint8ClampedArray(4)
    d[3] = 255
    const hasil = rataRataFrame([new ImageData(d, 1, 1)])
    expect(hasil!.data[3]).toBe(255)
  })
})

describe('patchPutih', () => {
  it('menghitung rata-rata patch putih', () => {
    const lebar = 4
    const tinggi = 4
    const data = new Uint8ClampedArray(lebar * tinggi * 4)
    for (let i = 0; i < lebar * tinggi; i++) {
      data[i * 4] = 200
      data[i * 4 + 1] = 200
      data[i * 4 + 2] = 200
      data[i * 4 + 3] = 255
    }
    const p = patchPutih(data, lebar, tinggi, 0, 0, 2, 2)
    expect(p.r).toBe(200)
    expect(p.g).toBe(200)
    expect(p.b).toBe(200)
  })

  it('mengembalikan putih bila area di luar batas', () => {
    const p = patchPutih(new Uint8ClampedArray(0), 0, 0, 0, 0, 10, 10)
    expect(p).toEqual({ r: 255, g: 255, b: 255 })
  })
})
