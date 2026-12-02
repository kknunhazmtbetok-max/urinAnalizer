import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { getStrip } from './strips.ts'
import { buatHasilDummy, formatNomorSampel } from './dummyResult.ts'
import {
  ambilPenelitian,
  ambilScan,
  ambilScanTerbaru,
  buatRecordPenelitian,
  daftarPenelitian,
  daftarScan,
  db,
  hapusScan,
  hapusSemuaData,
  parseWaktuBaca,
  simpanPenelitian,
  simpanScan,
} from './db.ts'
import type { ScanRecord } from './db.ts'

const cfg = getStrip('merek-a')!

function buatScan(id: string, waktu: number): ScanRecord {
  return {
    ...buatHasilDummy(cfg, 7),
    id,
    nomorSampel: formatNomorSampel(Number(id.replace(/\D/g, '')) || 1),
    dibuatPada: waktu,
  }
}

beforeEach(async () => {
  await db.open()
  await hapusSemuaData()
})

afterAll(() => {
  db.close()
})

describe('penyimpanan Dexie', () => {
  it('menyimpan dan mengambil satu hasil', async () => {
    const scan = buatScan('scan-1', 1000)
    await simpanScan(scan)

    const hasil = await ambilScan('scan-1')
    expect(hasil?.nomorSampel).toBe('000001')
    expect(hasil?.rows).toHaveLength(cfg.jumlahPad)
    expect(hasil?.rows[0].padId).toBe(cfg.pad[0].id)
  })

  it('mengurutkan riwayat dari yang terbaru', async () => {
    await simpanScan(buatScan('scan-1', 1000))
    await simpanScan(buatScan('scan-2', 3000))
    await simpanScan(buatScan('scan-3', 2000))

    const semua = await daftarScan()
    expect(semua.map((s) => s.id)).toEqual(['scan-2', 'scan-3', 'scan-1'])
    expect((await ambilScanTerbaru())?.id).toBe('scan-2')
  })

  it('memperbarui hasil dengan id yang sama (put, bukan duplikat)', async () => {
    await simpanScan(buatScan('scan-1', 1000))
    await simpanScan({ ...buatScan('scan-1', 1500), merek: 'Merek Diperbarui' })

    const semua = await daftarScan()
    expect(semua).toHaveLength(1)
    expect(semua[0].merek).toBe('Merek Diperbarui')
  })

  it('menyimpan rekaman penelitian dan mengambilnya lewat scanId', async () => {
    const scan = buatScan('scan-9', 5000)
    await simpanScan(scan)
    const record = buatRecordPenelitian({
      scan,
      catatan: '  Cahaya ruang laboratorium  ',
      acuan: { [cfg.pad[0].id]: ' Negatif ' },
      waktuBaca: { [cfg.pad[0].id]: '60,5' },
      sekarang: 9000,
    })

    await simpanPenelitian(record)

    const tersimpan = await ambilPenelitian('scan-9')
    expect(tersimpan?.id).toBe('riset-scan-9')
    expect(tersimpan?.catatan).toBe('Cahaya ruang laboratorium')
    expect(tersimpan?.pad[0].acuan).toBe('Negatif')
    expect(tersimpan?.pad[0].waktuBacaDetik).toBe(60.5)
    expect(tersimpan?.dibuatRekamPada).toBe(9000)
    expect(await daftarPenelitian()).toHaveLength(1)
  })

  it('menghapus hasil beserta rekaman penelitian terkait', async () => {
    const scan = buatScan('scan-4', 4000)
    await simpanScan(scan)
    await simpanPenelitian(
      buatRecordPenelitian({ scan, catatan: '', acuan: {}, waktuBaca: {} }),
    )

    await hapusScan('scan-4')

    expect(await ambilScan('scan-4')).toBeUndefined()
    expect(await ambilPenelitian('scan-4')).toBeUndefined()
  })
})

describe('input penelitian', () => {
  it('mengubah waktu baca teks menjadi angka atau null', () => {
    expect(parseWaktuBaca('60')).toBe(60)
    expect(parseWaktuBaca(' 60,5 ')).toBe(60.5)
    expect(parseWaktuBaca('')).toBeNull()
    expect(parseWaktuBaca(undefined)).toBeNull()
    expect(parseWaktuBaca('abc')).toBeNull()
    expect(parseWaktuBaca('-3')).toBeNull()
  })

  it('mengisi acuan kosong dan mempertahankan nilai terbaca', () => {
    const scan = buatScan('scan-5', 1000)
    const record = buatRecordPenelitian({
      scan,
      catatan: '',
      acuan: {},
      waktuBaca: {},
      sekarang: 1,
    })

    expect(record.pad).toHaveLength(scan.rows.length)
    expect(record.pad.every((p) => p.acuan === '')).toBe(true)
    expect(record.pad.every((p) => p.waktuBacaDetik === null)).toBe(true)
    expect(record.pad[1].label).toBe(scan.rows[1].label)
    expect(record.fotoMentah).toBeNull()
  })
})
