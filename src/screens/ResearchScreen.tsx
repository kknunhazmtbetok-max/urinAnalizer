import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { FileSpreadsheet, Save } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import {
  ambilPenelitian,
  ambilScanTerbaru,
  buatRecordPenelitian,
  daftarPenelitian,
  simpanPenelitian,
} from '../data/db.ts'
import { csvPenelitian } from '../utils/csv.ts'
import { namaBerkas, unduhBlob } from '../utils/unduh.ts'
import { formatWaktu } from '../utils/tanggal.ts'

/**
 * Mode Penelitian.
 *
 * Menyimpan foto mentah (bila mode aktif saat memindai), RGB/Lab per pad,
 * hasil alat acuan, dan waktu baca ke IndexedDB. Data dapat diekspor ke CSV
 * untuk analisis di spreadsheet.
 */
export default function ResearchScreen() {
  const { strip, result } = useSession()
  const [catatan, setCatatan] = useState('')
  const [acuan, setAcuan] = useState<Record<string, string>>({})
  const [waktuBaca, setWaktuBaca] = useState<Record<string, string>>({})
  const [menyimpan, setMenyimpan] = useState(false)

  // Setelah halaman dimuat ulang, `result` sesi kosong; pakai hasil terbaru
  // dari IndexedDB supaya data penelitian tetap bisa dilengkapi.
  const hasilTerbaru = useLiveQuery(() => ambilScanTerbaru(), [])
  const scan = result ?? hasilTerbaru ?? null
  const rows = scan?.rows ?? []

  const tersimpan = useLiveQuery(
    () => (scan ? ambilPenelitian(scan.id) : Promise.resolve(undefined)),
    [scan?.id],
  )

  useEffect(() => {
    if (!tersimpan) {
      // Sampel baru / belum punya rekaman: kosongkan input manual agar tidak
      // terbawa dari sampel sebelumnya.
      setCatatan('')
      setAcuan({})
      setWaktuBaca({})
      return
    }
    setCatatan(tersimpan.catatan)
    setAcuan(Object.fromEntries(tersimpan.pad.map((p) => [p.padId, p.acuan])))
    setWaktuBaca(
      Object.fromEntries(
        tersimpan.pad.map((p) => [
          p.padId,
          p.waktuBacaDetik === null ? '' : String(p.waktuBacaDetik),
        ]),
      ),
    )
  }, [tersimpan, scan?.id])

  const simpan = async () => {
    if (!scan) {
      toast.error('Belum ada hasil pemeriksaan untuk disimpan.')
      return
    }
    setMenyimpan(true)
    try {
      const record = buatRecordPenelitian({ scan, catatan, acuan, waktuBaca })
      await simpanPenelitian(record)
      toast.success('Data penelitian tersimpan di perangkat ini.')
    } catch {
      toast.error('Gagal menyimpan data penelitian. Penyimpanan mungkin penuh.')
    } finally {
      setMenyimpan(false)
    }
  }

  const eksporCsv = async () => {
    try {
      const semua = await daftarPenelitian()
      if (semua.length === 0) {
        toast.info('Belum ada data penelitian tersimpan. Simpan dulu sebelum ekspor.')
        return
      }
      unduhBlob(
        new Blob([csvPenelitian(semua)], { type: 'text/csv;charset=utf-8' }),
        namaBerkas('stripscan-penelitian', 'csv'),
      )
      toast.success(`${semua.length} rekaman penelitian diekspor ke CSV.`)
    } catch {
      toast.error('Gagal mengekspor CSV penelitian.')
    }
  }

  return (
    <div>
      <ScreenHeader
        title="Mode Penelitian"
        subtitle="Bandingkan pembacaan dengan alat acuan"
        backTo="/pengaturan"
      />

      <Card>
        <p className="text-sm font-semibold">Sampel</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {scan
            ? `Sampel ${scan.nomorSampel} · ${scan.merek} · ${formatWaktu(scan.dibuatPada)}`
            : 'Belum ada hasil tersimpan. Lakukan pemeriksaan lebih dulu.'}
        </p>
        {scan && (
          <p className="mt-2 text-xs text-muted-foreground">
            {scan.fotoMentah
              ? 'Foto mentah tersedia dan akan disimpan bersama data penelitian.'
              : 'Foto mentah tidak tersedia. Aktifkan Mode Penelitian sebelum memindai agar foto ikut tersimpan.'}
          </p>
        )}
        {tersimpan && (
          <p className="mt-2 text-xs font-medium text-primary">
            Rekaman penelitian sudah ada — menyimpan lagi akan memperbaruinya.
          </p>
        )}
      </Card>

      <Tabs defaultValue="data" className="mt-3">
        <TabsList className="grid h-auto w-full grid-cols-2 rounded-xl bg-muted p-1">
          <TabsTrigger value="data" className="min-h-11 rounded-lg">
            Data pad
          </TabsTrigger>
          <TabsTrigger value="catatan" className="min-h-11 rounded-lg">
            Catatan
          </TabsTrigger>
        </TabsList>

        <TabsContent value="data">
          {rows.length > 0 ? (
            <Card>
              <p className="text-sm font-semibold">Nilai terukur vs alat acuan</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Isi kolom acuan dan waktu baca untuk membandingkan keakuratan.
              </p>

              <div className="scroll-thin mt-3 overflow-x-auto">
                <table className="w-full min-w-[440px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-border">
                      <th scope="col" className="py-2 pr-2 font-medium">Pad</th>
                      <th scope="col" className="py-2 pr-2 font-medium">Terbaca</th>
                      <th scope="col" className="py-2 pr-2 font-medium">RGB</th>
                      <th scope="col" className="py-2 pr-2 font-medium">Lab</th>
                      <th scope="col" className="py-2 pr-2 font-medium">Acuan</th>
                      <th scope="col" className="py-2 font-medium">Waktu (s)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.padId} className="border-b border-border/60 last:border-0">
                        <th scope="row" className="py-2 pr-2 font-mono font-medium">
                          {row.padId}
                        </th>
                        <td className="py-2 pr-2">{row.label}</td>
                        <td className="py-2 pr-2 font-mono text-[11px] text-muted-foreground">
                          {row.rgb.join(',')}
                        </td>
                        <td className="py-2 pr-2 font-mono text-[11px] text-muted-foreground">
                          {row.lab.map((v) => v.toFixed(1)).join(', ')}
                        </td>
                        <td className="py-2 pr-2">
                          <Input
                            type="text"
                            aria-label={`Hasil acuan ${row.padId}`}
                            value={acuan[row.padId] ?? ''}
                            onChange={(e) =>
                              setAcuan((p) => ({ ...p, [row.padId]: e.target.value }))
                            }
                            className="text-xs"
                          />
                        </td>
                        <td className="py-2">
                          <Input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            aria-label={`Waktu baca ${row.padId}`}
                            value={waktuBaca[row.padId] ?? ''}
                            onChange={(e) =>
                              setWaktuBaca((p) => ({ ...p, [row.padId]: e.target.value }))
                            }
                            className="text-xs"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <Card>
              <p className="text-sm font-medium">Belum ada data pad</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Lakukan pemeriksaan lebih dulu untuk mengisi tabel perbandingan.
              </p>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="catatan">
          <Card>
            <Label htmlFor="catatan" className="text-sm font-semibold">
              Catatan penelitian
            </Label>
            <Textarea
              id="catatan"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              rows={5}
              placeholder="Kondisi pencahayaan, merek strip, WIB, dan lain-lain"
              className="mt-2 rounded-xl"
            />
          </Card>
        </TabsContent>
      </Tabs>

      <div className="mt-4 space-y-2">
        <SecondaryButton
          className="gap-2"
          disabled={!scan || menyimpan}
          onClick={() => void simpan()}
        >
          <Save className="size-4" aria-hidden="true" />
          {menyimpan ? 'Menyimpan…' : 'Simpan data penelitian'}
        </SecondaryButton>
        <SecondaryButton className="gap-2" onClick={() => void eksporCsv()}>
          <FileSpreadsheet className="size-4" aria-hidden="true" />
          Ekspor CSV penelitian
        </SecondaryButton>
      </div>

      <p className="mt-3 text-center text-xs text-muted-foreground">
        CSV memuat satu baris per pad: RGB, Lab, hasil terbaca, acuan, waktu baca, dan catatan.
      </p>

      {strip?.dummy && (
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Peta warna dummy, belum divalidasi.
        </p>
      )}
    </div>
  )
}
