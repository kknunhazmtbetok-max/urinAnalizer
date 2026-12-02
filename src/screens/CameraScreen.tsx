import { useNavigate } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { Banner, PrimaryButton } from '../components/ui.tsx'
import { buatHasilDummy, formatNomorSampel } from '../data/dummyResult.ts'

/**
 * Layar Kamera.
 *
 * Tahap 1: alur + pratinjau mockup, agar seluruh alur bisa dinavigasi.
 * Tahap 2: ganti dengan getUserMedia sungguhan, overlay garis panduan,
 *           indikator status, dan burst capture 5-10 frame ke worker.
 */
export default function CameraScreen() {
  const navigate = useNavigate()
  const { strip, naikkanNomorSampel, setResult } = useSession()

  const simulasikanTangkap = () => {
    if (!strip) return
    const nomor = naikkanNomorSampel()
    const hasil = buatHasilDummy(strip, nomor * 7919)
    setResult({
      ...hasil,
      id: `scan-${Date.now()}`,
      nomorSampel: formatNomorSampel(nomor),
      dibuatPada: Date.now(),
    })
    navigate('/hasil')
  }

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
        <div className="min-w-0">
          <h1 className="text-lg font-semibold leading-tight">Ambil foto</h1>
          <p className="truncate text-xs text-slate-400">
            {strip ? `${strip.merek} · ${strip.jumlahPad} pad` : 'Strip belum dipilih'}
          </p>
        </div>
      </div>

      <div className="relative mx-4 flex-1 overflow-hidden rounded-2xl bg-slate-900">
        <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-4 p-6 text-center">
          <svg viewBox="0 0 24 24" fill="none" className="h-12 w-12 text-slate-600" aria-hidden="true">
            <path
              d="M3 8.5A2.5 2.5 0 015.5 6h2L9 4h6l1.5 2h2A2.5 2.5 0 0121 8.5v9A2.5 2.5 0 0118.5 20h-13A2.5 2.5 0 013 17.5v-9z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle cx="12" cy="13" r="3.4" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <p className="max-w-[240px] text-sm text-slate-400">
            Pratinjau kamera aktif di Tahap 2. Untuk sekarang tombol tangkap menghasilkan
            hasil dummy.
          </p>
        </div>
      </div>

      <div className="space-y-3 px-4 py-5">
        <div className="flex justify-center">
          <button
            type="button"
            onClick={simulasikanTangkap}
            aria-label="Ambil foto"
            className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/90 bg-white/20 transition-colors active:bg-white/40"
          >
            <span className="h-14 w-14 rounded-full bg-white" />
          </button>
        </div>
        <PrimaryButton onClick={simulasikanTangkap}>Tangkap &amp; baca (dummy)</PrimaryButton>
        <Banner variant="info">
          Garis panduan, indikator kualitas, dan burst capture 5–10 frame akan aktif pada
          Tahap 2.
        </Banner>
      </div>
    </div>
  )
}
