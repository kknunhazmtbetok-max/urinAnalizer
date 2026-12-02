/**
 * Tipe & utilitas capability kamera.
 *
 * Semua fungsi di sini murni (tidak menyentuh DOM) agar bisa diuji.
 */

/** Ringkasan kemampuan track video yang relevan untuk pembacaan strip. */
export interface CameraCapabilities {
  /** Device dengan kemampuan video. */
  devices: MediaDeviceInfo[]
  /** Track aktif (bila ada). */
  track: MediaStreamTrack | null
  /** Kapabilitas mentah dari track, bila tersedia. */
  raw: MediaTrackCapabilities | null
  /** Dukungan ExposureMode (lock manual/continuous). */
  supportsExposureMode: boolean
  /** Dukungan WhiteBalanceMode. */
  supportsWhiteBalanceMode: boolean
  /** Dukungan FocusMode. */
  supportsFocusMode: boolean
  /** Dukungan ExposureCompensation (untuk Brightness). */
  supportsExposureCompensation: boolean
  /** Dukungan torch (sentera). */
  supportsTorch: boolean
  /** Mode exposure saat ini. */
  exposureMode: string | null
  /** Mode white balance saat ini. */
  whiteBalanceMode: string | null
  /** Mode fokus saat ini. */
  focusMode: string | null
  /** Rentang exposure (detik) bila tersedia. */
  exposureRange: [number, number] | null
}

/** Capability kosong — dipakai bila kamera belum dibuka. */
export const EMPTY_CAPABILITIES: CameraCapabilities = {
  devices: [],
  track: null,
  raw: null,
  supportsExposureMode: false,
  supportsWhiteBalanceMode: false,
  supportsFocusMode: false,
  supportsExposureCompensation: false,
  supportsTorch: false,
  exposureMode: null,
  whiteBalanceMode: null,
  focusMode: null,
  exposureRange: null,
}

/**
 * Baca `getCapabilities()` dari track dan ringkas kemampuan yang relevan.
 * `track` boleh null (kamera belum dibuka).
 */
export function bacaCapabilities(track: MediaStreamTrack | null): CameraCapabilities {
  if (!track) return EMPTY_CAPABILITIES

  const raw = safeGetCapabilities(track)
  if (!raw) {
    // Beberapa browser lama tidak mendukung getCapabilities().
    return { ...EMPTY_CAPABILITIES, track }
  }

  const exposure = raw.exposure
  const exposureRange = exposure?.exposureRange
  const range: [number, number] | null = exposureRange
    ? [exposureRange.min, exposureRange.max]
    : null

  return {
    devices: [],
    track,
    raw,
    supportsExposureMode: Array.isArray(raw.exposureMode),
    supportsWhiteBalanceMode: Array.isArray(raw.whiteBalanceMode),
    supportsFocusMode: Array.isArray(raw.focusMode),
    supportsExposureCompensation: typeof raw.exposureCompensation?.step === 'number',
    supportsTorch: typeof raw.torch === 'boolean',
    exposureMode: pickMode(raw.exposureMode),
    whiteBalanceMode: pickMode(raw.whiteBalanceMode),
    focusMode: pickMode(raw.focusMode),
    exposureRange: range,
  }
}

/** Ambil mode pertama yang tersedia dari daftar kapabilitas. */
function pickMode(modes: unknown): string | null {
  if (!Array.isArray(modes) || modes.length === 0) return null
  const first = modes[0]
  return typeof first === 'string' ? first : null
}

/** getCapabilities() tidak ada di sebagian browser; jangan sampai melempar error. */
function safeGetCapabilities(track: MediaStreamTrack): MediaTrackCapabilities | null {
  try {
    if (typeof track.getCapabilities !== 'function') return null
    return track.getCapabilities()
  } catch {
    return null
  }
}

/**
 * Kunci exposure, white balance, dan fokus bila mode yang dibutuhkan didukung.
 * Mode 'continuous' mengizinkan kamera menyesuaikan sendiri; untuk pembacaan
 * warna kita lebih suka 'manual' atau 'single-shot'.
 *
 * Fungsi murni-ish: mengembalikan constraint yang perlu di-apply, tidak
 * menerapkan sendiri (pemanggil yang memutuskan).
 */
export interface LockPlan {
  /** Constraint yang perlu di-apply lewat applyConstraints. */
  constraints: MediaTrackConstraints
  /** Mode yang berhasil dikunci. */
  terkunci: string[]
  /** Mode yang didukung namun dikunci gagal (fallback ke continuous). */
  gagal: string[]
  /** Fitur yang tidak didukung sama sekali — ditampilkan sebagai peringatan ringan. */
  tidakDidukung: string[]
}

/**
 * Susun rencana penguncian parameter kamera.
 *
 * @param caps capability yang dibaca dari track
 * @param params mode yang diinginkan per fitur
 */
export function susunRencanaKunci(
  caps: CameraCapabilities,
  params: {
    exposure?: string
    whiteBalance?: string
    focus?: string
  } = {},
): LockPlan {
  const constraints: MediaTrackConstraints = {}
  const terkunci: string[] = []
  const gagal: string[] = []
  const tidakDidukung: string[] = []

  const proses = (
    nama: 'exposure' | 'whiteBalance' | 'focus',
    didukung: boolean,
    modeDiminta: string | undefined,
    modesTersedia: readonly string[] | undefined,
  ) => {
    if (!didukung) {
      tidakDidukung.push(nama)
      return
    }
    // Mode hanya sah bila tersedia di daftar kapabilitas; fallback ke continuous.
    const mode = pilihWhiteBalanceMode(modesTersedia, modeDiminta ?? 'continuous')
    ;(constraints as Record<string, { mode: string }>)[nama] = { mode }
    terkunci.push(nama)
  }

  proses('exposure', caps.supportsExposureMode, params.exposure, caps.raw?.exposureMode)
  proses('whiteBalance', caps.supportsWhiteBalanceMode, params.whiteBalance, caps.raw?.whiteBalanceMode)
  proses('focus', caps.supportsFocusMode, params.focus, caps.raw?.focusMode)

  return { constraints, terkunci, gagal, tidakDidukung }
}

/**
 * Normalisasi constraint white balance ke mode yang didukung kamera.
 * Fallback ke 'continuous' bila mode manual tidak tersedia.
 */
export function pilihWhiteBalanceMode(
  modes: readonly string[] | undefined,
  diminta: string = 'manual',
): string {
  if (!modes || modes.length === 0) return 'continuous'
  if (modes.includes(diminta)) return diminta
  return modes.includes('continuous') ? 'continuous' : modes[0]
}

/** Daftar device video yang bisa dipilih (untuk mengganti kamera depan/belakang). */
export async function daftarDeviceVideo(): Promise<MediaDeviceInfo[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return []
  try {
    const semua = await navigator.mediaDevices.enumerateDevices()
    return semua.filter((d) => d.kind === 'videoinput')
  } catch {
    return []
  }
}
