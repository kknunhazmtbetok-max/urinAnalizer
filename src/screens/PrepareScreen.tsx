import { useNavigate } from 'react-router-dom'
import { Check, ClipboardList, Timer } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Banner, Card, PrimaryButton, ScreenHeader } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'
import { cn } from '@/lib/utils'

/** Layar persiapan: checklist sebelum membaca strip. */
export default function PrepareScreen() {
  const navigate = useNavigate()
  const { strip, kedaluwarsa, checklist, toggleChecklist } = useSession()

  const status = hitungStatusKedaluwarsa(kedaluwarsa)
  const belumSiap = checklist.filter((c) => !c.done)

  if (!strip) {
    return (
      <div>
        <ScreenHeader title="Persiapan" backTo="/pilih-strip" />
        <Banner variant="warn" title="Strip belum dipilih">
          Pilih merek strip terlebih dahulu.{' '}
          <button
            type="button"
            onClick={() => navigate('/pilih-strip')}
            className="font-medium underline underline-offset-2"
          >
            Pilih sekarang
          </button>
        </Banner>
      </div>
    )
  }

  return (
    <div>
      <ScreenHeader
        title="Persiapan"
        subtitle={`${strip.merek} · ${strip.jumlahPad} pad`}
        backTo="/pilih-strip"
      />

      {status?.lewat && (
        <div className="mb-3">
          <Banner variant="warn" title="Strip kedaluwarsa">
            {status.pesan} Tetap boleh melanjutkan, tetapi hasilnya tidak valid.{' '}
            {formatTanggal(kedaluwarsa)}
          </Banner>
        </div>
      )}

      <Card>
        <div className="flex items-center gap-2">
          <ClipboardList className="size-4 text-primary" aria-hidden="true" />
          <p className="text-sm font-semibold">Daftar periksa</p>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Centang setiap item. Lanjut hanya jika semuanya siap.
        </p>

        <ul className="mt-3 space-y-1.5">
          {checklist.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => toggleChecklist(item.key)}
                aria-pressed={item.done}
                className={cn(
                  'flex min-h-[56px] w-full items-center gap-3 rounded-xl border px-3 text-left transition-colors',
                  item.done
                    ? 'border-primary/30 bg-accent'
                    : 'border-border bg-card hover:bg-muted',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 shrink-0 items-center justify-center rounded-md border-2',
                    item.done
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-muted-foreground/40',
                  )}
                >
                  {item.done && (
                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight">{item.label}</span>
                  <span className="block text-xs text-muted-foreground">{item.hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-4 space-y-2">
        <PrimaryButton onClick={() => navigate('/timer')} disabled={belumSiap.length > 0}>
          {belumSiap.length > 0 ? (
            `Sisa ${belumSiap.length} item belum siap`
          ) : (
            <>
              <Timer className="size-5" aria-hidden="true" />
              Mulai timer baca
            </>
          )}
        </PrimaryButton>
        <p className="text-center text-xs text-muted-foreground">
          Timer mengikuti waktu baca per pad dari konfigurasi merek.
        </p>
      </div>
    </div>
  )
}
