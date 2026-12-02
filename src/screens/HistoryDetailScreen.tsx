import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FileDown } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Banner, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { formatWaktu } from '../utils/tanggal.ts'

/** Detail satu hasil pemeriksaan. */
export default function HistoryDetailScreen() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const { result } = useSession()

  if (!result || result.id !== id) {
    return (
      <div>
        <ScreenHeader title="Detail hasil" backTo="/riwayat" />
        <Banner variant="warn" title="Hasil tidak ditemukan">
          Hasil ini tidak ada di sesi ini. Penyimpanan penuh ke IndexedDB aktif pada Tahap 4.
        </Banner>
        <SecondaryButton className="mt-4" onClick={() => navigate('/riwayat')}>
          Kembali ke riwayat
        </SecondaryButton>
      </div>
    )
  }

  return (
    <div>
      <ScreenHeader
        title={`Sampel ${result.nomorSampel}`}
        subtitle={formatWaktu(result.dibuatPada)}
        backTo="/riwayat"
      />

      {result.dummy && (
        <div className="mb-3">
          <Banner variant="warn" title="Peta warna dummy, belum divalidasi">
            Nilai berasal dari peta warna placeholder.
          </Banner>
        </div>
      )}

      {/* Panel analyzer sengaja memakai warna eksplisit, bukan token tema. */}
      <div className="overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-700">
        <div className="flex items-start justify-between border-b border-slate-700 px-4 py-3">
          <p className="font-mono text-xl font-bold tracking-widest text-white tabular">
            {result.nomorSampel}
          </p>
          <p className="font-mono text-sm text-white">{result.merek}</p>
        </div>
        <ul className="divide-y divide-slate-800">
          {result.rows.map((row) => (
            <li key={row.padId} className="flex items-center justify-between gap-3 px-4 py-2">
              <span className="flex items-center gap-2 font-mono text-sm text-slate-300">
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-4 rounded-full ring-1 ring-white/30"
                  style={{ backgroundColor: `rgb(${row.rgb[0]} ${row.rgb[1]} ${row.rgb[2]})` }}
                />
                {row.padId}
              </span>
              <span className="flex items-center gap-2 font-mono text-sm">
                <span className="font-semibold text-white">{row.label}</span>
                <span className="text-slate-400">{row.satuan}</span>
                <span
                  title={`Keyakinan ${Math.round(row.keyakinan * 100)}%`}
                  aria-label={`Keyakinan ${Math.round(row.keyakinan * 100)}%`}
                  className={[
                    'h-2.5 w-2.5 rounded-full',
                    row.keyakinan >= 0.75 ? 'bg-emerald-500' : 'bg-amber-500',
                  ].join(' ')}
                />
              </span>
            </li>
          ))}
        </ul>
        <div className="border-t border-slate-700 px-4 py-3">
          <p className="text-center font-mono text-[11px] tracking-wide text-amber-400">
            * Hasil skrining, bukan diagnosis
          </p>
        </div>
      </div>

      <SecondaryButton
        className="mt-4 gap-2"
        onClick={() => {
          toast.info('Ekspor PDF dan CSV diaktifkan pada Tahap 4.')
        }}
      >
        <FileDown className="size-4" aria-hidden="true" />
        Ekspor PDF / CSV
      </SecondaryButton>
    </div>
  )
}
