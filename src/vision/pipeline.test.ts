import { describe, expect, it } from 'vitest'
import { hitungPanduan } from '../camera/overlayGeometry.ts'
import type { Rgb, StripConfig } from '../types/strip.ts'
import { rgbKeLab } from './color.ts'
import { prosesBaca } from './pipeline.ts'
import type { FrameRgba } from './pixels.ts'

const LEBAR = 480
const TINGGI = 800
const WARNA_PAD: Rgb[] = [
  [200, 40, 40],
  [40, 180, 60],
  [50, 70, 200],
]
const LABEL = ['Merah', 'Hijau', 'Biru']

function batasi(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

/** Frame sintetis: 3 pad berwarna, celah putih, kartu putih, tekstur halus. */
function buatFrame(): FrameRgba {
  const panduan = hitungPanduan(LEBAR, TINGGI, { jumlahPad: 3 })
  const spasi = (panduan.yPad[2] - panduan.yPad[0]) / 2
  const data = new Uint8ClampedArray(LEBAR * TINGGI * 4)

  const kiri = panduan.x - panduan.lebar / 2
  const kanan = panduan.x + panduan.lebar / 2
  const yAtas = panduan.yPad[0] - spasi / 2
  const yBawah = panduan.yPad[2] + spasi / 2
  const kartu = panduan.bingkaiKartu

  for (let y = 0; y < TINGGI; y++) {
    for (let x = 0; x < LEBAR; x++) {
      const diKartu =
        x >= kartu.x &&
        x < kartu.x + kartu.lebar &&
        y >= kartu.y &&
        y < kartu.y + kartu.tinggi

      let rgb: Rgb = [240, 240, 240]
      if (!diKartu) {
        for (let i = 0; i < WARNA_PAD.length; i++) {
          if (x >= kiri && x < kanan && Math.abs(y - panduan.yPad[i]) <= spasi * 0.4) {
            rgb = WARNA_PAD[i]
          }
        }
      }

      // Tekstur kecil di area strip supaya lolos gerbang blur.
      if (x >= kiri && x < kanan && y >= yAtas && y <= yBawah) {
        const n = (x + y) % 2 === 0 ? 8 : -8
        rgb = [batasi(rgb[0] + n), batasi(rgb[1] + n), batasi(rgb[2] + n)]
      }

      const i = (y * LEBAR + x) * 4
      data[i] = rgb[0]
      data[i + 1] = rgb[1]
      data[i + 2] = rgb[2]
      data[i + 3] = 255
    }
  }

  return { data, lebar: LEBAR, tinggi: TINGGI }
}

const cfg: StripConfig = {
  merek: 'Merek Uji',
  versi: 'uji-v1',
  jumlahPad: 3,
  dummy: true,
  pad: WARNA_PAD.map((rgb, i) => ({
    id: `P${i + 1}`,
    parameter: LABEL[i],
    satuan: '-',
    tingkat: [{ label: LABEL[i], lab: rgbKeLab(rgb), nilai: i + 1 }],
  })),
}

describe('prosesBaca', () => {
  it('membaca seluruh pad dari frame sintetis', () => {
    const hasil = prosesBaca({
      frames: [buatFrame()],
      strip: cfg,
      nomorSampel: '000042',
    })

    expect(hasil.ok).toBe(true)
    expect(hasil.pesan).toBeNull()
    expect(hasil.hasil).not.toBeNull()
    expect(hasil.hasil!.nomorSampel).toBe('000042')
    expect(hasil.hasil!.merek).toBe('Merek Uji')
    expect(hasil.hasil!.versi).toBe('uji-v1')
    expect(hasil.hasil!.dummy).toBe(true)
    expect(hasil.hasil!.rows).toHaveLength(3)
    expect(hasil.hasil!.rows.map((r) => r.label)).toEqual(LABEL)
    expect(hasil.hasil!.rows.map((r) => r.padId)).toEqual(['P1', 'P2', 'P3'])
    for (const row of hasil.hasil!.rows) {
      expect(row.keyakinan).toBe(1)
    }
    expect(hasil.metrik).not.toBeNull()
    expect(hasil.metrik!.whiteBalance.r).toBeCloseTo(1, 2)
    expect(hasil.metrik!.sumberPosisi).toBe('proyeksi')
  })

  it('menolak permintaan tanpa frame', () => {
    const hasil = prosesBaca({ frames: [], strip: cfg, nomorSampel: '000001' })
    expect(hasil.ok).toBe(false)
    expect(hasil.pesan).toContain('Tidak ada frame')
  })

  it('menolak frame buram dengan pesan spesifik', () => {
    const datar: FrameRgba = {
      data: new Uint8ClampedArray(LEBAR * TINGGI * 4).fill(180),
      lebar: LEBAR,
      tinggi: TINGGI,
    }
    const hasil = prosesBaca({ frames: [datar], strip: cfg, nomorSampel: '000002' })
    expect(hasil.ok).toBe(false)
    expect(hasil.pesan).toContain('buram')
    expect(hasil.hasil).toBeNull()
  })

  it('menolak ukuran frame tidak konsisten', () => {
    const a = buatFrame()
    const b: FrameRgba = { data: new Uint8ClampedArray(4), lebar: 1, tinggi: 1 }
    const hasil = prosesBaca({ frames: [a, b], strip: cfg, nomorSampel: '000003' })
    expect(hasil.ok).toBe(false)
    expect(hasil.pesan).toContain('tidak konsisten')
  })
})
