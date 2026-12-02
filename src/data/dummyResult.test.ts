import { describe, expect, it } from 'vitest'
import { buatHasilDummy, formatNomorSampel } from './dummyResult.ts'
import { getStrip } from './strips.ts'

describe('formatNomorSampel', () => {
  it('mengisi nol di depan hingga 6 digit', () => {
    expect(formatNomorSampel(1)).toBe('000001')
    expect(formatNomorSampel(2)).toBe('000002')
    expect(formatNomorSampel(123456)).toBe('123456')
  })
})

describe('buatHasilDummy', () => {
  const cfg = getStrip('merek-a')!

  it('menghasilkan satu baris per pad', () => {
    const hasil = buatHasilDummy(cfg, 42)
    expect(hasil.rows).toHaveLength(cfg.pad.length)
  })

  it('menentukan keyakinan dalam rentang 0..1', () => {
    const hasil = buatHasilDummy(cfg, 42)
    for (const row of hasil.rows) {
      expect(row.keyakinan).toBeGreaterThanOrEqual(0)
      expect(row.keyakinan).toBeLessThanOrEqual(1)
    }
  })

  it('label yang dipakai selalu ada pada konfigurasi pad', () => {
    const hasil = buatHasilDummy(cfg, 7)
    for (const row of hasil.rows) {
      const pad = cfg.pad.find((p) => p.id === row.padId)
      expect(pad).toBeDefined()
      expect(pad!.tingkat.map((t) => t.label)).toContain(row.label)
    }
  })

  it('deterministik: seed sama menghasilkan hasil sama', () => {
    const a = buatHasilDummy(cfg, 99)
    const b = buatHasilDummy(cfg, 99)
    expect(a.rows.map((r) => r.label)).toEqual(b.rows.map((r) => r.label))
  })

  it('menandai hasil sebagai dummy mengikuti konfigurasi', () => {
    expect(buatHasilDummy(cfg, 1).dummy).toBe(true)
  })
})
