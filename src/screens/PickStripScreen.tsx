import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Check } from 'lucide-react'
import { listStrips } from '../data/strips.ts'
import { useSession } from 'state/useSession.ts'
import { Banner, Card, PrimaryButton, ScreenHeader } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

/**
 * Pilih merek strip + tanggal kedaluwarsa.
 * Jumlah pad dan urutan parameter diambil dari berkas konfigurasi merek.
 */
export default function PickStripScreen() {
  const navigate = useNavigate()
  const { stripKey, kedaluwarsa, pilihStrip } = useSession()
  const strips = listStrips()

  const [terpilih, setTerpilih] = useState<string | null>(stripKey)
  const [tanggal, setTanggal] = useState<string>(kedaluwarsa ?? '')

  const status = useMemo(() => hitungStatusKedaluwarsa(tanggal || null), [tanggal])
  const tanggalInvalid = tanggal !== '' && !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)

  const lanjut = () => {
    if (!terpilih) return
    pilihStrip(terpilih, tanggal || null)
    navigate('/persiapan')
  }

  return (
    <div>
      <ScreenHeader
        title="Pilih strip"
        subtitle="Merek menentukan jumlah dan urutan pad"
        backTo="/periksa"
      />

      <div className="space-y-3">
        {strips.map((s) => {
          const aktif = terpilih === s.key
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => {
                setTerpilih(s.key)
                if (!tanggal && s.kedaluwarsaDefault) setTanggal(s.kedaluwarsaDefault)
              }}
              aria-pressed={aktif}
              className={cn(
                'block w-full rounded-2xl border p-4 text-left transition-colors',
                aktif
                  ? 'border-primary bg-accent ring-2 ring-primary/25'
                  : 'border-border bg-card text-card-foreground hover:bg-muted',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold leading-tight">{s.merek}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    versi {s.versi} · {s.jumlahPad} pad
                  </p>
                </div>
                <span
                  className={cn(
                    'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border-2',
                    aktif
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-muted-foreground/40',
                  )}
                >
                  {aktif && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}
                </span>
              </div>

              <div className="mt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Urutan pad
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {s.parameterIds.map((id) => (
                    <span
                      key={id}
                      className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground"
                    >
                      {id}
                    </span>
                  ))}
                </div>
              </div>

              {s.dummy && (
                <Badge
                  variant="outline"
                  className="mt-3 border-warning-border bg-warning-muted text-warning-muted-foreground"
                >
                  Peta warna dummy, belum divalidasi
                </Badge>
              )}
            </button>
          )
        })}
      </div>

      <Card className="mt-4">
        <Label htmlFor="kedaluwarsa" className="flex items-center gap-2 text-sm font-semibold">
          <CalendarDays className="size-4 text-primary" aria-hidden="true" />
          Tanggal kedaluwarsa strip
        </Label>
        <p className="mt-1 text-xs text-muted-foreground">
          Lihat kemasan strip. Kosongkan bila tidak diketahui.
        </p>
        <Input
          id="kedaluwarsa"
          type="date"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
          aria-invalid={tanggalInvalid}
          className={cn(
            'mt-2 rounded-xl text-base',
            tanggalInvalid && 'border-warning focus-visible:border-warning',
          )}
        />
        {tanggalInvalid && (
          <p className="mt-1 text-xs text-warning-muted-foreground">
            Format tanggal tidak valid. Gunakan YYYY-BB-HH.
          </p>
        )}
      </Card>

      {status && !tanggalInvalid && (
        <div className="mt-3">
          <Banner
            variant="warn"
            title={status.lewat ? 'Strip sudah kedaluwarsa' : 'Perhatian kedaluwarsa'}
          >
            {status.pesan} Tanggal: {formatTanggal(tanggal)}.
          </Banner>
        </div>
      )}

      <div className="mt-5">
        <PrimaryButton onClick={lanjut} disabled={!terpilih || tanggalInvalid}>
          Lanjut ke persiapan
        </PrimaryButton>
      </div>
    </div>
  )
}
