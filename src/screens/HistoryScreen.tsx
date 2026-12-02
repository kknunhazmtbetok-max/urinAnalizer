import { Link } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { formatWaktu } from '../utils/tanggal.ts'

/**
 * Riwayat pemeriksaan.
 *
 * Tahap 1: hanya hasil pada sesi berjalan (belum ada IndexedDB).
 * Tahap 4: daftar penuh dari Dexie/IndexedDB + ekspor PDF & CSV.
 */
export default function HistoryScreen() {
  const { result } = useSession()

  return (
    <div>
      <ScreenHeader title="Riwayat" subtitle="Hasil pemeriksaan tersimpan di perangkat ini" />

      {result ? (
        <ul className="space-y-3">
          <li>
            <Link
              to={`/riwayat/${result.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-lg font-bold tracking-widest text-slate-800 dark:text-slate-100">
                    {result.nomorSampel}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {formatWaktu(result.dibuatPada)}
                  </p>
                </div>
                {result.dummy && (
                  <span className="shrink-0 rounded-full bg-warn-100 px-2 py-0.5 text-[11px] font-semibold text-warn-800 dark:bg-warn-900/60 dark:text-warn-100">
                    DUMMY
                  </span>
                )}
              </div>
              <p className="mt-2 truncate text-sm text-slate-600 dark:text-slate-300">
                {result.merek} · {result.rows.length} pad
              </p>
            </Link>
          </li>
        </ul>
      ) : (
        <Card>
          <p className="text-sm font-medium">Belum ada riwayat</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Hasil pemeriksaan yang disimpan akan muncul di sini. Penyimpanan penuh ke
            IndexedDB aktif pada Tahap 4.
          </p>
          <Link
            to="/periksa"
            className="mt-3 flex min-h-[48px] items-center justify-center rounded-xl bg-brand-600 px-4 font-medium text-white hover:bg-brand-700"
          >
            Mulai pemeriksaan
          </Link>
        </Card>
      )}

      <div className="mt-4">
        <SecondaryButton
          onClick={() => {
            alert('Ekspor PDF dan CSV diaktifkan pada Tahap 4.')
          }}
        >
          Ekspor PDF / CSV
        </SecondaryButton>
      </div>
    </div>
  )
}
