import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, CheckCircle2, ScanLine, ShieldAlert, Smartphone } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Banner, PrimaryButton } from '../components/ui.tsx'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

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
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <ScanLine className="size-6" aria-hidden="true" />
        </div>
        <span className="text-xl font-bold tracking-tight">StripScan</span>
      </div>

      <div className="mt-8 flex-1 space-y-5">
        <section>
          <h1 className="text-2xl font-bold leading-tight tracking-tight">
            Baca strip urin dari kamera HP
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
            StripScan memotret strip urin Anda lalu membandingkan warna setiap pad dengan peta
            warna acuan. Hasilnya ditampilkan seperti layar urine analyzer.
          </p>
        </section>

        <Banner variant="warn" title="Ini alat skrining, bukan diagnosis">
          <span className="flex gap-2">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Hasil tidak dapat menggantikan pemeriksaan laboratorium dan diagnosis tenaga
              kesehatan. Jangan gunakan untuk memutuskan pengobatan.
            </span>
          </span>
        </Banner>

        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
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
              <li key={item.judul}>
                <Card className="flex-row gap-3 p-3">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{item.judul}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{item.isi}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Izin kamera
          </h2>
          <Button
            variant={kameraDiminta ? 'secondary' : 'outline'}
            onClick={() => void mintaIzinKamera()}
            className="min-h-12 w-full gap-2 rounded-xl text-base"
          >
            {kameraDiminta ? (
              <CheckCircle2 className="size-5 text-primary" aria-hidden="true" />
            ) : (
              <Camera className="size-5" aria-hidden="true" />
            )}
            {kameraDiminta ? 'Izin kamera diberikan' : 'Izinkan akses kamera'}
          </Button>
          {kameraPesan && <p className="text-xs text-muted-foreground">{kameraPesan}</p>}
        </section>
      </div>

      <div className="sticky bottom-0 space-y-2 bg-gradient-to-t from-background via-background to-transparent pt-4">
        <PrimaryButton onClick={selesai}>Mulai memeriksa</PrimaryButton>
        <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
          <Smartphone className="size-3.5" aria-hidden="true" />
          Pasang ke layar utama lewat menu browser.
        </p>
      </div>
    </div>
  )
}
