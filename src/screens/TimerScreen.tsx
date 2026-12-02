import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Play, Pause, Camera, FastForward } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import RingTimer from '../components/RingTimer.tsx'
import { PrimaryButton, ScreenHeader } from '../components/ui.tsx'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

/**
 * Timer lingkaran per pad.
 *
 * Waktu baca tiap pad diambil dari `waktuBacaDetik` pada konfigurasi merek
 * (default 60 detik bila pad tidak punya nilai). Timer berjalan berurutan
 * mengikuti urutan pad pada strip.
 */
export default function TimerScreen() {
  const navigate = useNavigate()
  const { strip } = useSession()

  const pad = useMemo(() => strip?.pad ?? [], [strip])
  const totalDetik = useMemo(
    () => pad.map((p) => p.waktuBacaDetik ?? 60),
    [pad],
  )
  const totalKeseluruhan = totalDetik.reduce((a, b) => a + b, 0)

  const [sisaDetik, setSisaDetik] = useState(totalKeseluruhan)
  const [berjalan, setBerjalan] = useState(true)
  const [selesai, setSelesai] = useState(false)
  const timerRef = useRef<number | null>(null)

  // Hitung ulang bila konfigurasi strip berubah.
  useEffect(() => {
    setSisaDetik(totalKeseluruhan)
    setSelesai(false)
    setBerjalan(true)
  }, [totalKeseluruhan])

  useEffect(() => {
    if (!berjalan || selesai) return
    timerRef.current = window.setInterval(() => {
      setSisaDetik((s) => {
        if (s <= 1) {
          setSelesai(true)
          setBerjalan(false)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [berjalan, selesai])

  // Tentukan pad aktif dari sisa waktu berjalan.
  const { padAktif, sisaPadAktif, durasiPadAktif, indexPad } = useMemo(() => {
    let akumulasi = 0
    for (let i = 0; i < pad.length; i++) {
      const durasi = totalDetik[i]
      if (sisaDetik <= akumulasi + durasi || i === pad.length - 1) {
        return {
          padAktif: pad[i],
          sisaPadAktif: Math.max(0, akumulasi + durasi - sisaDetik),
          durasiPadAktif: durasi,
          indexPad: i,
        }
      }
      akumulasi += durasi
    }
    return {
      padAktif: undefined,
      sisaPadAktif: 0,
      durasiPadAktif: 1,
      indexPad: 0,
    }
  }, [sisaDetik, pad, totalDetik])

  const keKamera = useCallback(() => navigate('/kamera'), [navigate])

  if (!strip || pad.length === 0) {
    return (
      <div className="mx-auto w-full max-w-[420px] px-4 pt-4">
        <ScreenHeader title="Timer baca" backTo="/persiapan" />
        <p className="text-sm text-muted-foreground">Belum ada strip yang dipilih.</p>
      </div>
    )
  }

  const proporsi = durasiPadAktif > 0 ? sisaPadAktif / durasiPadAktif : 0
  const menit = Math.floor(sisaDetik / 60)
  const detik = sisaDetik % 60
  const persenKeseluruhan =
    totalKeseluruhan > 0 ? ((totalKeseluruhan - sisaDetik) / totalKeseluruhan) * 100 : 0

  return (
    <div className="flex min-h-dvh flex-col px-5 py-6">
      <ScreenHeader
        title="Timer baca"
        subtitle={`${strip.merek} · pad ${indexPad + 1} dari ${pad.length}`}
        backTo="/persiapan"
      />

      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <RingTimer value={proporsi}>
          <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {padAktif?.id ?? '-'}
          </span>
          <span className="tabular text-5xl font-bold tracking-tight">
            {String(menit).padStart(2, '0')}:{String(detik).padStart(2, '0')}
          </span>
          <span className="mt-1 text-sm text-muted-foreground">
            {sisaPadAktif} d dari {durasiPadAktif} d
          </span>
        </RingTimer>

        <div className="w-full max-w-sm">
          <Progress
            value={persenKeseluruhan}
            className="h-2"
            aria-label="Progres keseluruhan timer"
          />
          <p className="mt-2 text-center text-sm text-muted-foreground">
            Pad aktif:{' '}
            <span className="font-semibold text-foreground">{padAktif?.parameter ?? '-'}</span>
          </p>

          <ol className="scroll-thin mx-auto mt-3 flex max-h-40 gap-1.5 overflow-y-auto pb-1">
            {pad.map((p, i) => {
              const aktif = i === indexPad
              const sudahLewat = i < indexPad
              return (
                <li key={p.id} className="shrink-0">
                  <Badge
                    variant={aktif ? 'default' : sudahLewat ? 'secondary' : 'outline'}
                    className="px-2 py-1 font-mono text-[11px]"
                  >
                    {p.id}
                  </Badge>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      <div className="space-y-2 pb-6">
        {selesai ? (
          <PrimaryButton onClick={keKamera}>
            <Camera className="size-5" aria-hidden="true" />
            Lanjut ke kamera
          </PrimaryButton>
        ) : (
          <>
            <PrimaryButton onClick={() => setBerjalan((b) => !b)}>
              {berjalan ? (
                <>
                  <Pause className="size-5" aria-hidden="true" />
                  Jeda
                </>
              ) : (
                <>
                  <Play className="size-5" aria-hidden="true" />
                  Lanjutkan
                </>
              )}
            </PrimaryButton>
            <Button
              variant="ghost"
              onClick={keKamera}
              className="min-h-12 w-full gap-2 text-sm font-medium text-muted-foreground"
            >
              <FastForward className="size-4" aria-hidden="true" />
              Lewati timer, lanjut sekarang
            </Button>
          </>
        )}
        <p className="text-center text-xs text-muted-foreground">
          Baca strip tepat waktu pada setiap pad agar warna stabil.
        </p>
      </div>
    </div>
  )
}
