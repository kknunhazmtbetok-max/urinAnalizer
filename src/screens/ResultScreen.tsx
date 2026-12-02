import { useNavigate } from 'react-router-dom'
import { useSession } from 'state/useSession.ts'
import { Banner, SecondaryButton } from '../components/ui.tsx'
import { formatWaktu } from '../utils/tanggal.ts'
import type { PadReading } from '../types/strip.ts'

/**
 * Layar Hasil — meniru tampilan urine analyzer.
 *
 * Panel gelap, font monospace putih, nomor sampel kiri atas, merek strip kanan atas.
 * Titik kecil di kanan tiap baris = keyakinan (hijau tinggi, amber rendah).
 */
export default function ResultScreen() {
  const navigate = useNavigate()
  const { result, strip } = useSession()

  if (!result) {
    return (
      <div className="mx-auto w-full max-w-[420px] px-4 pt-4">
        <h1 className="text-xl font-semibold">Hasil</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Belum ada hasil. Mulai pemeriksaan dari Beranda.
        </p>
        <SecondaryButton className="mt-4" onClick={() => navigate('/periksa')}>
          Kembali ke Beranda
        </SecondaryButton>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-slate-100 px-4 py-4 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-[420px]">
        <div className="mb-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/periksa')}
            className="min-h-[48px] rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            ← Beranda
          </button>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatWaktu(result.dibuatPada)}
          </p>
        </div>

        {result.dummy && (
          <div className="mb-3">
            <Banner variant="warn" title="Peta warna dummy, belum divalidasi">
              Nilai di bawah berasal dari peta warna placeholder, bukan kalibrasi alat acuan.
              Jangan gunakan sebagai rujukan klinis.
            </Banner>
          </div>
        )}

        {/* Panel analyzer */}
        <div className="overflow-hidden rounded-2xl bg-slate-900 shadow-xl ring-1 ring-slate-700">
          <div className="flex items-start justify-between border-b border-slate-700 px-4 py-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400">Sampel</p>
              <p className="font-mono text-2xl font-bold tracking-widest text-white tabular">
                {result.nomorSampel}
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs uppercase tracking-wider text-slate-400">Strip</p>
              <p className="font-mono text-sm font-semibold text-white">{result.merek}</p>
              <p className="font-mono text-[11px] text-slate-500">{result.versi}</p>
            </div>
          </div>

          <table className="w-full font-mono text-sm text-white">
            <caption className="sr-only">Hasil pembacaan per pad</caption>
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-500">
                <th scope="col" className="px-4 py-2 text-left font-normal">
                  Item
                </th>
                <th scope="col" className="px-2 py-2 text-left font-normal">
                  Hasil
                </th>
                <th scope="col" className="px-2 py-2 text-right font-normal">
                  Satuan
                </th>
                <th scope="col" className="w-8 px-2 py-2">
                  <span className="sr-only">Keyakinan</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <ResultRow key={row.padId} row={row} />
              ))}
            </tbody>
          </table>

          <div className="border-t border-slate-700 px-4 py-3">
            <p className="text-center font-mono text-[11px] tracking-wide text-amber-400">
              * Hasil skrining, bukan diagnosis
            </p>
          </div>
        </div>

        {/* Legenda keyakinan */}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Keyakinan tinggi
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />
            Keyakinan rendah
          </span>
        </div>

        <div className="mt-4 space-y-2">
          <ActionRow
            label="Foto ulang"
            onClick={() => navigate('/kamera')}
            hint="Kembali ke kamera untuk pengambilan ulang"
          />
          <ActionRow
            label="Simpan hasil"
            onClick={() => navigate('/riwayat')}
            hint="Simpan ke riwayat di perangkat ini"
          />
          <ActionRow
            label="Bagikan PDF"
            onClick={() => {
              alert('Ekspor PDF diaktifkan pada Tahap 4.')
            }}
            hint="Unduh hasil sebagai berkas PDF"
          />
        </div>

        {strip?.dummy && (
          <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
            Merek {strip.merek} memakai peta warna dummy. Data acuan asli akan diisi dari
            kemasan strip dan kalibrasi alat acuan.
          </p>
        )}
      </div>
    </div>
  )
}

function ResultRow({ row }: { row: PadReading }) {
  const keyakinanTinggi = row.keyakinan >= 0.75
  const judulKeyakinan = `Keyakinan ${Math.round(row.keyakinan * 100)}%`

  return (
    <tr className="border-b border-slate-800/70 last:border-0">
      <th scope="row" className="px-4 py-2 text-left font-normal uppercase tracking-wider text-slate-300">
        {row.padId}
      </th>
      <td className="px-2 py-2 text-left font-semibold text-white">
        <span className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 shrink-0 rounded-full ring-1 ring-white/30"
            style={{
              backgroundColor: `rgb(${row.rgb[0]} ${row.rgb[1]} ${row.rgb[2]})`,
            }}
          />
          <span className="tabular">{row.label}</span>
        </span>
      </td>
      <td className="px-2 py-2 text-right text-slate-400">{row.satuan}</td>
      <td className="px-2 py-2">
        <span
          title={judulKeyakinan}
          aria-label={judulKeyakinan}
          className={[
            'block h-2.5 w-2.5 rounded-full',
            keyakinanTinggi ? 'bg-emerald-500' : 'bg-amber-500',
          ].join(' ')}
        />
      </td>
    </tr>
  )
}

function ActionRow({
  label,
  hint,
  onClick,
}: {
  label: string
  hint: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
    >
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-slate-400">
        →
      </span>
    </button>
  )
}
