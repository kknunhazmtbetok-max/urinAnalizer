import { useNavigate } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { Banner, Card, PrimaryButton, ScreenHeader } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'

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
            className="underline underline-offset-2"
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
        <p className="text-sm font-semibold">Daftar periksa</p>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Centang setiap item. Lanjut hanya jika semuanya siap.
        </p>

        <ul className="mt-3 space-y-1.5">
          {checklist.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                onClick={() => toggleChecklist(item.key)}
                aria-pressed={item.done}
                className={[
                  'flex min-h-[56px] w-full items-center gap-3 rounded-xl border px-3 text-left transition-colors',
                  item.done
                    ? 'border-brand-300 bg-brand-50 dark:border-brand-800 dark:bg-brand-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800',
                ].join(' ')}
              >
                <span
                  className={[
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2',
                    item.done
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-slate-300 dark:border-slate-600',
                  ].join(' ')}
                >
                  {item.done && (
                    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
                      <path
                        d="M5 12.5l4.5 4.5L19 7.5"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight">{item.label}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {item.hint}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>

      <div className="mt-4 space-y-2">
        <PrimaryButton onClick={() => navigate('/timer')} disabled={belumSiap.length > 0}>
          {belumSiap.length > 0
            ? `Sisa ${belumSiap.length} item belum siap`
            : 'Mulai timer baca'}
        </PrimaryButton>
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Timer mengikuti waktu baca per pad dari konfigurasi merek.
        </p>
      </div>
    </div>
  )
}
