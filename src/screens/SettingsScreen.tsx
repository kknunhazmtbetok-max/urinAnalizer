import { Link } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { listStrips } from '../data/strips.ts'

export default function SettingsScreen() {
  const { onboarded, setOnboarded, researchMode, setResearchMode, stripKey } = useSession()
  const strips = listStrips()

  return (
    <div>
      <ScreenHeader title="Pengaturan" />

      <Card>
        <p className="text-sm font-semibold">Mode Penelitian</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Menyimpan foto mentah dan nilai RGB/Lab per pad, serta kolom input manual untuk
          hasil alat acuan. Berguna untuk validasi dan pelaporan penelitian.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={researchMode}
          onClick={() => setResearchMode(!researchMode)}
          className="mt-3 flex min-h-[48px] w-full items-center justify-between rounded-xl border border-slate-200 px-3 dark:border-slate-800"
        >
          <span className="text-sm font-medium">Aktifkan mode penelitian</span>
          <span
            aria-hidden="true"
            className={[
              'relative h-6 w-11 rounded-full transition-colors',
              researchMode ? 'bg-brand-600' : 'bg-slate-300 dark:bg-slate-700',
            ].join(' ')}
          >
            <span
              className={[
                'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all',
                researchMode ? 'left-[22px]' : 'left-0.5',
              ].join(' ')}
            />
          </span>
        </button>
        {researchMode && (
          <Link
            to="/penelitian"
            className="mt-3 flex min-h-[48px] items-center justify-center rounded-xl border border-brand-300 bg-brand-50 font-medium text-brand-800 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200"
          >
            Buka Mode Penelitian
          </Link>
        )}
      </Card>

      <Card className="mt-3">
        <p className="text-sm font-semibold">Konfigurasi strip</p>
        <ul className="mt-2 space-y-2">
          {strips.map((s) => (
            <li
              key={s.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{s.merek}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {s.jumlahPad} pad · versi {s.versi}
                  {s.key === stripKey && ' · sedang dipakai'}
                </p>
              </div>
              {s.dummy && (
                <span className="shrink-0 rounded-full bg-warn-100 px-2 py-0.5 text-[11px] font-semibold text-warn-800 dark:bg-warn-900/60 dark:text-warn-100">
                  DUMMY
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Peta warna acuan diisi dari kemasan strip dan kalibrasi alat acuan. Nilai pada
          konfigurasi dummy belum boleh dipakai sebagai rujukan klinis.
        </p>
      </Card>

      <Card className="mt-3">
        <p className="text-sm font-semibold">Aplikasi</p>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500 dark:text-slate-400">Versi</dt>
            <dd className="font-mono">0.1.0 (Tahap 1)</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500 dark:text-slate-400">Tema</dt>
            <dd>Otomatis mengikuti sistem</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500 dark:text-slate-400">Onboarding</dt>
            <dd>{onboarded ? 'Sudah selesai' : 'Belum selesai'}</dd>
          </div>
        </dl>
        <SecondaryButton
          className="mt-3"
          onClick={() => {
            setOnboarded(false)
          }}
        >
          Tampilkan onboarding lagi
        </SecondaryButton>
      </Card>

      <Card className="mt-3">
        <p className="text-sm font-semibold">Tentang</p>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          StripScan adalah alat <strong>skrining</strong> untuk penelitian. Hasilnya bukan
          diagnosis dan tidak menggantikan pemeriksaan laboratorium.
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Pembacaan memakai computer vision klasik: koreksi white balance, konversi
          CIELAB, dan jarak Delta E. Tanpa machine learning.
        </p>
      </Card>
    </div>
  )
}
