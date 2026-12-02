import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../state/useSession.ts'
import { Banner, PrimaryButton } from '../components/ui.tsx'
import CameraOverlay from '../components/CameraOverlay.tsx'
import StatusIndicators from '../components/StatusIndicators.tsx'
import { useCamera } from '../camera/useCamera.ts'
import { ambilBurstFrame, normalisasiJumlahFrame } from '../camera/capture.ts'
import { hitungPanduan } from '../camera/overlayGeometry.ts'
import {
  gabungIndikator,
  nilaiCahaya,
  nilaiFokus,
  nilaiKartu,
  nilaiPosisi,
  shutterAktif,
  AMBANG_DEFAULT,
} from '../camera/qualityIndicators.ts'
import type { StatusIndikatorKamera } from '../camera/qualityIndicators.ts'
import { formatNomorSampel } from '../data/dummyResult.ts'
import { rgbaKeRgb } from '../vision/pixels.ts'
import type { BalasanVision, PermintaanVision } from '../workers/protocol.ts'

/**
 * Layar Kamera (Tahap 2).
 *
 * - getUserMedia kamera belakang + pembacaan getCapabilities()
 * - overlay: SATU garis vertikal, N tanda horizontal pad, bingkai kartu
 * - indikator live: Posisi, Cahaya, Fokus, Kartu terdeteksi
 * - shutter hanya aktif bila semua indikator wajib hijau
 * - saat shutter ditekan: ambil 5-10 frame berurutan lalu kirim ke worker
 *
 * Pipeline vision penuh (worker) menyusul pada Tahap 3; pada tahap ini frame
 * burst dihitung rata-ratanya dan hasilnya belum dibaca.
 */
