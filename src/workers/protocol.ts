import type { StripConfig } from '../types/strip.ts'
import type { HasilPipeline, OpsiBaca } from '../vision/pipeline.ts'
import type { FrameRgba } from '../vision/pixels.ts'

/**
 * Protokol pesan antara thread utama dan Web Worker vision.
 *
 * Frame dikirim sebagai RGBA mentah (seperti ImageData.data) dan buffer-nya
 * ditransfer (zero-copy), lalu dirata-ratakan di dalam worker.
 */

export interface PermintaanVision {
  tipe: 'baca'
  id: string
  frames: FrameRgba[]
  strip: StripConfig
  nomorSampel: string
  opsi?: OpsiBaca
}

export type BalasanVision =
  | { tipe: 'hasil'; id: string; hasil: HasilPipeline }
  | { tipe: 'galat'; id: string; pesan: string }
