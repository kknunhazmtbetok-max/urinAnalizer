import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { ChevronRight, FileDown, History as HistoryIcon } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { formatWaktu } from '../utils/tanggal.ts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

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
            <Link to={`/riwayat/${result.id}`} className="block">
              <Card className="transition-colors hover:bg-muted">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-lg font-bold tracking-widest text-foreground">
                      {result.nomorSampel}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatWaktu(result.dibuatPada)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {result.dummy && (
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
                  {result.merek} · {result.rows.length} pad
                </p>
              </Card>
            </Link>
          </li>
        </ul>
      ) : (
        <Card>
          <div className="flex items-center gap-2">
            <HistoryIcon className="size-4 text-primary" aria-hidden="true" />
            <p className="text-sm font-medium">Belum ada riwayat</p>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Hasil pemeriksaan yang disimpan akan muncul di sini. Penyimpanan penuh ke
            IndexedDB aktif pada Tahap 4.
          </p>
          <Button asChild className="mt-3 min-h-12 w-full rounded-xl">
            <Link to="/periksa">Mulai pemeriksaan</Link>
          </Button>
        </Card>
      )}

      <div className="mt-4">
        <SecondaryButton
          className="gap-2"
          onClick={() => {
            toast.info('Ekspor PDF dan CSV diaktifkan pada Tahap 4.')
          }}
        >
          <FileDown className="size-4" aria-hidden="true" />
          Ekspor PDF / CSV
        </SecondaryButton>
      </div>
    </div>
  )
}
