import { describe, expect, it } from 'vitest'
import { getStrip } from '../data/strips.ts'
import { buatHasilDummy, formatNomorSampel } from '../data/dummyResult.ts'
import type { ScanRecord } from '../data/db.ts'
import { buatPdf, buatPdfHasil, buatPdfRiwayat, bungkusTeks, keAscii } from './pdf.ts'

const cfg = getStrip('merek-a')!

function buatScan(id: string, nomor: number): ScanRecord {
  return {
    ...buatHasilDummy(cfg, nomor),
    id,
    nomorSampel: formatNomorSampel(nomor),
    dibuatPada: new Date(2026, 11, 2, 7, 46).getTime(),
  }
}

describe('teks PDF', () => {
  it('mentransliterasi karakter non-ASCII', () => {
    expect(keAscii('ERY/µL · 60° ≥ 5')).toBe('ERY/uL - 60deg >= 5')
  })

  it('membungkus teks panjang tanpa memotong kata', () => {
    const hasil = bungkusTeks('kata '.repeat(40), 11)
    expect(hasil.length).toBeGreaterThan(1)
    expect(hasil.every((baris) => baris.length <= 90)).toBe(true)
  })
})

describe('dokumen PDF', () => {
  it('membuat PDF valid dengan offset xref yang benar', async () => {
    const blob = buatPdfHasil(buatScan('scan-1', 12))
    expect(blob.type).toBe('application/pdf')

    const teks = await blob.text()
    expect(teks.startsWith('%PDF-1.4')).toBe(true)
    expect(teks).toContain('/Type /Catalog')
    expect(teks).toContain('StripScan - Hasil Pemeriksaan')
    expect(teks).toContain('Nomor sampel: 000012')
    expect(teks).toContain('* Hasil skrining, bukan diagnosis.')
    expect(teks).toContain('DUMMY')
    expect(teks.trimEnd().endsWith('%%EOF')).toBe(true)

    const cocok = /startxref\n(\d+)/.exec(teks)
    expect(cocok).not.toBeNull()
    const offset = Number(cocok![1])
    expect(teks.slice(offset, offset + 4)).toBe('xref')
  })

  it('memuat setiap pad pada PDF hasil', async () => {
    const scan = buatScan('scan-2', 2)
    const teks = await buatPdfHasil(scan).text()
    for (const pad of cfg.pad) {
      expect(teks).toContain(pad.id)
    }
  })

  it('membuat beberapa halaman untuk riwayat panjang', async () => {
    const scans = Array.from({ length: 120 }, (_, i) => buatScan(`scan-${i}`, i + 1))
    const teks = await buatPdfRiwayat(scans).text()
    const count = Number(/\/Count (\d+)/.exec(teks)?.[1])
    expect(count).toBeGreaterThan(1)
    expect(teks).toContain('StripScan - Riwayat Pemeriksaan')
    expect(teks).toContain('Total: 120 pemeriksaan')
    expect(teks).toContain('halaman 1 dari')
  })

  it('menangani judul dan baris kosong', async () => {
    const blob = buatPdf('Judul', [{ teks: '' }, { teks: 'Isi', tebal: true }])
    const teks = await blob.text()
    expect(teks).toContain('(Judul) Tj')
    expect(teks).toContain('(Isi) Tj')
  })
})
