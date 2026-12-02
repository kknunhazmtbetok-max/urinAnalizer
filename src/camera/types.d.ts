/**
 * Deklarasi tipe untuk kemampuan kamera lanjutan.
 *
 * TypeScript DOM bawaan belum memuat `exposureMode`, `whiteBalanceMode`,
 * `focusMode`, `torch`, dan `exposureCompensation` yang dipakai browser
 * (Chrome/Android) untuk kontrol manual kamera.
 *
 * https://developer.mozilla.org/docs/Web/API/MediaTrackSupportedConstraints
 */

interface MediaTrackConstraintSet {
  exposureMode?: string
  whiteBalanceMode?: string
  focusMode?: string
  torch?: boolean
  exposureCompensation?: number
  [key: string]: unknown
}

interface MediaTrackCapabilities {
  exposureMode?: string[]
  whiteBalanceMode?: string[]
  focusMode?: string[]
  torch?: boolean
  exposureCompensation?: {
    step: number
    min: number
    max: number
  }
  exposure?: {
    exposureRange?: { min: number; max: number }
  }
}

interface MediaTrackSupportedConstraints {
  exposureMode?: boolean
  whiteBalanceMode?: boolean
  focusMode?: boolean
  torch?: boolean
  exposureCompensation?: boolean
}

interface MediaTrackConstraints {
  exposure?: MediaTrackConstraintSet
  whiteBalance?: MediaTrackConstraintSet
  focus?: MediaTrackConstraintSet
  advanced?: MediaTrackConstraintSet[]
}
