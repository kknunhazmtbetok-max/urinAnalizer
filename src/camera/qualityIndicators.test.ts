import { describe, expect, it } from 'vitest'
import {
  AMBANG_DEFAULT,
  gabungIndikator,
  indikatorBelumSiap,
  nilaiCahaya,
  nilaiFokus,
  nilaiKartu,
  nilaiPosisi,
  shutterAktif,
} from './qualityIndicators.ts'
import { statistikLuminance, varianLaplacian } from './frameAnalysis.ts'

/** Buat buffer RGB seragam. */
function bufferSeragam(r: number, g: number, b: number, n = 300) {
  const data = new Uint8ClampedArray(n * n * 3)
  for (let i = 0; i < n * n; i++) {
    data[i * 3] = r
    data[i * 3 + 1] = g
    data[i * 3 + 2] = b
  }
  return data
}

/** Buat citra dengan tepi tajam (bergaya checkerboard) agar varian Laplacian tinggi. */
function citeraTajam(lebar = 64, tinggi = 64) {
  const data = new Uint8ClampedArray(lebar * tinggi * 3)
  for (let y = 0; y < tinggi; y++) {
    for (let x = 0; x < lebar; x++) {
      const v = (x + y) % 2 === 0 ? 20 : 235
      const i = (y * lebar + x) * 3
      data[i] = v
      data[i + 1] = v
      data[i + 2] = v
    }
  }
  return data
}

describe('statistikLuminance', () => {
  it('menghitung rata-rata luminance', () => {
    const s = statistikLuminance(bufferSeragam(128, 128, 128))
    expect(s.rata).toBeCloseTo(128, 1)
    expect(s.persenGlare).toBe(0)
  })

  it('mendeteksi piksel glare', () => {
    const data = bufferSeragam(255, 255, 255)
    const s = statistikLuminance(data)
    expect(s.persenGlare).toBe(100)
  })

  it('mendeteksi piksel sangat gelap', () => {
    const s = statistikLuminance(bufferSeragam(0, 0, 0))
    expect(s.persenGelap).toBe(100)
  })

  it('menangani buffer kosong', () => {
    const s = statistikLuminance(new Uint8ClampedArray(0))
    expect(s.rata).toBe(0)
  })
})

describe('varianLaplacian', () => {
  it('memberi nilai tinggi pada citera tajam', () => {
    const d = citeraTajam()
    const varian = varianLaplacian(d, 64, 64)
    expect(varian).toBeGreaterThan(1000)
  })

  it('memberi nilai mendekati nol pada citera rata', () => {
    const d = bufferSeragam(120, 120, 120, 64)
    expect(varianLaplacian(d, 64, 64)).toBeLessThan(1)
  })

  it('mengembalikan 0 untuk ukuran tidak valid', () => {
    expect(varianLaplacian(new Uint8ClampedArray(0), 0, 0)).toBe(0)
  })
})

describe('nilaiCahaya', () => {
  it('menolak cahaya terlalu gelap', () => {
    const n = nilaiCahaya(bufferSeragam(10, 10, 10))
    expect(n.status).toBe('bad')
    expect(n.pesan).toContain('gelap')
  })

  it('menolak cahaya terlalu terang', () => {
    const n = nilaiCahaya(bufferSeragam(250, 250, 250))
    expect(n.status).toBe('bad')
  })

  it('menerima cahaya pada rentang wajar', () => {
    const n = nilaiCahaya(bufferSeragam(150, 150, 150))
    expect(n.status).toBe('ok')
  })
})

describe('nilaiFokus', () => {
  it('menolak gambar blur', () => {
    const n = nilaiFokus(bufferSeragam(120, 120, 120, 64), 64, 64)
    expect(n.status).toBe('bad')
    expect(n.pesan).toContain('tajam')
  })

  it('menerima gambar tajam', () => {
    const n = nilaiFokus(citeraTajam(), 64, 64)
    expect(n.status).toBe('ok')
  })
})

describe('nilaiPosisi', () => {
  it('menolak strip yang jauh dari garis panduan', () => {
    const n = nilaiPosisi(40)
    expect(n.status).toBe('bad')
    expect(n.pesan).toContain('lurus')
  })

  it('menerima strip yang lurus', () => {
    expect(nilaiPosisi(3).status).toBe('ok')
  })

  it('status unknown bila strip belum terdeteksi', () => {
    expect(nilaiPosisi(null).status).toBe('unknown')
  })
})

describe('nilaiKartu', () => {
  it('menolak kartu yang belum terdeteksi', () => {
    const n = nilaiKartu(null)
    expect(n.status).toBe('bad')
    expect(n.pesan).toContain('Kartu')
  })

  it('menerima selisih patch putih kecil', () => {
    expect(nilaiKartu(3).status).toBe('ok')
  })

  it('memberi peringatan bila selisih besar', () => {
    const n = nilaiKartu(30)
    expect(n.status).toBe('warn')
  })
})

describe('shutterAktif', () => {
  const semuaOk = gabungIndikator(
    nilaiPosisi(2),
    nilaiCahaya(bufferSeragam(150, 150, 150)),
    nilaiFokus(citeraTajam(), 64, 64),
    nilaiKartu(2),
  )

  it('aktif bila semua indikator hijau', () => {
    expect(shutterAktif(semuaOk)).toBe(true)
  })

  it('nonaktif bila satu indikator belum hijau', () => {
    const satuBuruk = gabungIndikator(
      nilaiPosisi(2),
      nilaiCahaya(bufferSeragam(150, 150, 150)),
      nilaiFokus(citeraTajam(), 64, 64),
      nilaiKartu(null),
    )
    expect(shutterAktif(satuBuruk)).toBe(false)
  })

  it('mendaftarkan indikator yang belum siap', () => {
    const satuBuruk = gabungIndikator(
      nilaiPosisi(50),
      nilaiCahaya(bufferSeragam(150, 150, 150)),
      nilaiFokus(citeraTajam(), 64, 64),
      nilaiKartu(null),
    )
    const belum = indikatorBelumSiap(satuBuruk)
    expect(belum.map((b) => b.nama)).toEqual(['posisi', 'kartu'])
  })

  it('ambang default punya batas yang masuk akal', () => {
    expect(AMBANG_DEFAULT.varianLaplacianMin).toBeGreaterThan(0)
    expect(AMBANG_DEFAULT.luminansiMin).toBeLessThan(AMBANG_DEFAULT.luminansiMaks)
  })
})
