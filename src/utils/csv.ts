import type { ResearchRecord, ScanRecord } from '../data/db.ts'

/**
 * Ekspor CSV tanpa dependensi.
 *
 * - Pemisah koma, akhir baris CRLF, BOM UTF-8 agar terbaca di Excel.
 * - Selalu mengutip teks yang mengandung koma, kutip, atau baris baru.
 * - Teks yang diawali `= + - @` diberi awalan apostrof untuk mencegah
 *   formula injection saat berkas dibuka di spreadsheet.
 */

export type CsvValue = string | number | boolean | null | undefined

const AWALAN_BERBAHAYA = /^[=+@\t\r]|^-(?!\s|$)/

/** Escape satu nilai CSV. */
export function escapeCsv(nilai: CsvValue): string {
  if (nilai === null || nilai === undefined) return ''
  if (typeof nilai === 'number') return Number.isFinite(nilai) ? String(nilai) : ''
  if (typeof nilai === 'boolean') return nilai ? 'true' : 'false'

  let teks = nilai
  if (AWALAN_BERBAHAYA.test(teks)) teks = `'${teks}`
  if (/[",\r\n]/.test(teks)) teks = `"${teks.replace(/"/g, '""')}"`
  return teks
}

/** Susun dokumen CSV lengkap dari header dan baris. */
export function buatCsv(header: readonly string[], rows: readonly (readonly CsvValue[])[]): string {
  const baris = [header.map(escapeCsv).join(','), ...rows.map((row) => row.map(escapeCsv).join(','))]
  return `\uFEFF${baris.join('\r\n')}\r\n`
}

const HEADER_RIWAYAT = [
  'nomor_sampel',
  'waktu_iso',
  'merek',
  'versi',
  'pad',
  'parameter',
  'satuan',
  'hasil',
  'nilai',
  'keyakinan',
  'rgb_r',
  'rgb_g',
  'rgb_b',
  'lab_l',
  'lab_a',
  'lab_b',
  'dummy',
] as const

/** CSV seluruh riwayat pemeriksaan (satu baris per pad). */
export function csvRiwayat(scans: readonly ScanRecord[]): string {
  const rows = scans.flatMap((scan) =>
    scan.rows.map((row) => [
      scan.nomorSampel,
      new Date(scan.dibuatPada).toISOString(),
      scan.merek,
      scan.versi,
      row.padId,
      row.parameter,
      row.satuan,
      row.label,
      row.nilai,
      Math.round(row.keyakinan * 1000) / 1000,
      row.rgb[0],
      row.rgb[1],
      row.rgb[2],
      Math.round(row.lab[0] * 100) / 100,
      Math.round(row.lab[1] * 100) / 100,
      Math.round(row.lab[2] * 100) / 100,
      scan.dummy,
    ]),
  )
  return buatCsv(HEADER_RIWAYAT, rows)
}

const HEADER_PENELITIAN = [
  ...HEADER_RIWAYAT,
  'acuan',
  'waktu_baca_detik',
  'catatan',
  'foto_mentah',
] as const

/** CSV seluruh rekaman mode penelitian (satu baris per pad). */
export function csvPenelitian(records: readonly ResearchRecord[]): string {
  const rows = records.flatMap((record) =>
    record.pad.map((row) => [
      record.nomorSampel,
      new Date(record.dibuatPada).toISOString(),
      record.merek,
      record.versi,
      row.padId,
      row.parameter,
      row.satuan,
      row.label,
      row.nilai,
      Math.round(row.keyakinan * 1000) / 1000,
      row.rgb[0],
      row.rgb[1],
      row.rgb[2],
      Math.round(row.lab[0] * 100) / 100,
      Math.round(row.lab[1] * 100) / 100,
      Math.round(row.lab[2] * 100) / 100,
      record.dummy,
      row.acuan,
      row.waktuBacaDetik,
      record.catatan,
      record.fotoMentah != null,
    ]),
  )
  return buatCsv(HEADER_PENELITIAN, rows)
}
