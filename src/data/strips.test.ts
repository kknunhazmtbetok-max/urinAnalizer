import { describe, expect, it } from 'vitest'
import { getStrip, listStrips, validateStrip } from './strips.ts'

describe('registri strip', () => {
  it('mendaftarkan seluruh merek yang tersedia', () => {
    const strips = listStrips()
    expect(strips.length).toBeGreaterThanOrEqual(2)
    expect(strips.map((s) => s.key)).toContain('merek-a')
    expect(strips.map((s) => s.key)).toContain('merek-b')
  })

  it('jumlah pad pada ringkasan mengikuti berkas konfigurasi', () => {
    const a = getStrip('merek-a')
    const b = getStrip('merek-b')
    expect(a?.jumlahPad).toBe(11)
    expect(b?.jumlahPad).toBe(8)
    // Berbeda jumlah pad membuktikan konfigurasi per merek, bukan hardcode.
    expect(a?.jumlahPad).not.toBe(b?.jumlahPad)
  })

  it('urutan pad diambil dari konfigurasi', () => {
    const a = getStrip('merek-a')
    const b = getStrip('merek-b')
    expect(a?.pad.map((p) => p.id)).toEqual([
      'COLOUR', 'BLD', 'BIL', 'URO', 'KET', 'GLU', 'PRO', 'PH', 'NIT', 'LEU', 'SG',
    ])
    expect(b?.pad.map((p) => p.id)).toEqual([
      'BLD', 'GLU', 'KET', 'PRO', 'PH', 'NIT', 'LEU', 'SG',
    ])
  })

  it('semua merek ditandai dummy pada tahap ini', () => {
    for (const s of listStrips()) {
      expect(s.dummy).toBe(true)
    }
  })
})

describe('validateStrip', () => {
  it('konfigurasi dummy lolos validasi setelah Lab terisi', () => {
    const a = getStrip('merek-a')
    expect(a).toBeDefined()
    expect(validateStrip(a!)).toEqual([])
  })

  it('menandai ketidaksesuaian jumlahPad', () => {
    const a = getStrip('merek-a')!
    const rusak = { ...a, jumlahPad: a.jumlahPad + 1 }
    const errors = validateStrip(rusak)
    expect(errors.some((e) => e.includes('jumlahPad'))).toBe(true)
  })

  it('menandai tingkat tanpa nilai Lab acuan', () => {
    const a = getStrip('merek-a')!
    const rusak = {
      ...a,
      pad: a.pad.map((p, i) =>
        i === 0 ? { ...p, tingkat: [{ label: 'X', lab: [0, 0, 0] as [number, number, number] }] } : p,
      ),
    }
    const errors = validateStrip(rusak)
    expect(errors.some((e) => e.includes('nilai Lab acuan'))).toBe(true)
  })
})
