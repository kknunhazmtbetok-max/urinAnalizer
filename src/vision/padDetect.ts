import { luminansi } from '../camera/frameAnalysis.ts'
import type { AreaPanduan } from '../camera/overlayGeometry.ts'

/**
 * Deteksi posisi pad dari garis panduan + projection profile.
 *
 * Alur:
 *  1. Mulai dari posisi tanda pad pada garis panduan (geometri yang sama
 *     dengan overlay kamera).
 *  2. Hitung projection profile: jumlah kecerahan per baris di dalam area strip.
 *     Celah putih antar pad muncul sebagai puncak.
 *  3. Posisi pad = titik tengah di antara dua puncak celah.
 *  4. Bila puncak tidak cukup, fallback ke posisi panduan yang disempurnakan
 *     dengan mencari titik tergelap di sekitar tiap tanda.
 *
 * Fungsi murni, dipakai di Web Worker.
 */

export interface HasilDeteksiPad {
  /** Titik tengah horizontal strip (piksel sumber). */
  x: number
  /** Lebar area strip yang dianalisis. */
  lebar: number
  /** Koordinat Y tiap titik tengah pad, urut atas ke bawah. */
  yPad: number[]
  /** Tinggi kotak pad yang dipakai untuk mengambil warna. */
  tinggiPad: number
  /** Sumber posisi: hasil proyeksi atau fallback panduan. */
  sumber: 'proyeksi' | 'panduan'
}

/**
 * Rata-rata kecerahan per baris pada wilayah tertentu (RGB 3/piksel).
 * Indeks 0 = baris paling atas wilayah.
 */
export function profilKecerahan(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
): Float64Array {
  const kiri = Math.max(0, Math.floor(x0))
  const kanan = Math.min(lebar, Math.floor(x1))
  const atas = Math.max(0, Math.floor(y0))
  const bawah = Math.min(tinggi, Math.floor(y1))
  if (kanan <= kiri || bawah <= atas) return new Float64Array(0)

  const profil = new Float64Array(bawah - atas)
  for (let y = atas; y < bawah; y++) {
    let jumlah = 0
    for (let x = kiri; x < kanan; x++) {
      const i = (y * lebar + x) * 3
      jumlah += luminansi(data[i], data[i + 1], data[i + 2])
    }
    profil[y - atas] = jumlah / (kanan - kiri)
  }
  return profil
}

/** Haluskan profil dengan moving average sederhana. */
export function haluskan(profil: Float64Array, radius = 2): Float64Array {
  if (profil.length === 0 || radius <= 0) return Float64Array.from(profil)
  const keluar = new Float64Array(profil.length)
  for (let i = 0; i < profil.length; i++) {
    let jumlah = 0
    let n = 0
    for (let j = Math.max(0, i - radius); j <= Math.min(profil.length - 1, i + radius); j++) {
      jumlah += profil[j]
      n++
    }
    keluar[i] = jumlah / n
  }
  return keluar
}

/**
 * Cari puncak lokal (indeks) dengan jarak minimum antar puncak.
 * Dipakai untuk menemukan celah putih antar pad.
 */
export function cariPuncak(profil: Float64Array, jarakMin: number): number[] {
  if (profil.length < 3) return []

  let minimum = Infinity
  let maksimum = -Infinity
  for (const nilai of profil) {
    if (nilai < minimum) minimum = nilai
    if (nilai > maksimum) maksimum = nilai
  }
  // Profil hampir datar: tidak ada celah putih yang bisa diandalkan.
  if (maksimum - minimum < 5) return []
  const ambang = minimum + (maksimum - minimum) * 0.25

  const kandidat: number[] = []
  for (let i = 1; i < profil.length - 1; i++) {
    if (
      profil[i] >= profil[i - 1] &&
      profil[i] >= profil[i + 1] &&
      profil[i] >= ambang
    ) {
      kandidat.push(i)
    }
  }

  // Non-maximum suppression: pertahankan puncak tertinggi yang saling berjauhan.
  const diurut = kandidat
    .map((i) => ({ i, nilai: profil[i] }))
    .sort((a, b) => b.nilai - a.nilai)

  const dipilih: number[] = []
  const jarak = Math.max(1, jarakMin)
  for (const k of diurut) {
    if (dipilih.every((p) => Math.abs(p - k.i) >= jarak)) dipilih.push(k.i)
  }
  return dipilih.sort((a, b) => a - b)
}

/** Cari indeks nilai minimum di sekitar `pusat` (dalam radius). */
export function cariLembah(profil: Float64Array, pusat: number, radius: number): number {
  if (profil.length === 0) return 0
  const kiri = Math.max(0, Math.round(pusat - radius))
  const kanan = Math.min(profil.length - 1, Math.round(pusat + radius))
  let terbaik = Math.min(profil.length - 1, Math.max(0, Math.round(pusat)))
  for (let i = kiri; i <= kanan; i++) {
    if (profil[i] < profil[terbaik]) terbaik = i
  }
  return terbaik
}

