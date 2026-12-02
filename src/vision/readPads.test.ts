import { describe, expect, it } from 'vitest'
import type { StripConfig } from '../types/strip.ts'
import { rgbKeLab } from './color.ts'
import { bacaSatuPad, bacaSemuaPad, keyakinanDariJarak } from './readPads.ts'
import type { HasilDeteksiPad } from './padDetect.ts'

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

const padMerah = {
  id: 'BLD',
  parameter: 'Blood',
  satuan: 'ERY/µL',
  tingkat: [
    { label: 'Negatif', lab: rgbKeLab([240, 240, 240]) },
    { label: 'Positif', lab: rgbKeLab([200, 40, 40]) },
  ],
}

describe('keyakinanDariJarak', () => {
  it('1 bila hanya satu tingkat', () => {
    expect(keyakinanDariJarak(10, Infinity, 1)).toBe(1)
  })

  it('1 bila jarak terdekat nol', () => {
    expect(keyakinanDariJarak(0, 5, 2)).toBe(1)
  })

  it('0.5 bila jarak kedua dua kali jarak pertama', () => {
    expect(keyakinanDariJarak(1, 2, 2)).toBe(0.5)
  })

  it('0 bila dua acuan sama-sama cocok', () => {
    expect(keyakinanDariJarak(5, 0, 2)).toBe(0)
  })
})

describe('bacaSatuPad', () => {
  it('mengambil median area tengah dan memilih tingkat terdekat', () => {
    const gambar = buatGambar(120, 120, (x, y) => {
      // Border hitam, bagian dalam merah.
      const dalam = x >= 40 && x < 80 && y >= 40 && y < 80
      return dalam ? [200, 40, 40] : [0, 0, 0]
    })
    const hasil = bacaSatuPad(gambar, 120, 120, padMerah, { x: 30, y: 30, lebar: 60, tinggi: 60 })
    expect(hasil.label).toBe('Positif')
    expect(hasil.rgb[0]).toBeCloseTo(200, -1)
    expect(hasil.rgb[1]).toBeCloseTo(40, -1)
    expect(hasil.rgb[2]).toBeCloseTo(40, -1)
    expect(hasil.keyakinan).toBe(1)
  })

  it('menolak pad tanpa tingkat acuan', () => {
    const gambar = buatGambar(10, 10, () => [0, 0, 0])
    const padKosong = { ...padMerah, tingkat: [] }
    expect(() => bacaSatuPad(gambar, 10, 10, padKosong, { x: 0, y: 0, lebar: 10, tinggi: 10 })).toThrow()
  })
})

describe('bacaSemuaPad', () => {
  it('mengembalikan satu baris per pad sesuai urutan konfigurasi', () => {
    const cfg: StripConfig = {
      merek: 'Uji',
      versi: 'uji-v1',
      jumlahPad: 2,
      dummy: true,
      pad: [
        padMerah,
        {
          id: 'GLU',
          parameter: 'Glucose',
          satuan: 'mg/dL',
          tingkat: [{ label: 'Normal', lab: rgbKeLab([40, 180, 60]) }],
        },
      ],
    }
    const gambar = buatGambar(120, 240, (x, y) => {
      if (x < 30 || x >= 90) return [240, 240, 240]
      if (y < 60) return [200, 40, 40]
      if (y > 180) return [40, 180, 60]
      return [240, 240, 240]
    })
    const deteksi: HasilDeteksiPad = {
      x: 60,
      lebar: 60,
      yPad: [40, 200],
      tinggiPad: 40,
      sumber: 'panduan',
    }
    const rows = bacaSemuaPad(gambar, 120, 240, cfg, deteksi)
    expect(rows).toHaveLength(2)
    expect(rows[0].padId).toBe('BLD')
    expect(rows[0].label).toBe('Positif')
    expect(rows[1].padId).toBe('GLU')
    expect(rows[1].label).toBe('Normal')
    expect(rows[1].keyakinan).toBe(1)
  })
})
