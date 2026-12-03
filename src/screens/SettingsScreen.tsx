import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import {
  Database,
  FlaskConical,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Banner, Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { listStrips } from '../data/strips.ts'
import { db, hapusSemuaData } from '../data/db.ts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { THEME_LABEL, THEME_MODES } from '@/theme/theme'
import type { ThemeMode } from '@/theme/theme'
import { useTheme } from '@/theme/useTheme'

const IKON_TEMA: Record<ThemeMode, typeof Sun> = {
  light: Sun,
  dark: Moon,
  system: Monitor,
  glass: Sparkles,
}

export default function SettingsScreen() {
  const { onboarded, setOnboarded, researchMode, setResearchMode, stripKey } = useSession()
  const { mode, resolved, setMode } = useTheme()
  const [dialogOnboarding, setDialogOnboarding] = useState(false)
  const [dialogHapus, setDialogHapus] = useState(false)
  const [menghapus, setMenghapus] = useState(false)
  const [memuatUlang, setMemuatUlang] = useState(false)
  const strips = listStrips()

  // -1 = IndexedDB diblokir/tidak tersedia, undefined = masih dimuat.
  const jumlahScan = useLiveQuery(() => db.scans.count().catch(() => -1), [])
  const jumlahPenelitian = useLiveQuery(() => db.penelitian.count().catch(() => -1), [])

  const bersihkanCache = async () => {
    setMemuatUlang(true)
    try {
      if ('serviceWorker' in navigator) {
        const registrasi = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrasi.map((r) => r.unregister()))
      }
      if ('caches' in window) {
        const kunci = await caches.keys()
        await Promise.all(kunci.map((k) => caches.delete(k)))
      }
    } catch {
      // Cache bisa diblokir; tetap muat ulang.
    } finally {
      window.location.reload()
    }
  }

  const hapusData = async () => {
    setMenghapus(true)
    try {
      await hapusSemuaData()
      toast.success('Semua data lokal dihapus.')
      setDialogHapus(false)
    } catch {
      toast.error('Gagal menghapus data lokal.')
    } finally {
      setMenghapus(false)
    }
  }

  return (
    <div>
      <ScreenHeader title="Pengaturan" />

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Tema tampilan</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Aktif: <span className="font-medium text-foreground">{THEME_LABEL[resolved]}</span>
            </p>
          </div>
          <Sparkles className="size-5 shrink-0 text-primary" aria-hidden="true" />
        </div>

        <Tabs
          value={mode}
          onValueChange={(nilai) => setMode(nilai as ThemeMode)}
          className="mt-3"
        >
          <TabsList className="grid h-auto w-full grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {THEME_MODES.map((item) => {
              const Icon = IKON_TEMA[item]
              return (
                <TabsTrigger key={item} value={item} className="min-h-12 gap-2 rounded-lg">
                  <Icon className="size-4" aria-hidden="true" />
                  {THEME_LABEL[item]}
                </TabsTrigger>
              )
            })}
          </TabsList>
        </Tabs>

        <p className="mt-3 text-xs text-muted-foreground">
          Mode <strong>Glass</strong> memakai latar gelap plum-violet dengan kartu kaca buram
          dan aksen lavender. Layar Hasil dan overlay kamera tetap memakai panel gelap khusus
          agar warna pad tidak terpengaruh tema.
        </p>
      </Card>

      <Card className="mt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold">Mode Penelitian</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Menyimpan foto mentah dan nilai RGB/Lab per pad, serta kolom input manual untuk
              hasil alat acuan.
            </p>
          </div>
          <Switch
            checked={researchMode}
            onCheckedChange={setResearchMode}
            aria-label="Aktifkan mode penelitian"
            className="mt-1 shrink-0"
          />
        </div>
        {researchMode && (
          <Button
            asChild
            variant="outline"
            className="mt-3 min-h-12 w-full gap-2 rounded-xl border-primary/30 bg-accent text-accent-foreground hover:bg-accent/70"
          >
            <Link to="/penelitian">
              <FlaskConical className="size-4" aria-hidden="true" />
              Buka Mode Penelitian
            </Link>
          </Button>
        )}
      </Card>

      <Card className="mt-3">
        <div className="flex items-center gap-2">
          <Database className="size-5 text-primary" aria-hidden="true" />
          <p className="text-sm font-semibold">Penyimpanan lokal</p>
        </div>

        <dl className="mt-2 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Hasil tersimpan</dt>
            <dd className="font-mono">{labelJumlah(jumlahScan)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Rekaman penelitian</dt>
            <dd className="font-mono">{labelJumlah(jumlahPenelitian)}</dd>
          </div>
        </dl>

        {(jumlahScan === -1 || jumlahPenelitian === -1) && (
          <div className="mt-3">
            <Banner variant="warn" title="IndexedDB tidak tersedia">
              Browser memblokir penyimpanan lokal (mode privat atau izin situs). Riwayat
              dan data penelitian tidak akan bertahan setelah halaman ditutup.
            </Banner>
          </div>
        )}

        <p className="mt-3 text-xs text-muted-foreground">
          Data hanya tersimpan di browser ini. Menghapus data situs di browser juga
          menghapus riwayat.
        </p>

        <SecondaryButton
          className="mt-3 gap-2"
          disabled={memuatUlang}
          onClick={() => void bersihkanCache()}
        >
          <RefreshCw
            className={['size-4', memuatUlang ? 'animate-spin' : ''].join(' ')}
            aria-hidden="true"
          />
          {memuatUlang ? 'Memuat ulang…' : 'Bersihkan cache & muat ulang'}
        </SecondaryButton>
        <p className="mt-1 text-center text-[11px] text-muted-foreground">
          Gunakan bila aplikasi menampilkan versi lama setelah pembaruan.
        </p>

        <Button
          variant="destructive"
          className="mt-3 min-h-12 w-full gap-2 rounded-xl"
          onClick={() => setDialogHapus(true)}
        >
          <Trash2 className="size-4" aria-hidden="true" />
          Hapus semua data
        </Button>

        <Dialog open={dialogHapus} onOpenChange={setDialogHapus}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hapus semua data lokal?</DialogTitle>
              <DialogDescription>
                Semua hasil pemeriksaan dan rekaman penelitian di perangkat ini akan
                dihapus permanen. Tema dan status onboarding tidak berubah.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="ghost"
                className="min-h-11"
                onClick={() => setDialogHapus(false)}
              >
                Batal
              </Button>
              <Button
                variant="destructive"
                className="min-h-11"
                disabled={menghapus}
                onClick={() => void hapusData()}
              >
                {menghapus ? 'Menghapus…' : 'Hapus'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>

      <Card className="mt-3">
        <p className="text-sm font-semibold">Konfigurasi strip</p>
        <ul className="mt-2 space-y-2">
          {strips.map((s) => (
            <li
              key={s.key}
              className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{s.merek}</p>
                <p className="text-xs text-muted-foreground">
                  {s.jumlahPad} pad · versi {s.versi}
                  {s.key === stripKey && ' · sedang dipakai'}
                </p>
              </div>
              {s.dummy && (
                <Badge
                  variant="outline"
                  className="shrink-0 border-warning-border bg-warning-muted text-warning-muted-foreground"
                >
                  DUMMY
                </Badge>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Peta warna acuan diisi dari kemasan strip dan kalibrasi alat acuan. Nilai pada
          konfigurasi dummy belum boleh dipakai sebagai rujukan klinis.
        </p>
      </Card>

      <Card className="mt-3">
        <p className="text-sm font-semibold">Aplikasi</p>
        <dl className="mt-2 space-y-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Versi</dt>
            <dd className="font-mono">0.1.0 · Tahap 4</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Tema</dt>
            <dd>
              {THEME_LABEL[mode]}
              {mode === 'system' && ` (${THEME_LABEL[resolved]})`}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Onboarding</dt>
            <dd>{onboarded ? 'Sudah selesai' : 'Belum selesai'}</dd>
          </div>
        </dl>

        <SecondaryButton className="mt-3 gap-2" onClick={() => setDialogOnboarding(true)}>
          <RotateCcw className="size-4" aria-hidden="true" />
          Tampilkan onboarding lagi
        </SecondaryButton>
        <Dialog open={dialogOnboarding} onOpenChange={setDialogOnboarding}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Tampilkan onboarding lagi?</DialogTitle>
              <DialogDescription>
                Layar pengenalan akan muncul sebelum Anda bisa memeriksa strip. Pengaturan lain
                tidak berubah.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="ghost"
                className="min-h-11"
                onClick={() => setDialogOnboarding(false)}
              >
                Batal
              </Button>
              <Button
                className="min-h-11"
                onClick={() => {
                  setOnboarded(false)
                  setDialogOnboarding(false)
                  toast.info('Onboarding akan ditampilkan lagi.')
                }}
              >
                Tampilkan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </Card>

      <Card className="mt-3">
        <p className="text-sm font-semibold">Tentang</p>
        <p className="mt-1 text-sm text-muted-foreground">
          StripScan adalah alat <strong className="text-foreground">skrining</strong> untuk
          penelitian. Hasilnya bukan diagnosis dan tidak menggantikan pemeriksaan laboratorium.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Pembacaan memakai computer vision klasik: koreksi white balance, konversi CIELAB,
          dan jarak Delta E. Tanpa machine learning.
        </p>
      </Card>
    </div>
  )
}

function labelJumlah(nilai: number | undefined): string {
  if (nilai === undefined) return '…'
  if (nilai < 0) return 'Tidak tersedia'
  return String(nilai)
}
