import type { ScanRecord } from '../data/db.ts'
import { formatWaktu } from './tanggal.ts'

/**
 * Generator PDF ringan tanpa dependensi.
 *
 * Cukup untuk dokumen teks satu kolom: judul, daftar baris, dan footer nomor
 * halaman. Semua teks ditransliterasikan ke ASCII agar aman dengan font
 * standar Helvetica/WinAnsi dan perhitungan offset byte.
 */

export interface PdfBaris {
  teks: string
  ukuran?: number
  tebal?: boolean
  /** Jarak tambahan sebelum baris ini (poin). */
  jarakSebelum?: number
}

const LEBAR_HALAMAN = 595.28
const TINGGI_HALAMAN = 841.89
const MARGIN_X = 48
const BATAS_BAWAH = 64
const Y_AWAL = 795
const LEBAR_TEKS = LEBAR_HALAMAN - MARGIN_X * 2

const encoder = new TextEncoder()

function panjangByte(teks: string): number {
  return encoder.encode(teks).length
}

/** Transliterasi teks ke ASCII agar aman di font standar PDF. */
export function keAscii(teks: string): string {
  return teks
    .replace(/µ/g, 'u')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/·/g, '-')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/×/g, 'x')
    .replace(/°/g, 'deg')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '?')
}