export default function CameraScreen() {
  const navigate = useNavigate()
  const { strip, naikkanNomorSampel, setResult } = useSession()
  const kamera = useCamera()

  const wrapRef = useRef<HTMLDivElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const workerRef = useRef<Worker | null>(null)
  const [ukuran, setUkuran] = useState({ lebar: 0, tinggi: 0 })
  const [indikator, setIndikator] = useState<StatusIndikatorKamera>(() =>
    gabungIndikator(
      nilaiPosisi(null),
      { status: 'unknown', nilai: null, pesan: 'Menunggu kamera.' },
      { status: 'unknown', nilai: null, pesan: 'Menunggu kamera.' },
      { status: 'unknown', nilai: null, pesan: 'Menunggu kamera.' },
    ),
  )
  const [sibuk, setSibuk] = useState(false)
  const [pesanBurst, setPesanBurst] = useState<string | null>(null)
  const [jumlahFrame, setJumlahFrame] = useState(7)

  const jumlahPad = strip?.jumlahPad ?? 11

  // Ukur area tampilan video supaya overlay presisi.
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const obs = new ResizeObserver(() => {
      setUkuran({ lebar: el.clientWidth, tinggi: el.clientHeight })
    })
    obs.observe(el)
    setUkuran({ lebar: el.clientWidth, tinggi: el.clientHeight })
    return () => obs.disconnect()
  }, [])

  // Buka kamera saat layar siap.
  useEffect(() => {
    if (kamera.status === 'idle') {
      void kamera.mulai()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Analisis live: hitung indikator dari frame video tiap ~350 ms.
  useEffect(() => {
    if (kamera.status !== 'aktif') return
    const video = kamera.videoRef.current
    if (!video) return

    let berjalan = true
    const timer = window.setInterval(() => {
      if (!berjalan) return
      const canvas = canvasRef.current
      if (!canvas || video.videoWidth === 0) return

      const lebarAnalisis = 320
      const tinggiAnalisis = Math.max(
        1,
        Math.round((lebarAnalisis * video.videoHeight) / video.videoWidth),
      )
      canvas.width = lebarAnalisis
      canvas.height = tinggiAnalisis
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(video, 0, 0, lebarAnalisis, tinggiAnalisis)
      const dataRgba = ctx.getImageData(0, 0, lebarAnalisis, tinggiAnalisis).data
      // Modul analisis memakai RGB (3 komponen/piksel), bukan RGBA.
      const data = rgbaKeRgb(dataRgba)

      const panduan = hitungPanduan(video.videoWidth, video.videoHeight, {
        jumlahPad,
      })

      // Deteksi posisi strip: cari kolom paling "padat" (banyak piksel non-putih)
      // di sekitar garis panduan, lalu bandingkan titik beratnya dengan garis.
      const deviasi = deviasiStrip(
        data,
        lebarAnalisis,
        tinggiAnalisis,
        panduan.x * (lebarAnalisis / video.videoWidth),
        panduan.lebar * (lebarAnalisis / video.videoWidth),
      )

      // Kartu: bandingkan patch putih kartu dengan target L*=95..
      const patch = patchPutihArea(
        data,
        lebarAnalisis,
        tinggiAnalisis,
        panduan.bingkaiKartu,
        lebarAnalisis / video.videoWidth,
      )
      const selisihL = patch !== null ? Math.abs(luminansiPatch(patch) - 238) : null

      setIndikator(
        gabungIndikator(
          nilaiPosisi(deviasi),
          nilaiCahaya(data, AMBANG_DEFAULT),
          nilaiFokus(data, lebarAnalisis, tinggiAnalisis, AMBANG_DEFAULT),
          nilaiKartu(selisihL, AMBANG_DEFAULT),
        ),
      )
    }, 350)

    return () => {
      berjalan = false
      window.clearInterval(timer)
    }
  }, [kamera.status, kamera.videoRef, jumlahPad])

  // Pastikan worker tidak tertinggal saat layar ditinggalkan.
  useEffect(() => {
    return () => {
      workerRef.current?.terminate()
      workerRef.current = null
    }
  }, [])

  const shutterBisa = shutterAktif(indikator) && !sibuk && kamera.status === 'aktif'

  const tangkap = useCallback(async () => {
    const video = kamera.videoRef.current
    if (!video || !strip || sibuk) return

    setSibuk(true)
    setPesanBurst('Mengambil frame...')

    let worker: Worker | null = null
    let batas: number | null = null
    let selesaiSudah = false

    const selesai = (balasan: BalasanVision) => {
      if (selesaiSudah) return
      selesaiSudah = true
      if (batas !== null) window.clearTimeout(batas)
      worker?.terminate()
      if (workerRef.current === worker) workerRef.current = null
      setSibuk(false)

      if (balasan.tipe === 'galat') {
        setPesanBurst(`Gagal memproses gambar: ${balasan.pesan}`)
        return
      }

      const hasil = balasan.hasil
      if (!hasil.ok || !hasil.hasil) {
        setPesanBurst(hasil.pesan ?? 'Foto belum bisa dibaca. Ambil ulang.')
        return
      }

      setResult({
        ...hasil.hasil,
        id: `scan-${Date.now()}`,
        dibuatPada: Date.now(),
      })
      navigate('/hasil')
    }

    try {
      // Batasi lebar frame agar transfer ke worker ringan; geometri tetap proporsional.
      const lebarTarget = Math.min(1280, video.videoWidth)
      const tinggiTarget = Math.max(
        1,
        Math.round((lebarTarget * video.videoHeight) / Math.max(1, video.videoWidth)),
      )

      const frames = await ambilBurstFrame(video, {
        jumlah: jumlahFrame,
        lebar: lebarTarget,
        tinggi: tinggiTarget,
      })
      if (frames.length === 0) {
        setPesanBurst('Gagal mengambil frame. Coba lagi.')
        setSibuk(false)
        return
      }
      setPesanBurst(`${frames.length} frame diambil, sedang dianalisis...`)

      const nomor = naikkanNomorSampel()
      const id = `scan-${Date.now()}`
      const permintaan: PermintaanVision = {
        tipe: 'baca',
        id,
        frames: frames.map((f) => ({ data: f.data, lebar: f.width, tinggi: f.height })),
        strip,
        nomorSampel: formatNomorSampel(nomor),
      }

      worker = new Worker(new URL('../workers/vision.worker.ts', import.meta.url), {
        type: 'module',
      })
      workerRef.current = worker
      worker.onmessage = (event: MessageEvent<BalasanVision>) => selesai(event.data)
      worker.onerror = () => {
        selesai({ tipe: 'galat', id, pesan: 'Worker vision berhenti.' })
      }

      batas = window.setTimeout(() => {
        selesai({ tipe: 'galat', id, pesan: 'Pemrosesan terlalu lama. Coba lagi.' })
      }, 20000)

      worker.postMessage(
        permintaan,
        permintaan.frames.map((f) => f.data.buffer) as ArrayBuffer[],
      )
    } catch (err) {
      if (batas !== null) window.clearTimeout(batas)
      worker?.terminate()
      if (workerRef.current === worker) workerRef.current = null
      setSibuk(false)
      setPesanBurst(
        err instanceof Error
          ? `Gagal mengambil foto: ${err.message}`
          : 'Terjadi kesalahan saat pengambilan frame.',
      )
    }
  }, [
    kamera.videoRef,
    strip,
    jumlahFrame,
    naikkanNomorSampel,
    setResult,
    navigate,
    sibuk,
  ])

  return (
    <div className="flex min-h-dvh flex-col bg-slate-950 text-slate-100">
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => navigate('/timer')}
          aria-label="Kembali"
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-200 hover:bg-white/10"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
            <path
              d="M15 5l-7 7 7 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold leading-tight">Ambil foto</h1>
          <p className="truncate text-xs text-slate-400">
            {strip ? `${strip.merek} · ${jumlahPad} pad` : 'Strip belum dipilih'}
          </p>
        </div>
        {kamera.capabilities.supportsTorch && (
          <button
            type="button"
            onClick={() => void kamera.toggleTorch()}
            aria-pressed={kamera.torchNyala}
            className={[
              'flex h-11 w-11 items-center justify-center rounded-full',
              kamera.torchNyala ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-slate-200',
            ].join(' ')}
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
              <path
                d="M9 2h6l-1 4h3l-2 5h2l-5 11 1-8H9l2-5H8l1-4z"
                fill="currentColor"
              />
            </svg>
          </button>
        )}
      </div>

      {/* Peringatan ringan bila fitur kamera tidak didukung */}
      {kamera.tidakDidukung.length > 0 && (
        <div className="px-4 pb-2">
          <Banner variant="warn" title="Sebagian fitur kamera tidak tersedia">
            Tidak tersedia: {kamera.tidakDidukung.join(', ')}. Pembacaan tetap bisa dilakukan dengan
            cahaya dan posisi yang baik.
          </Banner>
        </div>
      )}

      {kamera.pesanGalat && (
        <div className="px-4 pb-2">
          <Banner variant="warn" title="Kamera tidak aktif">
            {kamera.pesanGalat}
          </Banner>
        </div>
      )}

      {/* Area pratinjau + overlay */}
      <div ref={wrapRef} className="relative mx-4 flex-1 overflow-hidden rounded-2xl bg-slate-900">
        <video
          ref={kamera.videoRef}
          playsInline
          muted
          autoPlay
          className="absolute inset-0 h-full w-full object-contain"
        />

        {kamera.status === 'aktif' && (
          <CameraOverlay
            lebarContainer={ukuran.lebar}
            tinggiContainer={ukuran.tinggi}
            lebarVideo={kamera.videoRef.current?.videoWidth ?? 0}
            tinggiVideo={kamera.videoRef.current?.videoHeight ?? 0}
            jumlahPad={jumlahPad}
          />
        )}

        {kamera.status !== 'aktif' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            <svg viewBox="0 0 24 24" fill="none" className="h-10 w-10 text-slate-600" aria-hidden="true">
              <path
                d="M3 8.5A2.5 2.5 0 015.5 6h2L9 4h6l1.5 2h2A2.5 2.5 0 0121 8.5v9A2.5 2.5 0 0118.5 20h-13A2.5 2.5 0 013 17.5v-9z"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <circle cx="12" cy="13" r="3.4" stroke="currentColor" strokeWidth="1.6" />
            </svg>
            <p className="text-sm text-slate-400">
              {kamera.status === 'meminta'
                ? 'Meminta izin kamera...'
                : kamera.status === 'ditolak'
                  ? 'Izin kamera ditolak.'
                  : 'Kamera tidak aktif.'}
            </p>
          </div>
        )}

        {/* Indikator status live */}
        <div className="absolute inset-x-2 bottom-2">
          <StatusIndicators indikator={indikator} />
        </div>
      </div>

      <canvas ref={canvasRef} className="hidden" />

      <div className="space-y-3 px-4 py-4">
        <div className="flex items-center justify-center gap-2">
          <label htmlFor="jumlah-frame" className="text-xs text-slate-400">
            Frame burst
          </label>
          <input
            id="jumlah-frame"
            type="range"
            min={5}
            max={10}
            step={1}
            value={jumlahFrame}
            onChange={(e) => setJumlahFrame(normalisasiJumlahFrame(Number(e.target.value)))}
            className="min-h-[48px] w-32"
          />
          <span className="tabular w-4 text-xs text-slate-300">{jumlahFrame}</span>
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => void tangkap()}
            disabled={!shutterBisa}
            aria-label="Ambil foto"
            className={[
              'flex h-20 w-20 items-center justify-center rounded-full border-4 transition-colors',
              shutterBisa
                ? 'border-white/90 bg-white/20 active:bg-white/40'
                : 'cursor-not-allowed border-slate-700 bg-slate-800',
            ].join(' ')}
          >
            <span className={['h-14 w-14 rounded-full', shutterBisa ? 'bg-white' : 'bg-slate-600'].join(' ')} />
          </button>
        </div>

        {!shutterBisa && kamera.status === 'aktif' && (
          <p className="text-center text-xs text-slate-400">
            Tombol aktif setelah semua indikator hijau.
          </p>
        )}

        {pesanBurst && <p className="text-center text-xs text-slate-300">{pesanBurst}</p>}

        <PrimaryButton onClick={() => void tangkap()} disabled={!shutterBisa}>
          {sibuk ? 'Memproses...' : 'Tangkap & baca'}
        </PrimaryButton>
      </div>
    </div>
  )
}

