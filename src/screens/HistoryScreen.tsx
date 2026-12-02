import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import {
  ChevronRight,
  FileSpreadsheet,
  FileText,
  History as HistoryIcon,
  TriangleAlert,
} from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { formatWaktu } from '../utils/tanggal.ts'
import { daftarScan } from '../data/db.ts'
import type { ScanRecord } from '../data/db.ts'
import { csvRiwayat } from '../utils/csv.ts'
import { buatPdfRiwayat } from '../utils/pdf.ts'
import { namaBerkas, unduhBlob } from '../utils/unduh.ts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

type StatusRiwayat =
  | { status: 'ok'; data: ScanRecord[] }
  | { status: 'galat'; pesan: string }

/**
 * Riwayat pemeriksaan.
 *
 * Daftar penuh dibaca dari IndexedDB (Dexie) sehingga tetap ada setelah
 * aplikasi ditutup. Hasil sesi berjalan tetap ditampilkan sebagai cadangan
 * bila penulisan IndexedDB gagal.
 */
export default function HistoryScreen() {
  const { result } = useSession()
  const status = useLiveQuery(async (): Promise<StatusRiwayat> => {
    try {
      return { status: 'ok', data: await daftarScan() }
    } catch (err) {
      return {
        status: 'galat',
        pesan: err instanceof Error ? err.message : 'IndexedDB tidak dapat dibuka.',
      }
    }
  }, [])
  const [mengekspor, setMengekspor] = useState(false)

  // Gabungkan hasil sesi berjalan (bila ada) supaya tetap terlihat walau
  // penyimpanan lokal gagal. Dedupe berdasarkan id.
  const scans = useMemo<ScanRecord[] | undefined>(() => {
    if (status?.status !== 'ok') return undefined
    if (!result) return status.data
    return status.data.some((s) => s.id === result.id)
      ? status.data
      : [result, ...status.data]
  }, [status, result])

  const adaRiwayat = (scans?.length ?? 0) > 0

  const ambilData = async (): Promise<ScanRecord[]> => {
    if (scans) return scans
    return daftarScan()
  }

  const eksporCsv = async () => {
    setMengekspor(true)
    try {
      const data = await ambilData()
      if (data.length === 0) {
        toast.info('Belum ada riwayat untuk diekspor.')
        return
      }
      unduhBlob(
        new Blob([csvRiwayat(data)], { type: 'text/csv;charset=utf-8' }),
        namaBerkas('stripscan-riwayat', 'csv'),
      )
      toast.success(`${data.length} pemeriksaan diekspor ke CSV.`)
    } catch {
      toast.error('Gagal mengekspor CSV. Periksa izin penyimpanan browser.')
    } finally {
      setMengekspor(false)
    }
  }

  const eksporPdf = async () => {
    setMengekspor(true)
    try {
      const data = await ambilData()
      if (data.length === 0) {
        toast.info('Belum ada riwayat untuk diekspor.')
        return
      }
      unduhBlob(buatPdfRiwayat(data), namaBerkas('stripscan-riwayat', 'pdf'))
      toast.success('Ringkasan riwayat diunduh sebagai PDF.')
    } catch {
      toast.error('Gagal mengekspor PDF. Periksa izin penyimpanan browser.')
    } finally {
      setMengekspor(false)
    }
  }

  return (
    <div>
      <ScreenHeader title="Riwayat" subtitle="Tersimpan lokal di perangkat ini" />

      {status?.status === 'galat' ? (
        <Card>
          <div className="flex items-center gap-2">
            <TriangleAlert className="size-4 text-warning" aria-hidden="true" />
            <p className="text-sm font-semibold">Penyimpanan lokal tidak dapat dibuka</p>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Browser memblokir IndexedDB (mode privat/penyimpanan penuh). Hasil sesi ini
            tetap bisa dilihat, tetapi tidak tersimpan permanen.
          </p>
          <p className="mt-2 break-words font-mono text-[11px] text-muted-foreground">
            {status.pesan}
          </p>
          {result && (
            <p className="mt-2 text-xs text-muted-foreground">
              Hasil sampel {result.nomorSampel} masih ada di sesi berjalan.
            </p>
          )}
          <Button asChild className="mt-3 min-h-12 w-full rounded-xl">
            <Link to="/pengaturan">Buka Pengaturan</Link>
          </Button>
        </Card>
      ) : status === undefined ? (
        <Card>
          <p className="text-sm text-muted-foreground">Memuat riwayat…</p>
        </Card>
      ) : scans !== undefined && scans.length === 0 ? (
        <Card>
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-4 text-primary" aria-hidden="true" />
            <p className="text-sm font-medium">Belum ada riwayat</p>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Setiap pemeriksaan yang berhasil dibaca otomatis tersimpan di perangkat ini.
          </p>
          <Button asChild className="mt-3 min-h-12 w-full rounded-xl">
            <Link to="/periksa">Mulai pemeriksaan</Link>
          </Button>
        </Card>
      ) : scans !== undefined ? (
        <>
          <p className="mb-2 text-xs text-muted-foreground">
            {scans.length} pemeriksaan · terbaru lebih dulu
          </p>
          <ul className="space-y-3">
            {scans.map((scan) => (
              <li key={scan.id}>
                <Link to={`/riwayat/${scan.id}`} className="block">
                  <Card className="transition-colors hover:bg-muted">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-lg font-bold tracking-widest text-foreground">
                          {scan.nomorSampel}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatWaktu(scan.dibuatPada)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {scan.dummy && (
                          <Badge
                            variant="outline"
                            className="border-warning-border bg-warning-muted text-warning-muted-foreground"
                          >
                            DUMMY
                          </Badge>
                        )}
                        <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </div>
                    <p className="mt-2 truncate text-sm text-muted-foreground">
                      {scan.merek} · {scan.rows.length} pad
                    </p>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Card>
          <p className="text-sm text-muted-foreground">Memuat riwayat…</p>
        </Card>
      )}

      {status?.status === 'ok' && !adaRiwayat && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Bila sudah memindai tetapi riwayat tetap kosong, buka Pengaturan → Bersihkan
          cache &amp; muat ulang.
        </p>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <SecondaryButton
          className="gap-2 px-3"
          disabled={!adaRiwayat || mengekspor}
          onClick={() => void eksporCsv()}
        >
          <FileSpreadsheet className="size-4" aria-hidden="true" />
          Ekspor CSV
        </SecondaryButton>
        <SecondaryButton
          className="gap-2 px-3"
          disabled={!adaRiwayat || mengekspor}
          onClick={() => void eksporPdf()}
        >
          <FileText className="size-4" aria-hidden="true" />
          Ekspor PDF
        </SecondaryButton>
      </div>
      {adaRiwayat && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          CSV berisi satu baris per pad, termasuk RGB, Lab, dan keyakinan.
        </p>
      )}
    </div>
  )
}
