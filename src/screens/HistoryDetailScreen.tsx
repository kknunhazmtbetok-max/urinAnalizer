import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { Banner, Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { formatWaktu } from '../utils/tanggal.ts'
import { ambilScan } from '../data/db.ts'
import { csvRiwayat } from '../utils/csv.ts'
import { buatPdfHasil } from '../utils/pdf.ts'
import { namaBerkas, unduhBlob } from '../utils/unduh.ts'

/** Detail satu hasil pemeriksaan, dimuat dari IndexedDB berdasarkan id. */
export default function HistoryDetailScreen() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()

  const hasil = useLiveQuery(async () => {
    if (!id) return null
    return (await ambilScan(id)) ?? null
  }, [id])

  if (hasil === undefined) {
    return (
      <div>
        <ScreenHeader title="Detail hasil" backTo="/riwayat" />
        <Card>
          <p className="text-sm text-muted-foreground">Memuat hasil…</p>
        </Card>
      </div>
    )
  }

  if (hasil === null) {
    return (
      <div>
        <ScreenHeader title="Detail hasil" backTo="/riwayat" />
        <Banner variant="warn" title="Hasil tidak ditemukan">
          Hasil ini mungkin sudah dihapus atau tersimpan di perangkat lain. Riwayat hanya
          tersimpan lokal di browser ini.
        </Banner>
        <SecondaryButton className="mt-4" onClick={() => navigate('/riwayat')}>
          Kembali ke riwayat
        </SecondaryButton>
      </div>
    )
  }

  const eksporPdf = () => {
    unduhBlob(
      buatPdfHasil(hasil),
      namaBerkas(`stripscan-${hasil.nomorSampel}`, 'pdf', hasil.dibuatPada),
    )
    toast.success('PDF hasil diunduh.')
  }

  const eksporCsv = () => {
    unduhBlob(
      new Blob([csvRiwayat([hasil])], { type: 'text/csv;charset=utf-8' }),
      namaBerkas(`stripscan-${hasil.nomorSampel}`, 'csv', hasil.dibuatPada),
    )
    toast.success('CSV hasil diunduh.')
  }

  return (
    <div>
      <ScreenHeader
        title={`Sampel ${hasil.nomorSampel}`}
        subtitle={formatWaktu(hasil.dibuatPada)}
        backTo="/riwayat"
      />

      {hasil.dummy && (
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
            {hasil.nomorSampel}
          </p>
          <p className="font-mono text-sm text-white">{hasil.merek}</p>
        </div>
        <ul className="divide-y divide-slate-800">
          {hasil.rows.map((row) => (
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

      {hasil.fotoMentah && (
        <p className="mt-3 text-xs text-muted-foreground">
          Foto mentah mode penelitian tersimpan bersama hasil ini.
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <SecondaryButton className="gap-2 px-3" onClick={eksporCsv}>
          <FileSpreadsheet className="size-4" aria-hidden="true" />
          Ekspor CSV
        </SecondaryButton>
        <SecondaryButton className="gap-2 px-3" onClick={eksporPdf}>
          <FileText className="size-4" aria-hidden="true" />
          Ekspor PDF
        </SecondaryButton>
      </div>
    </div>
  )
}
