import { useState } from 'react'
import { toast } from 'sonner'
import { FileDown, Save } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

/**
 * Mode Penelitian.
 *
 * Tahap 1: kerangka UI — tabel input manual untuk hasil alat acuan dan waktu baca.
 * Tahap 4: simpan foto mentah + RGB/Lab per pad ke IndexedDB, ekspor CSV.
 */
export default function ResearchScreen() {
  const { strip, result } = useSession()
  const [catatan, setCatatan] = useState('')
  const [acuan, setAcuan] = useState<Record<string, string>>({})
  const [waktuBaca, setWaktuBaca] = useState<Record<string, string>>({})

  const rows = result?.rows ?? []

  return (
    <div>
      <ScreenHeader
        title="Mode Penelitian"
        subtitle="Bandingkan pembacaan dengan alat acuan"
        backTo="/pengaturan"
      />

      <Card>
        <p className="text-sm font-semibold">Sampel berjalan</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {result
            ? `Sampel ${result.nomorSampel} · ${result.merek}`
            : 'Belum ada hasil pada sesi ini. Lakukan pemeriksaan lebih dulu.'}
        </p>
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
                <table className="w-full min-w-[420px] text-left text-xs">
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
          onClick={() => {
            toast.info('Simpan foto mentah + RGB/Lab ke IndexedDB aktif pada Tahap 4.')
          }}
        >
          <Save className="size-4" aria-hidden="true" />
          Simpan data penelitian
        </SecondaryButton>
        <SecondaryButton
          className="gap-2"
          onClick={() => {
            toast.info('Ekspor CSV aktif pada Tahap 4.')
          }}
        >
          <FileDown className="size-4" aria-hidden="true" />
          Ekspor CSV
        </SecondaryButton>
      </div>

      {strip?.dummy && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Peta warna dummy, belum divalidasi.
        </p>
      )}
    </div>
  )
}
