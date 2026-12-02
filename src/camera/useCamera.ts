import { useCallback, useEffect, useRef, useState } from 'react'
import {
  bacaCapabilities,
  daftarDeviceVideo,
  pilihWhiteBalanceMode,
  EMPTY_CAPABILITIES,
} from './capabilities.ts'
import type { CameraCapabilities } from './capabilities.ts'
import { constraintKameraBelakang, kunciParameter, setTorch } from './constraints.ts'

/**
 * Hook(useCamera): mengelola stream kamera dan status kontrol.
 *
 * Tahap 2: membuka kamera belakang, membaca getCapabilities(), lalu mencoba
 * mengunci exposure / white balance / fokus / torch. Bila sebuah fitur tidak
 * didukung, aplikasi TETAP berjalan dan hanya menampilkan peringatan ringan.
 */

export type StatusKamera = 'idle' | 'meminta' | 'aktif' | 'gagal' | 'ditolak'

export interface UseCameraResult {
  status: StatusKamera
  pesanGalat: string | null
  /** Elemen video yang harus dipasang oleh pemanggil (atribut srcObject). */
  videoRef: React.RefObject<HTMLVideoElement | null>
  stream: MediaStream | null
  capabilities: CameraCapabilities
  /** Fitur yang tidak didukung kamera ini (untuk peringatan ringan). */
  tidakDidukung: string[]
  /** Torch menyala? */
  torchNyala: boolean
  /** Nyalakan / matikan sentera. */
  toggleTorch: () => Promise<void>
  /** Buka kamera. */
  mulai: () => Promise<void>
  /** Tutup kamera & lepaskan track. */
  stop: () => void
  /** Ganti ke device video lain (kalau ada). */
  gantiDevice: (deviceId: string) => Promise<void>
  devices: MediaDeviceInfo[]
}

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [status, setStatus] = useState<StatusKamera>('idle')
  const [pesanGalat, setPesanGalat] = useState<string | null>(null)
  const [capabilities, setCapabilities] = useState<CameraCapabilities>(EMPTY_CAPABILITIES)
  const [tidakDidukung, setTidakDidukung] = useState<string[]>([])
  const [torchNyala, setTorchNyala] = useState(false)
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([])

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
  }, [])

  /** Terapkan constraint ke track: kunci mode yang didukung. */
  const terapkanKontrol = useCallback(async (track: MediaStreamTrack, caps: CameraCapabilities) => {
    const wbMode = pilihWhiteBalanceMode(caps.raw?.whiteBalanceMode, 'manual')
    const terkunci = await kunciParameter(track, caps, {
      exposure: 'continuous',
      whiteBalance: wbMode,
      focus: 'continuous',
    })

    // Fitur yang tidak didukung -> peringatan ringan, alur tetap jalan.
    const hilang: string[] = []
    if (!caps.supportsExposureMode) hilang.push('penguncian exposure')
    if (!caps.supportsWhiteBalanceMode) hilang.push('penguncian white balance')
    if (!caps.supportsFocusMode) hilang.push('penguncian fokus')
    if (!caps.supportsTorch) hilang.push('sentera (torch)')
    setTidakDidukung(hilang)

    // Bila penguncian gagal (constraint ditolak), mode continuous tetap dipakai.
    if (terkunci.length === 0 && hilang.length === 0) {
      setTidakDidukung(['penguncian parameter kamera'])
    }
  }, [])

  const mulai = useCallback(async () => {
    setStatus('meminta')
    setPesanGalat(null)

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('gagal')
      setPesanGalat('Browser ini tidak mendukung akses kamera. Gunakan Chrome/Edge terbaru.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraintKameraBelakang())
      streamRef.current = stream

      const track = stream.getVideoTracks()[0] ?? null
      const caps = bacaCapabilities(track)
      setCapabilities(caps)

      const el = videoRef.current
      if (el) {
        el.srcObject = stream
        await el.play().catch(() => {
          // play() bisa ditolak karena autoplay policy; user gesture akan memperbaikinya.
        })
      }

      await terapkanKontrol(track, caps)
      setDevices(await daftarDeviceVideo())
      setStatus('aktif')
    } catch (err) {
      stop()
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError' || err.name === 'SecurityError') {
          setStatus('ditolak')
          setPesanGalat(
            'Izin kamera ditolak. Aktifkan lewat pengaturan browser, lalu muat ulang halaman.',
          )
        } else if (err.name === 'NotFoundError' || err.name === 'OverconstrainedError') {
          setStatus('gagal')
          setPesanGalat('Kamera tidak ditemukan atau tidak mendukung resolusi yang diminta.')
        } else if (err.name === 'NotReadableError') {
          setStatus('gagal')
          setPesanGalat('Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.')
        } else {
          setStatus('gagal')
          setPesanGalat(`Kamera tidak dapat dibuka: ${err.name}`)
        }
      } else {
        setStatus('gagal')
        setPesanGalat('Kamera tidak dapat dibuka.')
      }
    }
  }, [stop, terapkanKontrol])

  const toggleTorch = useCallback(async () => {
    const track = streamRef.current?.getVideoTracks()[0] ?? null
    const nyala = !torchNyala
    const berhasil = await setTorch(track, nyala)
    // Bila kamera tidak mendukung torch, status tidak berubah dan peringatan tampil.
    if (berhasil) setTorchNyala(nyala)
  }, [torchNyala])

  const gantiDevice = useCallback(
    async (deviceId: string) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { deviceId: { exact: deviceId } },
      })
      stop()
      streamRef.current = stream
      const track = stream.getVideoTracks()[0] ?? null
      const caps = bacaCapabilities(track)
      setCapabilities(caps)
      const el = videoRef.current
      if (el) {
        el.srcObject = stream
        await el.play().catch(() => {})
      }
      await terapkanKontrol(track, caps)
    },
    [stop, terapkanKontrol],
  )

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
  }, [])

  return {
    status,
    pesanGalat,
    videoRef,
    stream: streamRef.current,
    capabilities,
    tidakDidukung,
    torchNyala,
    toggleTorch,
    mulai,
    stop,
    gantiDevice,
    devices,
  }
}
