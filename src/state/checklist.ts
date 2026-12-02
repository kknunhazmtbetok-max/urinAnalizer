/** Tipe dan data checklist persiapan (dipisah agar file provider tetap pure-component). */

export type PrepChecklistKey =
  | 'wadah'
  | 'strip'
  | 'kartu'
  | 'cahaya'
  | 'timer'
  | 'kamera'

export interface ChecklistItem {
  key: PrepChecklistKey
  label: string
  hint: string
  done: boolean
}

export const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { key: 'wadah', label: 'Wadah urine bersih', hint: 'Gunakan wadah steril bertutup', done: false },
  { key: 'strip', label: 'Strip masih dalam kemasan', hint: 'Jangan keluar sebelum siap dibaca', done: false },
  { key: 'kartu', label: 'Kartu referensi siap', hint: 'Kartu abu-abu dan hijau untuk koreksi warna', done: false },
  { key: 'cahaya', label: 'Cahaya terang dan merata', hint: 'Hindari bayangan dan pantulan', done: false },
  { key: 'timer', label: 'Timer sudah diaktifkan', hint: 'Hitung waktu baca tiap pad', done: false },
  { key: 'kamera', label: 'Kamera siap', hint: 'Izinkan akses kamera belakang', done: false },
]
