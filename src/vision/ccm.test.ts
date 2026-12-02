import { describe, expect, it } from 'vitest'
import type { Rgb } from '../types/strip.ts'
import { hitungCcm, pecahkanLinear, terapkanCcm } from './ccm.ts'
import { linearKeSrgb, srgbKeLinear } from './color.ts'

const warnaUji: Rgb[] = [
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
  [128, 128, 128],
  [255, 255, 0],
  [0, 255, 255],
]

describe('pecahkanLinear', () => {
  it('menyelesaikan sistem 2x2 sederhana', () => {
    const hasil = pecahkanLinear(
      [
        [2, 1],
        [1, 3],
      ],
      [5, 10],
    )
    expect(hasil).not.toBeNull()
    expect(hasil![0]).toBeCloseTo(1, 10)
    expect(hasil![1]).toBeCloseTo(3, 10)
  })

  it('mengembalikan null untuk sistem singular', () => {
    expect(
      pecahkanLinear(
        [
          [1, 1],
          [2, 2],
        ],
        [1, 2],
      ),
    ).toBeNull()
  })
})

describe('hitungCcm', () => {
  it('menghasilkan matriks identitas bila terukur = acuan', () => {
    const matriks = hitungCcm(warnaUji.map((c) => ({ terukur: c, acuan: c })))
    expect(matriks).not.toBeNull()
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        expect(matriks![i][j]).toBeCloseTo(i === j ? 1 : 0, 2)
      }
    }
  })

  it('menemukan matriks diagonal untuk skala kanal merah 0.5', () => {
    const pasangan = warnaUji.map((c) => ({
      terukur: c,
      acuan: [
        linearKeSrgb(srgbKeLinear(c[0]) * 0.5),
        c[1],
        c[2],
      ] as Rgb,
    }))
    const matriks = hitungCcm(pasangan)
    expect(matriks).not.toBeNull()
    expect(matriks![0][0]).toBeCloseTo(0.5, 2)
    expect(matriks![0][1]).toBeCloseTo(0, 2)
    expect(matriks![1][1]).toBeCloseTo(1, 2)
    expect(matriks![2][2]).toBeCloseTo(1, 2)
  })

  it('mengembalikan null bila pasangan kurang dari 3', () => {
    expect(hitungCcm([{ terukur: [255, 0, 0], acuan: [255, 0, 0] }])).toBeNull()
  })

  it('mengembalikan null bila pasangan kolinear (singular)', () => {
    const pasangan = [
      { terukur: [100, 100, 100] as Rgb, acuan: [100, 100, 100] as Rgb },
      { terukur: [100, 100, 100] as Rgb, acuan: [100, 100, 100] as Rgb },
      { terukur: [100, 100, 100] as Rgb, acuan: [100, 100, 100] as Rgb },
    ]
    expect(hitungCcm(pasangan)).toBeNull()
  })
})

describe('terapkanCcm', () => {
  it('matriks identitas tidak mengubah data', () => {
    const data = Uint8ClampedArray.from([255, 0, 0, 0, 255, 0, 0, 0, 255])
    const hasil = terapkanCcm(data, [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ])
    expect(Array.from(hasil)).toEqual(Array.from(data))
  })

  it('menurunkan kanal merah sesuai matriks', () => {
    const data = Uint8ClampedArray.from([200, 200, 200])
    const hasil = terapkanCcm(data, [
      [0.5, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ])
    expect(hasil[0]).toBeLessThan(200)
    expect(hasil[1]).toBe(200)
    expect(hasil[2]).toBe(200)
  })
})
