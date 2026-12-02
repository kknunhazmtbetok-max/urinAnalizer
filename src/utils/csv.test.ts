import { describe, expect, it } from 'vitest'
import { getStrip } from '../data/strips.ts'
import { buatHasilDummy, formatNomorSampel } from '../data/dummyResult.ts'
import { buatRecordPenelitian } from '../data/db.ts'
import type { ScanRecord } from '../data/db.ts'
import { buatCsv, csvPenelitian, csvRiwayat, escapeCsv } from './csv.ts'

const cfg = getStrip('merek-a')!

function buatScan(): ScanRecord {
  return {
    ...buatHasilDummy(cfg, 3),
    id: 'scan-1',
    nomorSampel: formatNomorSampel(12),
    dibuatPada: new Date(2026, 11, 2, 7, 46).getTime(),
  }
}

describe('escape CSV', () => {
  it('mengutip nilai yang mengandung koma, kutip, dan baris baru', () => {
    expect(escapeCsv('a,b')).toBe('"a,b"')
    expect(escapeCsv('kata "kutip"')).toBe('"kata ""kutip"""')
    expect(escapeCsv('baris\nbaru')).toBe('"baris\nbaru"')
  })

  it('mencegah formula injection pada teks', () => {
    expect(escapeCsv('=1+1')).toBe("'=1+1")
    expect(escapeCsv('+cmd')).toBe("'+cmd")
    expect(escapeCsv('@SUM(A1)')).toBe("'@SUM(A1)")
    expect(escapeCsv('-2+3')).toBe("'-2+3")
  })

  it('tidak mengubah satuan tanda hubung tunggal', () => {
    expect(escapeCsv('-')).toBe('-')
    expect(escapeCsv('- tidak ada')).toBe('- tidak ada')
  })

  it('tidak mengubah angka negatif', () => {
    expect(escapeCsv(-5)).toBe('-5')
    expect(escapeCsv(0)).toBe('0')
    expect(escapeCsv(null)).toBe('')
  })
})

describe('dokumen CSV', () => {
  it('memakai BOM UTF-8 dan akhir baris CRLF', () => {
    const csv = buatCsv(['a', 'b'], [[1, 'dua']])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain('a,b\r\n1,dua\r\n')
  })

  it('mengekspor satu baris per pad untuk riwayat', () => {
    const scan = buatScan()
    const csv = csvRiwayat([scan])
    const baris = csv.trim().split('\r\n')

    expect(baris).toHaveLength(scan.rows.length + 1)
    expect(baris[0]).toContain('nomor_sampel,waktu_iso,merek,versi,pad')
    expect(csv).toContain('000012')
    expect(csv).toContain(scan.rows[0].padId)
    expect(csv).toContain(new Date(scan.dibuatPada).toISOString())
    expect(csv).toContain('true')
  })

  it('menambahkan kolom acuan, waktu baca, catatan, dan foto penelitian', () => {
    const scan: ScanRecord = { ...buatScan(), fotoMentah: new Blob(['foto']) }
    const record = buatRecordPenelitian({
      scan,
      catatan: 'Cahaya 500 lux',
      acuan: { [scan.rows[0].padId]: 'Positif' },
      waktuBaca: { [scan.rows[0].padId]: '60' },
      sekarang: 1,
    })

    const csv = csvPenelitian([record])
    expect(csv).toContain('acuan,waktu_baca_detik,catatan,foto_mentah')
    expect(csv).toContain('Positif,60,Cahaya 500 lux,true')
  })
})