function escapePdf(teks: string): string {
  return keAscii(teks)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

/** Bungkus teks menjadi beberapa baris berdasarkan lebar perkiraan font. */
export function bungkusTeks(teks: string, ukuran: number, lebar = LEBAR_TEKS): string[] {
  const bersih = keAscii(teks).replace(/\s+/g, ' ').trim()
  if (bersih === '') return ['']

  // Helvetica rata-rata ~0.5 em per karakter.
  const maksKarakter = Math.max(12, Math.floor(lebar / (ukuran * 0.5)))
  const kata = bersih.split(' ')
  const hasil: string[] = []
  let baris = ''

  for (const k of kata) {
    if (baris === '') {
      baris = k
    } else if (baris.length + 1 + k.length <= maksKarakter) {
      baris += ` ${k}`
    } else {
      hasil.push(baris)
      baris = k
    }
  }
  if (baris !== '') hasil.push(baris)
  return hasil
}

interface Halaman {
  perintah: string[]
}

/** Bangun dokumen PDF dari judul dan daftar baris. */
export function buatPdf(judul: string, baris: readonly PdfBaris[]): Blob {
  const halaman: Halaman[] = []
  let perintah: string[] = []
  let y = Y_AWAL

  const tutupHalaman = () => {
    if (perintah.length > 0) halaman.push({ perintah })
    perintah = []
    y = Y_AWAL
  }

  const tulis = (teks: string, ukuran: number, tebal: boolean, jarakSebelum = 0) => {
    y -= jarakSebelum
    for (const potongan of bungkusTeks(teks, ukuran)) {
      if (y < BATAS_BAWAH) tutupHalaman()
      perintah.push(
        `BT /${tebal ? 'F2' : 'F1'} ${ukuran} Tf ${MARGIN_X} ${y.toFixed(2)} Td (${escapePdf(potongan)}) Tj ET`,
      )
      y -= ukuran * 1.45
    }
  }

  tulis(judul, 18, true)
  y -= 4
  for (const item of baris) {
    tulis(item.teks, item.ukuran ?? 11, item.tebal ?? false, item.jarakSebelum ?? 0)
  }
  tutupHalaman()

  const totalHalaman = halaman.length
  halaman.forEach((h, i) => {
    h.perintah.push(
      `BT /F1 8 Tf ${MARGIN_X} 30 Td (${escapePdf(`StripScan - halaman ${i + 1} dari ${totalHalaman}`)}) Tj ET`,
    )
  })

  // Objek 1 catalog, 2 pages, 3 font biasa, 4 font tebal, lalu pasangan
  // page + content stream untuk setiap halaman.
  const objek: string[] = []
  objek[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objek[2] = `<< /Type /Pages /Kids [${halaman
    .map((_, i) => `${5 + i * 2} 0 R`)
    .join(' ')}] /Count ${totalHalaman} >>`
  objek[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'
  objek[4] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'

  halaman.forEach((h, i) => {
    const nomorHalaman = 5 + i * 2
    const nomorIsi = 6 + i * 2
    const isi = h.perintah.join('\n')
    objek[nomorHalaman] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LEBAR_HALAMAN} ${TINGGI_HALAMAN}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${nomorIsi} 0 R >>`
    objek[nomorIsi] = `<< /Length ${panjangByte(isi)} >>\nstream\n${isi}\nendstream`
  })

  const jumlahObjek = 4 + totalHalaman * 2
  const offset: number[] = new Array(jumlahObjek + 1)
  let isiPdf = '%PDF-1.4\n'

  for (let i = 1; i <= jumlahObjek; i++) {
    offset[i] = panjangByte(isiPdf)
    isiPdf += `${i} 0 obj\n${objek[i]}\nendobj\n`
  }

  const xref = panjangByte(isiPdf)
  isiPdf += `xref\n0 ${jumlahObjek + 1}\n0000000000 65535 f \n`
  for (let i = 1; i <= jumlahObjek; i++) {
    isiPdf += `${String(offset[i]).padStart(10, '0')} 00000 n \n`
  }
  isiPdf += `trailer\n<< /Size ${jumlahObjek + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`

  return new Blob([isiPdf], { type: 'application/pdf' })
}

/** PDF satu hasil pemeriksaan. */
export function buatPdfHasil(scan: ScanRecord): Blob {
  const baris: PdfBaris[] = [
    { teks: `Nomor sampel: ${scan.nomorSampel}`, ukuran: 13, tebal: true },
    { teks: `Waktu: ${formatWaktu(scan.dibuatPada)}` },
    { teks: `Merek: ${scan.merek}` },
    { teks: `Versi konfigurasi: ${scan.versi}` },
    { teks: `Jumlah pad: ${scan.rows.length}` },
    { teks: `Status peta warna: ${scan.dummy ? 'DUMMY (belum divalidasi)' : 'Tervalidasi'}` },
  ]

  if (scan.dummy) {
    baris.push({
      teks: 'PERINGATAN: peta warna dummy, belum divalidasi. Hasil bukan rujukan klinis.',
      ukuran: 11,
      tebal: true,
      jarakSebelum: 8,
    })
  }

  baris.push({ teks: '', jarakSebelum: 10 })
  baris.push({ teks: 'PAD | HASIL | SATUAN | KEYAKINAN', ukuran: 11, tebal: true })
  for (const row of scan.rows) {
    baris.push({
      teks: `${row.padId} | ${row.label} | ${row.satuan} | ${Math.round(row.keyakinan * 100)}%`,
    })
  }

  baris.push({ teks: '', jarakSebelum: 10 })
  baris.push({ teks: '* Hasil skrining, bukan diagnosis.', ukuran: 10, tebal: true })
  baris.push({
    teks: 'Nilai acuan warna berasal dari konfigurasi strip. Selama dummy=true, hasil belum bermakna klinis.',
    ukuran: 9,
  })

  return buatPdf('StripScan - Hasil Pemeriksaan', baris)
}

/** PDF ringkasan seluruh riwayat. */
export function buatPdfRiwayat(scans: readonly ScanRecord[]): Blob {
  const baris: PdfBaris[] = [
    { teks: `Total: ${scans.length} pemeriksaan` },
    { teks: `Dibuat: ${formatWaktu(Date.now())}` },
    { teks: '', jarakSebelum: 8 },
  ]

  if (scans.length === 0) {
    baris.push({ teks: 'Belum ada riwayat pemeriksaan.' })
  } else {
    baris.push({ teks: 'NOMOR | WAKTU | MEREK | PAD', ukuran: 11, tebal: true })
    for (const scan of scans) {
      baris.push({
        teks: `${scan.nomorSampel} | ${formatWaktu(scan.dibuatPada)} | ${scan.merek} | ${scan.rows.length} pad${scan.dummy ? ' | DUMMY' : ''}`,
      })
    }
  }

  baris.push({ teks: '', jarakSebelum: 10 })
  baris.push({ teks: '* Hasil skrining, bukan diagnosis.', ukuran: 10, tebal: true })
  return buatPdf('StripScan - Riwayat Pemeriksaan', baris)
}
