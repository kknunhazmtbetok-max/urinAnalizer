import type { CameraCapabilities } from './capabilities.ts'

/**
 * Constraint kamera.
 *
 * Default: kamera belakang (environment), resolusi cukup untuk membaca
 * strip (butuh >= 1280 pada sisi pendek), tanpa zoom digital.
 */

/** Resolusi yang diminta. 1280 cukup untuk 11 pad; 1920 bila strip_close-up. */
export interface ResolusiTarget {
  width: number
  height: number
}

export const RESOLUSI_MINIMAL: ResolusiTarget = { width: 1280, height: 720 }
export const RESOLUSI_PENUH: ResolusiTarget = { width: 1920, height: 1080 }

/**
 * Susun MediaStreamConstraints untuk kamera belakang.
 *
 * `exact` sengaja dihindari pada facingMode agar browser bisa memilih
 * kamera depan bila belakang tidak tersedia (mis. di emulator).
 */
export function constraintKameraBelakang(
  resolusi: ResolusiTarget = RESOLUSI_MINIMAL,
): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: resolusi.width, min: resolusi.width },
      height: { ideal: resolusi.height, min: resolusi.height },
      frameRate: { ideal: 30, min: 15 },
    },
  }
}

/** Constraint kamera depan — dipakai untuk selfie/self-check pada Tahap 4. */
export function constraintKameraDepan(
  resolusi: ResolusiTarget = RESOLUSI_MINIMAL,
): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      facingMode: { ideal: 'user' },
      width: { ideal: resolusi.width, min: resolusi.width },
      height: { ideal: resolusi.height, min: resolusi.height },
    },
  }
}

/**
 * Aktifkan sentera (torch) bila kamera mendukung.
 * Mengembalikan false bila tidak didukung atau gagal.
 */
export async function setTorch(
  track: MediaStreamTrack | null,
  nyala: boolean,
): Promise<boolean> {
  if (!track) return false
  const caps = track.getCapabilities?.()
  if (!caps || typeof caps.torch !== 'boolean') return false
  try {
    await track.applyConstraints({
      advanced: [{ torch: nyala }],
    } as unknown as MediaTrackConstraints)
    return true
  } catch {
    return false
  }
}

/**
 * Kunci exposure/white balance/fokus sekaligus dengan satu applyConstraints.
 * Mengembalikan daftar fitur yang berhasil dikunci.
 */
export async function kunciParameter(
  track: MediaStreamTrack | null,
  caps: CameraCapabilities,
  opts: {
    exposure?: string
    whiteBalance?: string
    focus?: string
  } = {},
): Promise<string[]> {
  if (!track) return []

  const advanced: MediaTrackConstraintSet[] = []

  if (caps.supportsExposureMode) {
    advanced.push({ exposureMode: opts.exposure ?? 'continuous' })
  }
  if (caps.supportsWhiteBalanceMode) {
    advanced.push({ whiteBalanceMode: opts.whiteBalance ?? 'continuous' })
  }
  if (caps.supportsFocusMode) {
    advanced.push({ focusMode: opts.focus ?? 'continuous' })
  }
  if (advanced.length === 0) return []

  try {
    await track.applyConstraints({ advanced } as unknown as MediaTrackConstraints)
    return advanced.map((a) => Object.keys(a)[0])
  } catch {
    return []
  }
}