/**
 * Deviasi horizontal rata-rata strip terhadap garis panduan.
 * Mengembalikan null bila tidak ada strip yang terdeteksi.
 */
function deviasiStrip(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  xPanduan: number,
  lebarArea: number,
): number | null {
  const xMulai = Math.max(0, Math.floor(xPanduan - lebarArea / 2))
  const xAkhir = Math.min(lebar, Math.ceil(xPanduan + lebarArea / 2))
  if (xAkhir <= xMulai) return null

  // Untuk tiap kolom, hitung "kepadatan" piksel non-putih (bukan latar putih).
  const kepadatan = new Float32Array(xAkhir - xMulai)
  const ambangPutih = 235
  for (let x = xMulai; x < xAkhir; x++) {
    let n = 0
    for (let y = 0; y < tinggi; y++) {
      const i = (y * lebar + x) * 3
      const l = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
      if (l < ambangPutih) n++
    }
    kepadatan[x - xMulai] = n / tinggi
  }

  // Kolom dengan kepadatan > 0.5 dianggap "strip".
  let jumlah = 0
  let titikBerat = 0
  for (let i = 0; i < kepadatan.length; i++) {
    if (kepadatan[i] > 0.5) {
      jumlah += 1
      titikBerat += i + xMulai
    }
  }
  if (jumlah < lebar * 0.15) return null

  const rerata = titikBerat / jumlah
  return Math.abs(rerata - xPanduan)
}

/** Ambil patch rata-rata pada sebuah bingkai (dalam koordinat sumber). */
function patchPutihArea(
  data: Uint8ClampedArray,
  lebar: number,
  tinggi: number,
  bingkai: { x: number; y: number; lebar: number; tinggi: number },
  skala: number,
): { r: number; g: number; b: number } | null {
  const x = Math.floor(bingkai.x * skala)
  const y = Math.floor(bingkai.y * skala)
  const w = Math.max(1, Math.floor(bingkai.lebar * skala))
  const h = Math.max(1, Math.floor(bingkai.tinggi * skala))
  if (x < 0 || y < 0 || x + w > lebar || y + h > tinggi) return null

  let r = 0
  let g = 0
  let b = 0
  let n = 0
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) {
      const i = (yy * lebar + xx) * 3
      r += data[i]
      g += data[i + 1]
      b += data[i + 2]
      n++
    }
  }
  if (n === 0) return null
  return { r: r / n, g: g / n, b: b / n }
}

/** Luminansi rata-rata patch. */
function luminansiPatch(p: { r: number; g: number; b: number }): number {
  return 0.2126 * p.r + 0.7152 * p.g + 0.0722 * p.b
}
