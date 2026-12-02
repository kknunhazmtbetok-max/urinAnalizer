/** Utilitas tanggal dalam bahasa Indonesia, tanpa dependensi eksternal. */

export interface StatusKedaluwarsa {
  lewat: boolean
  /** Jumlah hari menuju kedaluwarsa; negatif berarti sudah lewat. */
  hariTersisa: number
  pesan: string
}

function parseIso(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!m) return null
  const [, y, mnt, d] = m
  const date = new Date(Number(y), Number(mnt) - 1, Number(d))
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * Hitung status kedaluwarsa terhadap hari ini (mulai tengah malam lokal).
 * Tanggal kedaluwarsa sendiri dianggap masih berlaku sampai akhir hari tersebut.
 */
export function hitungStatusKedaluwarsa(iso: string | null, sekarang = new Date()): StatusKedaluwarsa | null {
  if (!iso) return null
  const target = parseIso(iso)
  if (!target) return null

  const tengahMalam = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate())
  const tengahMalamTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  const msPerHari = 1000 * 60 * 60 * 24
  // Round (bukan ceil) karena selisih antara dua tengah malam berupa kelipatan
  // bulat hari, kecuali pada transisi DST.
  const hariTersisa = Math.round((tengahMalamTarget.getTime() - tengahMalam.getTime()) / msPerHari)

  if (hariTersisa < 0) {
    const lewat = Math.abs(hariTersisa)
    return {
      lewat: true,
      hariTersisa,
      pesan: `Sudah lewat ${lewat} hari. Hasil dari strip ini tidak valid.`,
    }
  }
  if (hariTersisa === 0) {
    return {
      lewat: false,
      hariTersisa,
      pesan: 'Kedaluwarsa hari ini. Sebaiknya gunakan strip baru.',
    }
  }
  return { lewat: false, hariTersisa, pesan: `Kedaluwarsa dalam ${hariTersisa} hari.` }
}

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

/** Format ISO yyyy-mm-dd menjadi "30 Juni 2027". */
export function formatTanggal(iso: string | null): string {
  if (!iso) return '-'
  const d = parseIso(iso)
  if (!d) return iso
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`
}

/** Format timestamp epoch ms menjadi "2 Des 2026, 07.39". */
export function formatWaktu(epochMs: number): string {
  const d = new Date(epochMs)
  const jam = String(d.getHours()).padStart(2, '0')
  const menit = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${BULAN[d.getMonth()].slice(0, 3)} ${d.getFullYear()}, ${jam}.${menit}`
}

/** Format durasi milidetik menjadi "1m 05d" atau "45d". */
export function formatDurasi(ms: number): string {
  const totalDetik = Math.max(0, Math.round(ms / 1000))
  const menit = Math.floor(totalDetik / 60)
  const detik = totalDetik % 60
  if (menit === 0) return `${detik}d`
  return `${menit}m ${String(detik).padStart(2, '0')}d`
}