/**
 * Pusat daerah gelap (pad) di sekitar `pusat`.
 *
 * Menggunakan ambang tengah antara nilai terang dan gelap, lalu melebarkan
 * daerah gelap ke kiri/kanan. Hasilnya titik tengah pad, bukan sekadar piksel
 * tergelap, sehingga stabil untuk pad berwarna rata.
 */
export function pusatDaerahGelap(profil: Float64Array, pusat: number, radius: number): number {
  if (profil.length === 0) return pusat

  let minimum = Infinity
  let maksimum = -Infinity
  for (const nilai of profil) {
    if (nilai < minimum) minimum = nilai
    if (nilai > maksimum) maksimum = nilai
  }
  if (maksimum - minimum < 5) return pusat

  const ambang = minimum + (maksimum - minimum) * 0.5
  const batasKiri = Math.max(0, Math.round(pusat - radius))
  const batasKanan = Math.min(profil.length - 1, Math.round(pusat + radius))
  let mulai = Math.min(profil.length - 1, Math.max(0, Math.round(pusat)))

  if (profil[mulai] >= ambang) {
    let terbaik = mulai
    for (let i = batasKiri; i <= batasKanan; i++) {
      if (profil[i] < profil[terbaik]) terbaik = i
    }
    mulai = terbaik
  }
  if (profil[mulai] >= ambang) return pusat

  let kiri = mulai
  let kanan = mulai
  while (kiri > batasKiri && profil[kiri - 1] < ambang) kiri--
  while (kanan < batasKanan && profil[kanan + 1] < ambang) kanan++
  return (kiri + kanan) / 2
}

/**
 * Deteksi posisi pad.
 *
 * @param panduan Geometri garis panduan (koordinat piksel sumber).
 * @param jumlahPad Jumlah pad dari konfigurasi merek.
 */
export function deteksiPad(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  panduan: AreaPanduan,
  jumlahPad = panduan.yPad.length,
): HasilDeteksiPad {
  const n = Math.max(1, Math.min(jumlahPad, panduan.yPad.length || jumlahPad))
  const panduanY = panduan.yPad.slice(0, n)
  if (panduanY.length === 0) {
    return { x: panduan.x, lebar: panduan.lebar, yPad: [], tinggiPad: 0, sumber: 'panduan' }
  }

  const spasi =
    panduanY.length > 1
      ? (panduanY[panduanY.length - 1] - panduanY[0]) / (panduanY.length - 1)
      : Math.max(4, tinggi * 0.05)

  const yAtas = Math.max(0, panduanY[0] - spasi / 2)
  const yBawah = Math.min(tinggi, panduanY[panduanY.length - 1] + spasi / 2)
  const x0 = panduan.x - panduan.lebar / 2
  const x1 = panduan.x + panduan.lebar / 2

  const profil = haluskan(
    profilKecerahan(data, lebar, tinggi, x0, x1, yAtas, yBawah),
    Math.max(1, Math.round(spasi * 0.05)),
  )

  const radiusCari = Math.max(1, Math.round(spasi * 0.2))
  const radiusGelap = Math.max(radiusCari, Math.round(spasi * 0.45))
  const puncak = cariPuncak(profil, Math.max(2, spasi * 0.45))

  // Posisi celah yang diharapkan: atas strip, antar pad, bawah strip.
  const celahHarap: number[] = [0]
  for (let i = 0; i < n - 1; i++) celahHarap.push((panduanY[i] + panduanY[i + 1]) / 2 - yAtas)
  celahHarap.push(Math.max(0, profil.length - 1))

  const dipakai = new Set<number>()
  const celahTerpilih: number[] = []
  for (const harap of celahHarap) {
    let terbaik = -1
    let jarakTerbaik = Infinity
    for (const p of puncak) {
      if (dipakai.has(p)) continue
      const jarak = Math.abs(p - harap)
      if (jarak < jarakTerbaik) {
        jarakTerbaik = jarak
        terbaik = p
      }
    }
    if (terbaik >= 0) {
      dipakai.add(terbaik)
      celahTerpilih.push(terbaik)
    }
  }

  let yPad: number[] | null = null
  if (celahTerpilih.length === n + 1) {
    celahTerpilih.sort((a, b) => a - b)
    const kandidat: number[] = []
    for (let i = 0; i < n; i++) {
      kandidat.push((celahTerpilih[i] + celahTerpilih[i + 1]) / 2 + yAtas)
    }
    const masukAkal = kandidat.every(
      (y, i) => Math.abs(y - panduanY[i]) <= spasi * 0.5 && (i === 0 || y > kandidat[i - 1]),
    )
    if (masukAkal) yPad = kandidat
  }

  const sumber: 'proyeksi' | 'panduan' = yPad ? 'proyeksi' : 'panduan'
  const dasar = yPad ?? panduanY

  // Penyempurnaan akhir: pusatkan tiap titik ke tengah daerah gelap (pad).
  const disempurnakan = dasar.map((y) => {
    const relatif = y - yAtas
    return pusatDaerahGelap(profil, relatif, radiusGelap) + yAtas
  })

  return {
    x: panduan.x,
    lebar: panduan.lebar,
    yPad: disempurnakan,
    tinggiPad: Math.max(2, spasi * 0.7),
    sumber,
  }
}
