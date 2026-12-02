/**
 * Analisis frame untuk indikator kualitas live.
 *
 * Fungsi-fungsi di sini MURNI: menerima data piksel, mengembalikan angka.
 * Tidak menyentuh canvas/DOM, sehingga mudah diuji.
 *
 * Konvensi: piksel datang sebagai array RGB 8-bit (data RGB), 3 komponen
 * per piksel, urutan baris dari atas ke bawah.
 */

export interface Rgb {
  r: number
  g: number
  b: number
}

/** Statistik luminance sebuah gambar. */
export interface StatistikLuminance {
  /** Rata-rata luminansi 0..255. */
  rata: number
  /** Persentil 5 (bayangan gelap). */
  persentil5: number
  /** Persentil 95 (area terang/pantulan). */
  persentil95: number
  /** Persentase piksel dengan luminansi > 250 (glare). */
  persenGlare: number
  /** Persentase piksel dengan luminansi < 25 (sangat gelap). */
  persenGelap: number
}

/** Hitung luminansi (Rec. 709) dari komponen RGB. */
export function luminansi(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Statistik luminance untuk sekumpulan piksel.
 * `data` berisi komponen RGB berurutan (3 per piksel).
 */
export function statistikLuminance(data: Uint8ClampedArray | Uint8Array): StatistikLuminance {
  const jumlahPiksel = Math.floor(data.length / 3)
  if (jumlahPiksel === 0) {
    return { rata: 0, persentil5: 0, persentil95: 0, persenGlare: 0, persenGelap: 0 }
  }

  const lum = new Float32Array(jumlahPiksel)
  let jumlah = 0
  let glare = 0
  let gelap = 0

  for (let i = 0; i < jumlahPiksel; i++) {
    const l = luminansi(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])
    lum[i] = l
    jumlah += l
    if (l > 250) glare++
    if (l < 25) gelap++
  }

  // Persentil: salin lalu urutkan (frame kecil, jadi cukup murah).
  const terurut = Float32Array.from(lum).sort()
  const indeks = (p: number) =>
    Math.min(terurut.length - 1, Math.max(0, Math.round((terurut.length - 1) * p)))

  return {
    rata: jumlah / jumlahPiksel,
    persentil5: terurut[indeks(0.05)],
    persentil95: terurut[indeks(0.95)],
    persenGlare: (glare / jumlahPiksel) * 100,
    persenGelap: (gelap / jumlahPiksel) * 100,
  }
}

/**
 * Varian Laplacian 2D pada citra grayscale — ukuran ketajaman.
 *
 * Nilai rendah = gambar blur, nilai tinggi = tajam.
 * Kernel Laplacian 3x3: [0,1,0; 1,-4,1; 0,1,0].
 */
export function varianLaplacian(
  data: Uint8ClampedArray | Uint8Array,
  lebar: number,
  tinggi: number,
): number {
  if (lebar < 3 || tinggi < 3 || data.length < lebar * tinggi * 3) return 0

  const gray = new Float32Array(lebar * tinggi)
  for (let i = 0; i < lebar * tinggi; i++) {
    gray[i] = luminansi(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])
  }

  let jumlah = 0
  let jumlahKuadrat = 0
  let n = 0
  for (let y = 1; y < tinggi - 1; y++) {
    for (let x = 1; x < lebar - 1; x++) {
      const i = y * lebar + x
      const lap = gray[i - lebar] + gray[i + lebar] + gray[i - 1] + gray[i + 1] - 4 * gray[i]
      jumlah += lap
      jumlahKuadrat += lap * lap
      n++
    }
  }
  if (n === 0) return 0
  const rerata = jumlah / n
  return jumlahKuadrat / n - rerata * rerata
}

/**
 * Ambil patch abu-abu (kartu referensi) dari sebuah wilayah.
 * Mengembalikan RGB rata-rata patch.
 */
export function ambilPatchRata(
  data: Uint8ClampedArray | Uint8Array,
  lebar: number,
  tinggi: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
): Rgb {
  const xMulai = Math.max(0, Math.floor(x0))
  const yMulai = Math.max(0, Math.floor(y0))
  const xAkhir = Math.min(lebar, Math.floor(x0 + w))
  const yAkhir = Math.min(tinggi, Math.floor(y0 + h))

  let r = 0
  let g = 0
  let b = 0
  let n = 0
  for (let y = yMulai; y < yAkhir; y++) {
    for (let x = xMulai; x < xAkhir; x++) {
      const i = (y * lebar + x) * 3
      r += data[i]
      g += data[i + 1]
      b += data[i + 2]
      n++
    }
  }
  if (n === 0) return { r: 0, g: 0, b: 0 }
  return { r: r / n, g: g / n, b: b / n }
}

/**
 * Persentase piksel yang terlalu terang (luminansi > 250) pada sebuah wilayah.
 * Dipakai sebagai deteksi glare pada area pad.
 */
export function persenGlareDaerah(
  data: Uint8ClampedArray | Uint8Array,
  lebar: number,
  tinggi: number,
  x0: number,
  y0: number,
  w: number,
  h: number,
): number {
  const xMulai = Math.max(0, Math.floor(x0))
  const yMulai = Math.max(0, Math.floor(y0))
  const xAkhir = Math.min(lebar, Math.floor(x0 + w))
  const yAkhir = Math.min(tinggi, Math.floor(y0 + h))
  if (xAkhir <= xMulai || yAkhir <= yMulai) return 0

  let glare = 0
  let total = 0
  for (let y = yMulai; y < yAkhir; y++) {
    for (let x = xMulai; x < xAkhir; x++) {
      const i = (y * lebar + x) * 3
      const l = luminansi(data[i], data[i + 1], data[i + 2])
      if (l > 250) glare++
      total++
    }
  }
  return total > 0 ? (glare / total) * 100 : 0
}
