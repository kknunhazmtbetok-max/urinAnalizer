import { describe, expect, it } from 'vitest'
import type { Lab, Rgb } from '../types/strip.ts'
import { deltaE2000, jarakTerdekat, labKeRgb, rgbKeLab } from './color.ts'

/**
 * Pasangan uji CIEDE2000 dari Sharma, Wu, Dalal (2005).
 * https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/dataNprograms/ciede2000testdata.txt
 */
const pasanganSharma: { nama: string; a: Lab; b: Lab; harap: number }[] = [
  { nama: '1', a: [50, 2.6772, -79.7751], b: [50, 0, -82.7485], harap: 2.0425 },
  { nama: '2', a: [50, 3.1571, -77.2803], b: [50, 0, -82.7485], harap: 2.8615 },
  { nama: '3', a: [50, 2.8361, -74.02], b: [50, 0, -82.7485], harap: 3.4412 },
  { nama: '4', a: [50, -1.3802, -84.2814], b: [50, 0, -82.7485], harap: 1.0 },
  { nama: '5', a: [50, -1.1848, -84.8006], b: [50, 0, -82.7485], harap: 1.0 },
  { nama: '6', a: [50, -0.9009, -85.5211], b: [50, 0, -82.7485], harap: 1.0 },
  { nama: '7', a: [50, 0, 0], b: [50, -1, 2], harap: 2.3669 },
  { nama: '8', a: [50, -1, 2], b: [50, 0, 0], harap: 2.3669 },
  { nama: '9', a: [50, 2.49, -0.001], b: [50, -2.49, 0.0009], harap: 7.1792 },
  { nama: '10', a: [50, 2.49, -0.001], b: [50, -2.49, 0.001], harap: 7.1792 },
  { nama: '11', a: [50, 2.49, -0.001], b: [50, -2.49, 0.0011], harap: 7.2195 },
  { nama: '12', a: [50, 2.49, -0.001], b: [50, -2.49, 0.0012], harap: 7.2195 },
  { nama: '13', a: [50, -0.001, 2.49], b: [50, 0.0009, -2.49], harap: 4.8045 },
  { nama: '14', a: [50, -0.001, 2.49], b: [50, 0.001, -2.49], harap: 4.8045 },
  { nama: '15', a: [50, -0.001, 2.49], b: [50, 0.0011, -2.49], harap: 4.7461 },
  { nama: '16', a: [50, 2.5, 0], b: [50, 0, -2.5], harap: 4.3065 },
  { nama: '17', a: [50, 2.5, 0], b: [73, 25, -18], harap: 27.1492 },
  { nama: '18', a: [50, 2.5, 0], b: [61, -5, 29], harap: 22.8977 },
  { nama: '19', a: [50, 2.5, 0], b: [56, -27, -3], harap: 31.903 },
  { nama: '20', a: [50, 2.5, 0], b: [58, 24, 15], harap: 19.4535 },
  { nama: '21', a: [50, 2.5, 0], b: [50, 3.1736, 0.5854], harap: 1.0 },
  { nama: '22', a: [50, 2.5, 0], b: [50, 3.2972, 0], harap: 1.0 },
  { nama: '23', a: [50, 2.5, 0], b: [50, 1.8634, 0.5757], harap: 1.0 },
  { nama: '24', a: [50, 2.5, 0], b: [50, 3.2592, 0.335], harap: 1.0 },
  { nama: '25', a: [60.2574, -34.0099, 36.2677], b: [60.4626, -34.1751, 39.4387], harap: 1.2644 },
  { nama: '26', a: [63.0109, -31.0961, -5.8663], b: [62.8187, -29.7946, -4.0864], harap: 1.263 },
  { nama: '27', a: [61.2901, 3.7196, -5.3901], b: [61.4292, 2.248, -4.962], harap: 1.8731 },
  { nama: '28', a: [35.0831, -44.1164, 3.7933], b: [35.0232, -40.0716, 1.5901], harap: 1.8645 },
  { nama: '29', a: [22.7233, 20.0904, -46.694], b: [23.0331, 14.973, -42.5619], harap: 2.0373 },
  { nama: '30', a: [36.4612, 47.858, 18.3852], b: [36.2715, 50.5065, 21.2231], harap: 1.4146 },
  { nama: '31', a: [90.8027, -2.0831, 1.441], b: [91.1528, -1.6435, 0.0447], harap: 1.4441 },
  { nama: '32', a: [90.9257, -0.5406, -0.9208], b: [88.6381, -0.8985, -0.7239], harap: 1.5381 },
  { nama: '33', a: [6.7747, -0.2908, -2.4247], b: [5.8714, -0.0985, -2.2286], harap: 0.6377 },
  { nama: '34', a: [2.0776, 0.0795, -1.135], b: [0.9033, -0.0636, -0.5514], harap: 0.9082 },
]

