import { useNavigate } from 'react-router-dom'
import { ChevronRight, ClipboardCheck } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { listStrips } from '../data/strips.ts'
import { Banner, Card, PrimaryButton, SecondaryButton } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

export default function HomeScreen() {
  const navigate = useNavigate()
  const { strip, stripKey, kedaluwarsa, checklist } = useSession()
  const strips = listStrips()
  const stripTerpilih = strips.find((s) => s.key === stripKey)
  const status = hitungStatusKedaluwarsa(kedaluwarsa)

  const checklistSelesai = checklist.filter((c) => c.done).length
  const persenSiap = checklist.length > 0 ? (checklistSelesai / checklist.length) * 100 : 0
  const semuaStripDummy = strips.every((s) => s.dummy)

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-medium text-primary">StripScan</p>
        <h1 className="mt-0.5 text-2xl font-bold tracking-tight">Periksa urine</h1>
      </header>

      {semuaStripDummy && (
        <Banner variant="warn" title="Peta warna dummy, belum divalidasi">
          Warna acuan pada aplikasi ini masih placeholder untuk pengembangan. Hasil yang
          ditampilkan <strong>bukan nilai klinis</strong> dan tidak boleh dipakai sebagai
          rujukan. Data asli akan diisi dari kemasan strip dan kalibrasi alat acuan.
        </Banner>
      )}

      {status && (
        <Banner variant="warn" title={status.lewat ? 'Strip kedaluwarsa' : 'Peringatan kedaluwarsa'}>
          Tanggal kedaluwarsa {formatTanggal(kedaluwarsa!)}. {status.pesan}
        </Banner>
      )}

      <Card>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Strip aktif
            </p>
            <p className="mt-1 text-lg font-semibold leading-tight">
              {strip ? strip.merek : 'Belum dipilih'}
            </p>
            {strip && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {strip.jumlahPad} pad · versi {strip.versi}
              </p>
            )}
          </div>
          {strip && strip.dummy && (
            <Badge
              variant="outline"
              className="shrink-0 border-warning-border bg-warning-muted text-warning-muted-foreground"
            >
              DUMMY
            </Badge>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <PrimaryButton onClick={() => navigate('/pilih-strip')}>
            {strip ? 'Ganti strip' : 'Pilih merek strip'}
          </PrimaryButton>
          {strip && (
            <SecondaryButton onClick={() => navigate('/persiapan')}>
              Lanjut ke persiapan
            </SecondaryButton>
          )}
        </div>
      </Card>

      {strip && (
        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Persiapan
            </p>
            <ClipboardCheck className="size-4 text-primary" aria-hidden="true" />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {checklistSelesai} dari {checklist.length} pemeriksaan siap
          </p>
          <Progress value={persenSiap} className="mt-3 h-2" aria-label="Kesiapan pemeriksaan" />
          {stripTerpilih?.kedaluwarsaDefault && !kedaluwarsa && (
            <p className="mt-3 text-xs text-muted-foreground">
              Kedaluwarsa bawaan {formatTanggal(stripTerpilih.kedaluwarsaDefault)}.
            </p>
          )}
        </Card>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Merek tersedia
        </h2>
        <ul className="space-y-2">
          {strips.map((s) => (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => navigate('/pilih-strip')}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 text-left text-card-foreground transition-colors hover:bg-muted"
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{s.merek}</span>
                  <span className="block text-xs text-muted-foreground">{s.jumlahPad} pad</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {s.dummy && (
                    <Badge
                      variant="outline"
                      className="border-warning-border bg-warning-muted text-warning-muted-foreground"
                    >
                      DUMMY
                    </Badge>
                  )}
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <p className="pt-2 text-center text-xs text-muted-foreground">
        Hasil skrining, bukan diagnosis.
      </p>
    </div>
  )
}
