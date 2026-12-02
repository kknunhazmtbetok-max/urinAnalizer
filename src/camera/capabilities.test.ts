import { describe, expect, it } from 'vitest'
import {
  EMPTY_CAPABILITIES,
  bacaCapabilities,
  pilihWhiteBalanceMode,
  susunRencanaKunci,
} from './capabilities.ts'

/** Track video palsu untuk menguji pembacaan capability. */
function trackPalsu(caps: Record<string, unknown>): MediaStreamTrack {
  return {
    getCapabilities: () => caps as MediaTrackCapabilities,
  } as unknown as MediaStreamTrack
}

describe('bacaCapabilities', () => {
  it('mengembalikan capability kosong bila track null', () => {
    const c = bacaCapabilities(null)
    expect(c).toEqual(EMPTY_CAPABILITIES)
    expect(c.supportsTorch).toBe(false)
  })

  it('membaca dukungan exposure, white balance, fokus, dan torch', () => {
    const track = trackPalsu({
      exposureMode: ['manual', 'continuous'],
      whiteBalanceMode: ['manual', 'continuous'],
      focusMode: ['continuous'],
      torch: true,
      exposureCompensation: { step: 0.1, min: -2, max: 2 },
    })
    const c = bacaCapabilities(track)
    expect(c.supportsExposureMode).toBe(true)
    expect(c.supportsWhiteBalanceMode).toBe(true)
    expect(c.supportsFocusMode).toBe(true)
    expect(c.supportsTorch).toBe(true)
    expect(c.exposureMode).toBe('manual')
    expect(c.whiteBalanceMode).toBe('manual')
    expect(c.focusMode).toBe('continuous')
  })

  it('menandai fitur yang tidak didukung', () => {
    const track = trackPalsu({})
    const c = bacaCapabilities(track)
    expect(c.supportsExposureMode).toBe(false)
    expect(c.supportsWhiteBalanceMode).toBe(false)
    expect(c.supportsFocusMode).toBe(false)
    expect(c.supportsTorch).toBe(false)
  })

  it('tidak melempar error bila getCapabilities tidak tersedia', () => {
    const track = {
      getCapabilities: undefined,
    } as unknown as MediaStreamTrack
    const c = bacaCapabilities(track)
    expect(c.track).toBe(track)
    expect(c.supportsTorch).toBe(false)
  })

  it('tidak melempar error bila getCapabilities melempar', () => {
    const track = {
      getCapabilities: () => {
        throw new Error('boom')
      },
    } as unknown as MediaStreamTrack
    expect(() => bacaCapabilities(track)).not.toThrow()
  })
})

describe('pilihWhiteBalanceMode', () => {
  it('memilih manual bila tersedia', () => {
    expect(pilihWhiteBalanceMode(['manual', 'continuous'])).toBe('manual')
  })

  it('fallback ke continuous bila manual tidak ada', () => {
    expect(pilihWhiteBalanceMode(['continuous'])).toBe('continuous')
  })

  it('fallback ke mode pertama bila tidak ada continuous', () => {
    expect(pilihWhiteBalanceMode(['auto'])).toBe('auto')
  })

  it('mengembalikan continuous bila daftar mode kosong', () => {
    expect(pilihWhiteBalanceMode(undefined)).toBe('continuous')
    expect(pilihWhiteBalanceMode([])).toBe('continuous')
  })
})

describe('susunRencanaKunci', () => {
  it('menyertakan fitur yang tidak didukung pada daftar', () => {
    const rencana = susunRencanaKunci(EMPTY_CAPABILITIES)
    expect(rencana.tidakDidukung).toEqual(['exposure', 'whiteBalance', 'focus'])
    expect(Object.keys(rencana.constraints)).toHaveLength(0)
  })

  it('menyusun constraint untuk fitur yang didukung', () => {
    const track = trackPalsu({
      exposureMode: ['manual'],
      whiteBalanceMode: ['manual'],
      focusMode: ['continuous'],
    })
    const caps = bacaCapabilities(track)
    const rencana = susunRencanaKunci(caps, {
      exposure: 'manual',
      whiteBalance: 'manual',
      focus: 'continuous',
    })
    expect(rencana.tidakDidukung).toHaveLength(0)
    expect(rencana.constraints.exposure).toEqual({ mode: 'manual' })
    expect(rencana.constraints.whiteBalance).toEqual({ mode: 'manual' })
  })
})
