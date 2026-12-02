import { hitungPanduan } from '../camera/overlayGeometry.ts'
import type { Rgb, ScanResult, StripConfig } from '../types/strip.ts'
import { hitungCcm, terapkanCcm } from './ccm.ts'
import type { PasanganCcm } from './ccm.ts'
import { deteksiPad } from './padDetect.ts'
import { rataRataRgba, rataRataRgbDaerah, rgbaKeRgb } from './pixels.ts'
import type { FrameRgba, KotakPiksel } from './pixels.ts'
import { AMBANG_VISION_DEFAULT, gerbangKualitas } from './quality.ts'
import type { AmbangKualitasVision } from './quality.ts'
import { bacaSemuaPad } from './readPads.ts'
import { hitungFaktorWhiteBalance, terapkanWhiteBalance } from './whitebalance.ts'
import type { FaktorWhiteBalance } from './whitebalance.ts'

/**
 * Pipeline pembacaan lengkap (Tahap 3).
 *
 * Urutan:
 *  1. Rata-rata frame burst.
 *  2. Gerbang kualitas (blur, glare, patch putih).
 *  3. White balance dari patch kartu referensi.
 *  4. CCM bila pasangan acuan cukup (>= 3).
 *  5. Deteksi posisi pad (panduan + projection profile).
 *  6. Baca warna pad (median 50% tengah) -> Lab -> CIEDE2000.
 *
 * Fungsi murni: tidak menyentuh DOM, sehingga bisa dijalankan di Web Worker
 * dan diuji langsung dengan frame sintetis.
 */

export interface OpsiBaca {
  /** Override ambang kualitas. */
  ambang?: Partial<AmbangKualitasVision>
  /** Target warna patch putih (default: netralkan ke rata-rata patch). */
  targetPutih?: Rgb
  /** Pasangan warna terukur -> acuan untuk CCM (minimal 3). */
  ccmPasangan?: PasanganCcm[]
  /** Override kotak kartu referensi (default: geometri overlay). */
  areaKartu?: KotakPiksel
}

export interface MetrikPipeline {
  varianLaplacian: number
  persenGlare: number
  selisihPutih: number
  luminansiPutih: number
  whiteBalance: FaktorWhiteBalance
  ccmDipakai: boolean
  sumberPosisi: 'proyeksi' | 'panduan'
}

export interface HasilPipeline {
  ok: boolean
  /** Pesan spesifik untuk pengguna bila gagal. */
  pesan: string | null
  /** Daftar alasan teknis bila gagal. */
  alasan: string[]
  hasil: Omit<ScanResult, 'id' | 'dibuatPada'> | null
  metrik: MetrikPipeline | null
}

const WB_IDENTITAS: FaktorWhiteBalance = { r: 1, g: 1, b: 1 }

function gagal(pesan: string, metrik: MetrikPipeline | null = null): HasilPipeline {
  return { ok: false, pesan, alasan: [pesan], hasil: null, metrik }
}

export function prosesBaca(input: {
  frames: readonly FrameRgba[]
  strip: StripConfig
  nomorSampel: string
  opsi?: OpsiBaca
}): HasilPipeline {
  const { frames, strip, nomorSampel, opsi } = input

  if (frames.length === 0) {
    return gagal('Tidak ada frame yang diterima. Ambil foto ulang.')
  }
  if (strip.jumlahPad <= 0 || strip.pad.length === 0) {
    return gagal('Konfigurasi strip tidak valid: tidak ada pad.')
  }

  let frameRgba: FrameRgba
  try {
    frameRgba = rataRataRgba(frames)
  } catch (err) {
    return gagal(err instanceof Error ? err.message : 'Frame tidak dapat digabungkan.')
  }

  const { lebar, tinggi } = frameRgba
  if (lebar < 16 || tinggi < 16) {
    return gagal('Resolusi gambar terlalu kecil untuk membaca strip.')
  }

  const data = rgbaKeRgb(frameRgba.data)
  const jumlahPad = strip.jumlahPad
  const panduan = hitungPanduan(lebar, tinggi, { jumlahPad })
  const spasi =
    jumlahPad > 1
      ? (panduan.yPad[jumlahPad - 1] - panduan.yPad[0]) / (jumlahPad - 1)
      : tinggi * 0.05

  const areaPad: KotakPiksel = {
    x: panduan.x - panduan.lebar / 2,
    y: panduan.yPad[0] - spasi / 2,
    lebar: panduan.lebar,
    tinggi: spasi * jumlahPad,
  }
  const areaKartu = opsi?.areaKartu ?? panduan.bingkaiKartu

  const ambang = { ...AMBANG_VISION_DEFAULT, ...opsi?.ambang }
  const gerbang = gerbangKualitas(data, lebar, tinggi, areaPad, areaKartu, ambang)

  const metrikDasar: MetrikPipeline = {
    ...gerbang.metrik,
    whiteBalance: WB_IDENTITAS,
    ccmDipakai: false,
    sumberPosisi: 'panduan',
  }

  if (!gerbang.lolos) {
    return {
      ok: false,
      pesan: gerbang.pesan,
      alasan: gerbang.alasan,
      hasil: null,
      metrik: metrikDasar,
    }
  }

  // White balance dari patch kartu (bagian tengah agar tepi tidak ikut).
  const patchPutih = rataRataRgbDaerah(data, lebar, tinggi, areaKartu, 0.7)
  const faktor = hitungFaktorWhiteBalance(patchPutih, opsi?.targetPutih)
  let dataKoreksi = terapkanWhiteBalance(data, faktor)

  // CCM opsional: hanya bila pasangan acuan cukup.
  let ccmDipakai = false
  if (opsi?.ccmPasangan && opsi.ccmPasangan.length >= 3) {
    const matriks = hitungCcm(opsi.ccmPasangan)
    if (matriks) {
      dataKoreksi = terapkanCcm(dataKoreksi, matriks)
      ccmDipakai = true
    }
  }

  const deteksi = deteksiPad(dataKoreksi, lebar, tinggi, panduan, jumlahPad)
  if (deteksi.yPad.length !== jumlahPad) {
    return {
      ok: false,
      pesan: 'Posisi pad tidak dapat ditentukan. Luruskan strip di garis panduan lalu ambil ulang.',
      alasan: ['Jumlah pad terdeteksi tidak sesuai konfigurasi.'],
      hasil: null,
      metrik: { ...metrikDasar, whiteBalance: faktor, ccmDipakai, sumberPosisi: deteksi.sumber },
    }
  }

  const rows = bacaSemuaPad(dataKoreksi, lebar, tinggi, strip, deteksi)
  if (rows.length !== jumlahPad) {
    return {
      ok: false,
      pesan: 'Sebagian pad tidak terbaca. Pastikan seluruh strip terlihat lalu ambil ulang.',
      alasan: ['Jumlah baris hasil tidak sama dengan jumlah pad.'],
      hasil: null,
      metrik: { ...metrikDasar, whiteBalance: faktor, ccmDipakai, sumberPosisi: deteksi.sumber },
    }
  }

  return {
    ok: true,
    pesan: null,
    alasan: [],
    hasil: {
      nomorSampel,
      merek: strip.merek,
      versi: strip.versi,
      dummy: strip.dummy,
      rows,
    },
    metrik: {
      ...gerbang.metrik,
      whiteBalance: faktor,
      ccmDipakai,
      sumberPosisi: deteksi.sumber,
    },
  }
}
