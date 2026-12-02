import Dexie, { type EntityTable } from 'dexie'
import type { PadReading, ScanResult } from '../types/strip.ts'

/**
 * Penyimpanan lokal (Tahap 4) memakai Dexie/IndexedDB.
 *
 * Dua tabel:
 *  - `scans`      : hasil pemeriksaan, termasuk foto mentah bila mode penelitian aktif.
 *  - `penelitian` : rekaman mode penelitian (nilai acuan manual + waktu baca).
 *
 * Tidak ada backend. Semua data tetap di perangkat pengguna dan bisa dihapus
 * dengan membersihkan data situs di browser.
 */

/** Hasil pemeriksaan yang disimpan di perangkat. */
export interface ScanRecord extends ScanResult {
  /**
   * Foto mentah hasil burst pertama (JPEG) bila mode penelitian aktif saat
   * pemindaian. Disimpan agar bisa dibandingkan dengan hasil alat acuan.
   */
  fotoMentah?: Blob | null
}

/** Satu baris pad pada rekaman penelitian. */
export interface ResearchPadRecord extends PadReading {
  /** Hasil pembacaan alat acuan yang diisi manual. */
  acuan: string
  /** Waktu baca pad dalam detik (input manual), null bila tidak diisi. */
  waktuBacaDetik: number | null
}

/** Rekaman mode penelitian untuk satu hasil pemeriksaan. */
export interface ResearchRecord {
  /** Id tetap per hasil: `riset-<scanId>`, sehingga simpan ulang memperbarui. */
  id: string
  scanId: string
  nomorSampel: string
  merek: string
  versi: string
  /** Epoch ms waktu pemeriksaan asli. */
  dibuatPada: number
  dummy: boolean
  catatan: string
  /** Salinan foto mentah dari hasil pemeriksaan. */
  fotoMentah?: Blob | null
  pad: ResearchPadRecord[]
  /** Epoch ms saat rekaman penelitian disimpan. */
  dibuatRekamPada: number
}

class StripScanDatabase extends Dexie {
  scans!: EntityTable<ScanRecord, 'id'>
  penelitian!: EntityTable<ResearchRecord, 'id'>

  constructor() {
    super('stripscan')
    this.version(1).stores({
      scans: 'id, nomorSampel, dibuatPada, merek',
      penelitian: 'id, scanId, dibuatPada',
    })
  }
}

export const db = new StripScanDatabase()

/** Simpan (atau perbarui) satu hasil pemeriksaan. */
export async function simpanScan(record: ScanRecord): Promise<void> {
  await db.scans.put(record)
}

/** Ambil satu hasil berdasarkan id. */
export async function ambilScan(id: string): Promise<ScanRecord | undefined> {
  return db.scans.get(id)
}

/** Semua hasil, terbaru lebih dulu. */
export async function daftarScan(): Promise<ScanRecord[]> {
  return db.scans.orderBy('dibuatPada').reverse().toArray()
}

/** Hasil terbaru (dipakai Mode Penelitian setelah halaman dimuat ulang). */
export async function ambilScanTerbaru(): Promise<ScanRecord | undefined> {
  return db.scans.orderBy('dibuatPada').last()
}

/**
 * Hapus hasil beserta rekaman penelitian yang terkait.
 * Belum dipakai di UI, disediakan untuk pengelolaan penyimpanan.
 */
export async function hapusScan(id: string): Promise<void> {
  await db.transaction('rw', db.scans, db.penelitian, async () => {
    await db.scans.delete(id)
    await db.penelitian.where('scanId').equals(id).delete()
  })
}

/** Simpan (atau perbarui) rekaman penelitian. */
export async function simpanPenelitian(record: ResearchRecord): Promise<void> {
  await db.penelitian.put(record)
}

/** Rekaman penelitian untuk satu hasil. */
export async function ambilPenelitian(scanId: string): Promise<ResearchRecord | undefined> {
  return db.penelitian.where('scanId').equals(scanId).first()
}

/** Semua rekaman penelitian, terbaru lebih dulu. */
export async function daftarPenelitian(): Promise<ResearchRecord[]> {
  return db.penelitian.orderBy('dibuatPada').reverse().toArray()
}

/** Hapus seluruh data lokal (hasil + penelitian). */
export async function hapusSemuaData(): Promise<void> {
  await db.transaction('rw', db.scans, db.penelitian, async () => {
    await db.scans.clear()
    await db.penelitian.clear()
  })
}

/** Ubah input teks waktu baca menjadi angka detik yang valid. */
export function parseWaktuBaca(nilai: string | undefined): number | null {
  if (nilai === undefined) return null
  const teks = nilai.trim().replace(',', '.')
  if (teks === '') return null
  const angka = Number(teks)
  if (!Number.isFinite(angka) || angka < 0) return null
  return angka
}

export interface InputPenelitian {
  scan: ScanRecord
  catatan: string
  /** Peta padId -> hasil alat acuan. */
  acuan: Record<string, string>
  /** Peta padId -> waktu baca dalam detik (teks input). */
  waktuBaca: Record<string, string>
  /** Untuk uji deterministik. */
  sekarang?: number
}

/**
 * Bangun rekaman penelitian dari hasil pemeriksaan + input manual.
 * Fungsi murni supaya mudah diuji.
 */
export function buatRecordPenelitian(input: InputPenelitian): ResearchRecord {
  const { scan, catatan, acuan, waktuBaca } = input
  return {
    id: `riset-${scan.id}`,
    scanId: scan.id,
    nomorSampel: scan.nomorSampel,
    merek: scan.merek,
    versi: scan.versi,
    dibuatPada: scan.dibuatPada,
    dummy: scan.dummy,
    catatan: catatan.trim(),
    fotoMentah: scan.fotoMentah ?? null,
    pad: scan.rows.map((row) => ({
      ...row,
      acuan: (acuan[row.padId] ?? '').trim(),
      waktuBacaDetik: parseWaktuBaca(waktuBaca[row.padId]),
    })),
    dibuatRekamPada: input.sekarang ?? Date.now(),
  }
}
