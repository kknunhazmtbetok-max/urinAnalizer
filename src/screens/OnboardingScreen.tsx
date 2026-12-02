import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { Banner, PrimaryButton } from '../components/ui.tsx'

/**
 * Onboarding sekali saja.
 * Isi: apa itu aplikasi, siapkan jig + kartu referensi, bukan diagnosis,
 * tombol izin kamera & pasang ke layar utama.
 */
export default function OnboardingScreen() {
  const navigate = useNavigate()
  const { setOnboarded } = useSession()
  const [kameraDiminta, setKameraDiminta] = useState(false)
  const [kameraPesan, setKameraPesan] = useState<string | null>(null)

  const mintaIzinKamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setKameraPesan('Browser ini tidak mendukung akses kamera.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      // Izin diberikan; matikan stream agar tidak terus consume resource.
      stream.getTracks().forEach((t) => t.stop())
      setKameraDiminta(true)
      setKameraPesan('Izin kamera diberikan.')
    } catch (err) {
      setKameraPesan(
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Aktifkan lewat pengaturan browser.'
          : 'Kamera tidak dapat diakses. Periksa perangkat dan HTTPS.',
      )
    }
  }

  const selesai = () => {
    setOnboarded(true)
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[420px] flex-col px-5 py-8">
      <div className="flex items-center gap-2.5">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
            <rect x="7" y="2.5" width="10" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
            <path d="M7 7h10" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
          </svg>
        </div>
        <span className="text-xl font-bold tracking-tight">StripScan</span>
      </div>

      <div className="mt-8 flex-1 space-y-5">
        <section>
          <h1 className="text-2xl font-bold leading-tight tracking-tight">
            Baca strip urin dari kamera HP
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
            StripScan memotret strip urin Anda lalu membandingkan warna setiap pad dengan peta
            warna acuan. Hasilnya ditampilkan seperti layar urine analyzer.
          </p>
        </section>

        <Banner variant="warn" title="Ini alat skrining, bukan diagnosis">
          Hasil tidak dapat menggantikan pemeriksaan laboratorium dan diagnosis tenaga
          kesehatan. Jangan gunakan untuk memutuskan pengobatan.
        </Banner>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Siapkan sebelum mulai
          </h2>
          <ul className="space-y-2.5">
            {[
              {
                judul: 'Jig (pelindung) strip',
                isi: 'Pegang strip rata dengan jig agar posisinya stabil saat difoto.',
              },
              {
                judul: 'Kartu referensi warna',
                isi: 'Kartu abu-abu dan hijau diperlukan untuk koreksi white balance dan CCM.',
              },
              {
                judul: 'Cahaya merata',
                isi: 'Pencahayaan baik dan tidak berubah-ubah selama pembacaan.',
              },
            ].map((item) => (
              <li
                key={item.judul}
                className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                  ✓
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{item.judul}</p>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{item.isi}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Izin kamera
          </h2>
          <button
            type="button"
            onClick={mintaIzinKamera}
            className={[
              'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border px-5 text-base font-medium transition-colors',
              kameraDiminta
                ? 'border-brand-300 bg-brand-50 text-brand-800 dark:border-brand-800 dark:bg-brand-950 dark:text-brand-200'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
            ].join(' ')}
          >
            {kameraDiminta ? 'Izin kamera diberikan ✓' : 'Izinkan akses kamera'}
          </button>
          {kameraPesan && <p className="text-xs text-slate-500 dark:text-slate-400">{kameraPesan}</p>}
        </section>
      </div>

      <div className="sticky bottom-0 space-y-2 bg-gradient-to-t from-slate-100 via-slate-100 to-transparent pt-4 dark:from-slate-950 dark:via-slate-950">
        <PrimaryButton onClick={selesai}>Mulai memeriksa</PrimaryButton>
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Pasang ke layar utama lewat menu browser (Tambahkan ke Layar Utama).
        </p>
      </div>
    </div>
  )
}
