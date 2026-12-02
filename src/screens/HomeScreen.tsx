import { useNavigate } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { listStrips } from '../data/strips.ts'
import { Banner, Card, PrimaryButton, SecondaryButton } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'

export default function HomeScreen() {
  const navigate = useNavigate()
  const { strip, stripKey, kedaluwarsa, checklist } = useSession()
  const strips = listStrips()
  const stripTerpilih = strips.find((s) => s.key === stripKey)
  const status = hitungStatusKedaluwarsa(kedaluwarsa)

  const checklistSelesai = checklist.filter((c) => c.done).length
  const semuaStripDummy = strips.every((s) => s.dummy)

  return (
    <div className="space-y-4">
      <header>
        <p className="text-sm font-medium text-brand-600 dark:text-brand-400">StripScan</p>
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
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Strip aktif
            </p>
            <p className="mt-1 text-lg font-semibold leading-tight">
              {strip ? strip.merek : 'Belum dipilih'}
            </p>
            {strip && (
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                {strip.jumlahPad} pad · versi {strip.versi}
              </p>
            )}
          </div>
          {strip && strip.dummy && (
            <span className="shrink-0 rounded-full bg-warn-100 px-2.5 py-1 text-xs font-semibold text-warn-800 dark:bg-warn-900/60 dark:text-warn-100">
              DUMMY
            </span>
          )}
        </div>

        <div className="mt-4 space-y-2">
          <PrimaryButton onClick={() => navigate('/pilih-strip')}>
            {strip ? 'Ganti strip' : 'Pilih merek strip'}
          </PrimaryButton>
          {strip && (
            <SecondaryButton onClick={() => navigate('/persiapan')}>Lanjut ke persiapan</SecondaryButton>
          )}
        </div>
      </Card>

      {strip && (
        <Card>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Persiapan
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {checklistSelesai} dari {checklist.length} pemeriksaan siap
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-brand-600 transition-all dark:bg-brand-400"
              style={{ width: `${(checklistSelesai / checklist.length) * 100}%` }}
            />
          </div>
          {stripTerpilih?.kedaluwarsaDefault && !kedaluwarsa && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Kedaluwarsa bawaan {formatTanggal(stripTerpilih.kedaluwarsaDefault)}.
            </p>
          )}
        </Card>
      )}

      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Merek tersedia
        </h2>
        <ul className="space-y-2">
          {strips.map((s) => (
            <li key={s.key}>
              <button
                type="button"
                onClick={() => navigate('/pilih-strip')}
                className={[
                  'flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 text-left transition-colors',
                  'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800',
                ].join(' ')}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{s.merek}</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {s.jumlahPad} pad
                  </span>
                </span>
                {s.dummy && (
                  <span className="shrink-0 rounded-full bg-warn-100 px-2 py-0.5 text-[11px] font-semibold text-warn-800 dark:bg-warn-900/60 dark:text-warn-100">
                    DUMMY
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <p className="pt-2 text-center text-xs text-slate-500 dark:text-slate-400">
        Hasil skrining, bukan diagnosis.
      </p>
    </div>
  )
}