describe('rgbKeLab (D65)', () => {
  it('memetakan putih ke L*=100, a*=0, b*=0', () => {
    const lab = rgbKeLab([255, 255, 255])
    expect(lab[0]).toBeCloseTo(100, 2)
    expect(lab[1]).toBeCloseTo(0, 2)
    expect(lab[2]).toBeCloseTo(0, 2)
  })

  it('memetakan merah murni sesuai nilai referensi', () => {
    const lab = rgbKeLab([255, 0, 0])
    expect(lab[0]).toBeCloseTo(53.2408, 2)
    expect(lab[1]).toBeCloseTo(80.0925, 2)
    expect(lab[2]).toBeCloseTo(67.2032, 2)
  })

  it('memetakan hijau dan biru murni sesuai nilai referensi', () => {
    const hijau = rgbKeLab([0, 255, 0])
    expect(hijau[0]).toBeCloseTo(87.7347, 2)
    expect(hijau[1]).toBeCloseTo(-86.1827, 2)
    expect(hijau[2]).toBeCloseTo(83.1793, 2)

    const biru = rgbKeLab([0, 0, 255])
    expect(biru[0]).toBeCloseTo(32.297, 2)
    expect(biru[1]).toBeCloseTo(79.1875, 2)
    expect(biru[2]).toBeCloseTo(-107.8602, 2)
  })

  it('bolak-balik Lab -> RGB mendekati warna asal', () => {
    const warna: Rgb[] = [
      [255, 255, 255],
      [0, 0, 0],
      [255, 0, 0],
      [0, 255, 0],
      [0, 0, 255],
      [128, 128, 128],
      [200, 40, 40],
    ]
    for (const rgb of warna) {
      const balik = labKeRgb(rgbKeLab(rgb))
      expect(balik[0]).toBeCloseTo(rgb[0], -1)
      expect(balik[1]).toBeCloseTo(rgb[1], -1)
      expect(balik[2]).toBeCloseTo(rgb[2], -1)
    }
  })
})

describe('deltaE2000 (34 pasangan uji Sharma)', () => {
  for (const { nama, a, b, harap } of pasanganSharma) {
    it(`pasangan ${nama}`, () => {
      expect(deltaE2000(a, b)).toBeCloseTo(harap, 3)
    })
  }

  it('simetris', () => {
    const a: Lab = [50, 2.6772, -79.7751]
    const b: Lab = [50, 0, -82.7485]
    expect(deltaE2000(a, b)).toBeCloseTo(deltaE2000(b, a), 10)
  })

  it('jarak ke dirinya sendiri = 0', () => {
    expect(deltaE2000([40, 10, -20], [40, 10, -20])).toBe(0)
  })
})

describe('jarakTerdekat', () => {
  const acuan: Lab[] = [rgbKeLab([255, 0, 0]), rgbKeLab([0, 255, 0]), rgbKeLab([0, 0, 255])]

  it('memilih acuan terdekat dan memberi keyakinan tinggi', () => {
    const hasil = jarakTerdekat(rgbKeLab([250, 10, 10]), acuan)
    expect(hasil?.indeks).toBe(0)
    expect(hasil!.keyakinan).toBeGreaterThan(0.5)
  })

  it('keyakinan 1 bila hanya ada satu acuan', () => {
    const hasil = jarakTerdekat([50, 0, 0], [[50, 0, 0]])
    expect(hasil?.keyakinan).toBe(1)
  })

  it('mengembalikan null untuk daftar kosong', () => {
    expect(jarakTerdekat([50, 0, 0], [])).toBeNull()
  })
})
