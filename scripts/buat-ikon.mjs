import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

/**
 * Generator ikon PWA tanpa dependensi.
 *
 * Menggambar ikon sederhana (kotak teal + strip putih + 5 blok warna) pada
 * resolusi 4x lalu menurunkannya (supersampling) agar tepi halus.
 *
 * Jalankan: node scripts/buat-ikon.mjs
 */

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..')
const FOLDER = join(AKAR, 'public', 'icons')
mkdirSync(FOLDER, { recursive: true })

const TEAL_ATAS = [20, 184, 166]
const TEAL_BAWAH = [15, 118, 110]
const WARNA_PAD = [
  [217, 119, 6],
  [225, 29, 72],
  [16, 185, 129],
  [37, 99, 235],
  [124, 58, 237],
]

function dalamRoundedRect(px, py, x, y, w, h, r) {
  if (px < x || py < y || px >= x + w || py >= y + h) return false
  const rx = Math.min(r, w / 2)
  const ry = Math.min(r, h / 2)
  let cx = px
  let cy = py
  if (px < x + rx) cx = x + rx
  else if (px > x + w - rx) cx = x + w - rx
  if (py < y + ry) cy = y + ry
  else if (py > y + h - ry) cy = y + h - ry
  const dx = px - cx
  const dy = py - cy
  return dx * dx + dy * dy <= rx * ry
}

function isiRoundedRect(buf, W, x, y, w, h, r, warna) {
  const x0 = Math.max(0, Math.floor(x))
  const y0 = Math.max(0, Math.floor(y))
  const x1 = Math.min(W, Math.ceil(x + w))
  const y1 = Math.min(W, Math.ceil(y + h))
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      if (!dalamRoundedRect(px + 0.5, py + 0.5, x, y, w, h, r)) continue
      const i = (py * W + px) * 4
      buf[i] = warna[0]
      buf[i + 1] = warna[1]
      buf[i + 2] = warna[2]
      buf[i + 3] = 255
    }
  }
}

function gambar(size, maskable) {
  const S = 4
  const W = size * S
  const buf = new Uint8Array(W * W * 4)

  const radius = maskable ? 0 : W * 0.22
  const x0 = maskable ? 0 : W * 0.02
  const ukuran = maskable ? W : W * 0.96
  const y0 = maskable ? 0 : W * 0.02

  // Latar gradien teal dengan sudut membulat (kecuali maskable).
  const x1 = Math.min(W, Math.ceil(x0 + ukuran))
  const y1 = Math.min(W, Math.ceil(y0 + ukuran))
  for (let py = Math.max(0, Math.floor(y0)); py < y1; py++) {
    for (let px = Math.max(0, Math.floor(x0)); px < x1; px++) {
      if (!dalamRoundedRect(px + 0.5, py + 0.5, x0, y0, ukuran, ukuran, radius)) continue
      const t = (py - y0) / ukuran
      const i = (py * W + px) * 4
      buf[i] = Math.round(TEAL_ATAS[0] + (TEAL_BAWAH[0] - TEAL_ATAS[0]) * t)
      buf[i + 1] = Math.round(TEAL_ATAS[1] + (TEAL_BAWAH[1] - TEAL_ATAS[1]) * t)
      buf[i + 2] = Math.round(TEAL_ATAS[2] + (TEAL_BAWAH[2] - TEAL_ATAS[2]) * t)
      buf[i + 3] = 255
    }
  }

  // Strip putih vertikal.
  const lebarStrip = W * (maskable ? 0.16 : 0.19)
  const tinggiStrip = W * (maskable ? 0.56 : 0.62)
  const xStrip = (W - lebarStrip) / 2
  const yStrip = (W - tinggiStrip) / 2
  isiRoundedRect(buf, W, xStrip, yStrip, lebarStrip, tinggiStrip, W * 0.045, [255, 255, 255])

  // Lima blok warna di atas strip.
  const ukuranPad = W * 0.095
  const jarak = (tinggiStrip - ukuranPad * 2) / (WARNA_PAD.length + 1)
  WARNA_PAD.forEach((warna, i) => {
    const py = yStrip + ukuranPad + jarak * (i + 1) - ukuranPad / 2
    const px = (W - ukuranPad) / 2
    isiRoundedRect(buf, W, px, py, ukuranPad, ukuranPad, W * 0.02, warna)
  })

  // Downsample 4x (rata-rata RGBA).
  const hasil = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0
      let g = 0
      let b = 0
      let a = 0
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const i = ((y * S + sy) * W + (x * S + sx)) * 4
          r += buf[i]
          g += buf[i + 1]
          b += buf[i + 2]
          a += buf[i + 3]
        }
      }
      const n = S * S
      const o = (y * size + x) * 4
      hasil[o] = Math.round(r / n)
      hasil[o + 1] = Math.round(g / n)
      hasil[o + 2] = Math.round(b / n)
      hasil[o + 3] = Math.round(a / n)
    }
  }
  return hasil
}

const TABEL_CRC = (() => {
  const tabel = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    tabel[n] = c >>> 0
  }
  return tabel
})()

function crc32(buf) {
  let c = 0xffffffff
  for (const byte of buf) c = TABEL_CRC[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(tipe, data) {
  const panjang = Buffer.alloc(4)
  panjang.writeUInt32BE(data.length, 0)
  const isi = Buffer.concat([Buffer.from(tipe, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(isi), 0)
  return Buffer.concat([panjang, isi, crc])
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0

  const baris = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y++) {
    const offset = y * (size * 4 + 1)
    baris[offset] = 0 // filter none
    Buffer.from(rgba.buffer, rgba.byteOffset + y * size * 4, size * 4).copy(baris, offset + 1)
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(baris, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const daftar = [
  { nama: 'icon-192.png', ukuran: 192, maskable: false },
  { nama: 'icon-512.png', ukuran: 512, maskable: false },
  { nama: 'maskable-512.png', ukuran: 512, maskable: true },
  { nama: 'apple-touch-icon.png', ukuran: 180, maskable: true },
]

for (const { nama, ukuran, maskable } of daftar) {
  const png = encodePng(ukuran, gambar(ukuran, maskable))
  writeFileSync(join(FOLDER, nama), png)
  console.log(`dibuat public/icons/${nama} (${png.length} byte)`)
}
