import { describe, expect, it } from 'vitest'
import { hitungFaktorWhiteBalance, koreksiWhiteBalance, terapkanWhiteBalance } from './whitebalance.ts'

describe('hitungFaktorWhiteBalance', () => {
  it('menetralkan cast warna tanpa mengubah kecerahan rata-rata', () => {
    const faktor = hitungFaktorWhiteBalance([200, 180, 160])
    expect(faktor.r).toBeCloseTo(0.9, 5)
    expect(faktor.g).toBeCloseTo(1, 5)
    expect(faktor.b).toBeCloseTo(1.125, 5)
  })

  it('patch netral tidak diubah', () => {
    const faktor = hitungFaktorWhiteBalance([200, 200, 200])
    expect(faktor).toEqual({ r: 1, g: 1, b: 1 })
  })

  it('mendukung target eksplisit', () => {
    const faktor = hitungFaktorWhiteBalance([128, 128, 128], [255, 255, 255])
    expect(faktor.r).toBeCloseTo(255 / 128, 5)
  })

  it('tidak membagi nol dan membatasi faktor ekstrem', () => {
    expect(hitungFaktorWhiteBalance([0, 0, 0])).toEqual({ r: 1, g: 1, b: 1 })
    const faktor = hitungFaktorWhiteBalance([1, 1, 1], [255, 255, 255])
    expect(faktor.r).toBeLessThanOrEqual(3)
  })
})

describe('terapkanWhiteBalance', () => {
  it('mengalikan tiap kanal dan membulatkan', () => {
    const data = Uint8ClampedArray.from([100, 100, 100])
    const hasil = terapkanWhiteBalance(data, { r: 1.2, g: 1, b: 0.8 })
    expect(Array.from(hasil)).toEqual([120, 100, 80])
  })

  it('membatasi hasil ke 0..255', () => {
    const data = Uint8ClampedArray.from([200, 200, 200])
    const hasil = terapkanWhiteBalance(data, { r: 3, g: 3, b: 3 })
    expect(Array.from(hasil)).toEqual([255, 255, 255])
  })

  it('tidak mengubah array masukan', () => {
    const data = Uint8ClampedArray.from([100, 100, 100])
    terapkanWhiteBalance(data, { r: 2, g: 2, b: 2 })
    expect(Array.from(data)).toEqual([100, 100, 100])
  })
})

describe('koreksiWhiteBalance', () => {
  it('membuat patch abu-abu kembali netral', () => {
    const patch = Uint8ClampedArray.from([200, 180, 160])
    const { data, faktor } = koreksiWhiteBalance(patch, [200, 180, 160])
    expect(faktor.r).toBeCloseTo(0.9, 5)
    expect(data[0]).toBeCloseTo(180, -1)
    expect(data[1]).toBeCloseTo(180, -1)
    expect(data[2]).toBeCloseTo(180, -1)
  })
})
