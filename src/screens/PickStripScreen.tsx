import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listStrips } from '../data/strips.ts'
import { useSession } from 'state/useSession.ts'
import { Banner, Card, PrimaryButton, ScreenHeader } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'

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
              className={[
                'block w-full rounded-2xl border p-4 text-left transition-colors',
                aktif
                  ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/30 dark:bg-brand-950/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold leading-tight">{s.merek}</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    versi {s.versi} · {s.jumlahPad} pad
                  </p>
                </div>
                <span
                  className={[
                    'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
                    aktif
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-slate-300 dark:border-slate-600',
                  ].join(' ')}
                >
                  {aktif && (
                    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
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
              </div>

              <div className="mt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Urutan pad
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {s.parameterIds.map((id) => (
                    <span
                      key={id}
                      className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {id}
                    </span>
                  ))}
                </div>
              </div>

              {s.dummy && (
                <p className="mt-3 rounded-lg bg-warn-100 px-2 py-1 text-xs font-medium text-warn-800 dark:bg-warn-900/60 dark:text-warn-100">
                  Peta warna dummy, belum divalidasi
                </p>
              )}
            </button>
          )
        })}
      </div>

      <Card className="mt-4">
        <label htmlFor="kedaluwarsa" className="block text-sm font-semibold">
          Tanggal kedaluwarsa strip
        </label>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Lihat kemasan strip. Kosongkan bila tidak diketahui.
        </p>
        <input
          id="kedaluwarsa"
          type="date"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
          className={[
            'mt-2 w-full rounded-xl border bg-white px-3 py-2.5 text-base',
            'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30',
            'dark:bg-slate-950 dark:text-slate-100',
            tanggalInvalid ? 'border-warn-500' : 'border-slate-300 dark:border-slate-700',
          ].join(' ')}
        />
        {tanggalInvalid && (
          <p className="mt-1 text-xs text-warn-700 dark:text-warn-300">
            Format tanggal tidak valid. Gunakan YYYY-BB-HH.
          </p>
        )}
      </Card>

      {status && !tanggalInvalid && (
        <div className="mt-3">
          <Banner variant="warn" title={status.lewat ? 'Strip sudah kedaluwarsa' : 'Perhatian kedaluwarsa'}>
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
