/**
 * Burst capture: ambil beberapa frame berurutan dari video.
 *
 * Strategi: gambar frame ke canvas lalu Salin ke ImageBitmap/ImageData,
 * sehingga frame tidak saling menimpa.
 *
 * Fungsi-fungsi di sini murni atau semi-murni (memakai DOM API canvas)
 * sehingga mudah diuji dengan canvas mock.
 */

/** Jumlah frame default untuk burst capture. */
export const JUMLAH_FRAME_DEFAULT = 7

/** Batas jumlah frame agar memori worker tidak meledak. */
export const JUMLAH_FRAME_MIN = 5
export const JUMLAH_FRAME_MAX = 10

/** Normalisasi jumlah frame ke rentang yang diizinkan. */
export function normalisasiJumlahFrame(n: number): number {
  return Math.min(JUMLAH_FRAME_MAX, Math.max(JUMLAH_FRAME_MIN, Math.round(n)))
}

/**
 * Ambil satu frame dari elemen video ke canvas.
 * Mengembalikan ImageData RGB pada ukuran tertentu.
 */
export function ambilFrame(
  video: HTMLVideoElement,
  lebar: number,
  tinggi: number,
): ImageData | null {
  if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return null

  const canvas = document.createElement('canvas')
  canvas.width = lebar
  canvas.height = tinggi
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  ctx.drawImage(video, 0, 0, lebar, tinggi)
  return ctx.getImageData(0, 0, lebar, tinggi)
}

/**
 * Ambil burst frame berurutan.
 *
 * Frame diambil dengan jeda singkat supaya Exposure/white balance sempat
 * menetap dan frame tidak identik. Hasil dikembalikan sebagai ImageData[]
 * supaya bisa dikirim ke worker lewat structured clone.
 */
export async function ambilBurstFrame(
  video: HTMLVideoElement,
  opsi: {
    lebar?: number
    tinggi?: number
    jumlah?: number
    jedaMs?: number
  } = {},
): Promise<ImageData[]> {
  const lebar = opsi.lebar ?? video.videoWidth
  const tinggi = opsi.tinggi ?? video.videoHeight
  const jumlah = normalisasiJumlahFrame(opsi.jumlah ?? JUMLAH_FRAME_DEFAULT)
  const jedaMs = opsi.jedaMs ?? 120

  const frames: ImageData[] = []
  for (let i = 0; i < jumlah; i++) {
    const frame = ambilFrame(video, lebar, tinggi)
    if (frame) frames.push(frame)
    if (i < jumlah - 1) {
      await tidur(jedaMs)
    }
  }
  return frames
}

/** Tunggu(ms). */
export function tidur(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Ubah satu frame menjadi Blob gambar (JPEG) untuk disimpan di IndexedDB
 * pada mode penelitian. Mengembalikan null bila canvas/toBlob tidak tersedia.
 */
export function frameKeBlob(
  frame: ImageData,
  tipe = 'image/jpeg',
  kualitas = 0.85,
): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = frame.width
  canvas.height = frame.height
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.resolve(null)

  ctx.putImageData(frame, 0, 0)
  if (typeof canvas.toBlob !== 'function') return Promise.resolve(null)

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), tipe, kualitas)
  })
}

/**
 * Rata-ratakan beberapa frame RGB menjadi satu frame RGB.
 *
 * Averaging menurunkan noise sensor dan meratakan AUTO-exposure yang
 * bergeser antar frame. Fungsi murni — dipakai di worker pada Tahap 3,
 * tetapi ditulis di sini agar dapat diuji.
 */
export function rataRataFrame(frames: ImageData[]): ImageData | null {
  if (frames.length === 0) return null
  const { width, height } = frames[0]
  const total = frames.length

  const keluar = new Uint8ClampedArray(width * height * 4)
  // Kumulasi memakai float agar tidak kehilangan presisi.
  const akum = new Float32Array(width * height * 4)

  for (const frame of frames) {
    const d = frame.data
    for (let i = 0; i < d.length; i++) {
      akum[i] += d[i]
    }
  }

  for (let i = 0; i < keluar.length; i++) {
    keluar[i] = Math.round(akum[i] / total)
  }

  return new ImageData(keluar, width, height)
}

/**
 * Ambil patch abu-abu dari kartu referensi (area putih) untuk koreksi
 * white balance. Mengembalikan RGB rata-rata.
 *
 * Patch diambil darikoordinat sumber (dalam piksel video).
 */
export function patchPutih(
  data: Uint8ClampedArray | Uint8Array,
  lebar: number,
  tinggi: number,
  x: number,
  y: number,
  w: number,
  h: number,
): { r: number; g: number; b: number } {
  const xMulai = Math.max(0, Math.floor(x))
  const yMulai = Math.max(0, Math.floor(y))
  const xAkhir = Math.min(lebar, Math.floor(x + w))
  const yAkhir = Math.min(tinggi, Math.floor(y + h))

  let r = 0
  let g = 0
  let b = 0
  let n = 0
  for (let yy = yMulai; yy < yAkhir; yy++) {
    for (let xx = xMulai; xx < xAkhir; xx++) {
      const i = (yy * lebar + xx) * 4
      r += data[i]
      g += data[i + 1]
      b += data[i + 2]
      n++
    }
  }
  if (n === 0) return { r: 255, g: 255, b: 255 }
  return { r: r / n, g: g / n, b: b / n }
}
