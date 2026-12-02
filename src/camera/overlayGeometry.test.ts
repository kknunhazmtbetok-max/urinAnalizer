import { describe, expect, it } from 'vitest'
import {
  hitungPanduan,
  hitungViewport,
  keViewport,
  posisiTandaPad,
} from './overlayGeometry.ts'

describe('hitungPanduan', () => {
  const lebar = 1280
  const tinggi = 720

  it('menempatkan garis vertikal tepat di tengah frame', () => {
    const p = hitungPanduan(lebar, tinggi, { jumlahPad: 11 })
    expect(p.x).toBe(640)
  })

  it('membuat sejumlah tanda pad sesuai konfigurasi merek', () => {
    expect(hitungPanduan(lebar, tinggi, { jumlahPad: 11 }).yPad).toHaveLength(11)
    expect(hitungPanduan(lebar, tinggi, { jumlahPad: 8 }).yPad).toHaveLength(8)
  })

  it('menyusun tanda pad urut dari atas ke bawah', () => {
    const p = hitungPanduan(lebar, tinggi, { jumlahPad: 11 })
    for (let i = 1; i < p.yPad.length; i++) {
      expect(p.yPad[i]).toBeGreaterThan(p.yPad[i - 1])
    }
  })

  it('menjaga tanda pad tetap di dalam frame', () => {
    const p = hitungPanduan(lebar, tinggi, { jumlahPad: 11 })
    for (const y of p.yPad) {
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(tinggi)
    }
  })

  it('menempatkan bingkai kartu di sisi kiri strip, sejajar vertikal', () => {
    const p = hitungPanduan(lebar, tinggi, { jumlahPad: 11 })
    // Kartu di kiri garis tengah.
    expect(p.bingkaiKartu.x + p.bingkaiKartu.lebar).toBeLessThan(p.x)
    // Bingkai kartu tidak keluar frame.
    expect(p.bingkaiKartu.x).toBeGreaterThanOrEqual(0)
    expect(p.bingkaiKartu.y).toBeGreaterThanOrEqual(0)
    expect(p.bingkaiKartu.y + p.bingkaiKartu.tinggi).toBeLessThanOrEqual(tinggi)
  })

  it('menangani jumlah pad nol tanpa error', () => {
    const p = hitungPanduan(lebar, tinggi, { jumlahPad: 0 })
    expect(p.yPad).toHaveLength(0)
  })
})

describe('hitungViewport', () => {
  it('menyesuaikan video letterbox di dalam container 16:9', () => {
    // Video 1280x720 ke dalam container 400x600 (lebih tinggi).
    const v = hitungViewport(400, 600, 1280, 720)
    expect(v.lebarVideo).toBe(400)
    expect(v.tinggiVideo).toBe(225)
    expect(v.offsetX).toBe(0)
    expect(v.offsetY).toBeCloseTo((600 - 225) / 2, 5)
  })

  it('menangani ukuran video tidak valid', () => {
    const v = hitungViewport(400, 600, 0, 0)
    expect(v.lebarVideo).toBe(400)
    expect(v.tinggiVideo).toBe(600)
  })
})

describe('keViewport', () => {
  it('memetakan titik sumber ke koordinat layar', () => {
    const v = hitungViewport(400, 225, 1280, 720)
    const p = keViewport(640, 360, v, 1280, 720)
    expect(p.x).toBeCloseTo(200, 5)
    expect(p.y).toBeCloseTo(112.5, 5)
  })
})

describe('posisiTandaPad', () => {
  it('menghasilkan satu posisi per pad', () => {
    const panduan = hitungPanduan(1280, 720, { jumlahPad: 11 })
    const v = hitungViewport(400, 225, 1280, 720)
    const tanda = posisiTandaPad(panduan, v, 1280, 720)
    expect(tanda).toHaveLength(11)
    for (const t of tanda) {
      expect(t.lebar).toBeGreaterThan(0)
      expect(t.tinggi).toBeGreaterThan(0)
    }
  })

  it('menjaga tanda pad tetap di dalam area tampilan', () => {
    const panduan = hitungPanduan(1280, 720, { jumlahPad: 11 })
    const v = hitungViewport(400, 225, 1280, 720)
    const tanda = posisiTandaPad(panduan, v, 1280, 720)
    for (const t of tanda) {
      expect(t.y).toBeGreaterThanOrEqual(0)
      expect(t.y).toBeLessThanOrEqual(v.tinggiVideo)
    }
  })
})
