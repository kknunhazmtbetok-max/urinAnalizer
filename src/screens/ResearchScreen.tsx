import { useState } from 'react'
import { useSession } from 'state/useSession.ts'
import { Card, ScreenHeader, SecondaryButton } from '../components/ui.tsx'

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
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {result
            ? `Sampel ${result.nomorSampel} · ${result.merek}`
            : 'Belum ada hasil pada sesi ini. Lakukan pemeriksaan lebih dulu.'}
        </p>
      </Card>

      {rows.length > 0 && (
        <Card className="mt-3">
          <p className="text-sm font-semibold">Nilai terukur vs alat acuan</p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Isi kolom acuan dan waktu baca untuk membandingkan keakuratan.
          </p>

          <div className="scroll-thin mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700">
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
                  <tr key={row.padId} className="border-b border-slate-100 dark:border-slate-800">
                    <th scope="row" className="py-2 pr-2 font-mono font-medium">{row.padId}</th>
                    <td className="py-2 pr-2">{row.label}</td>
                    <td className="py-2 pr-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {row.rgb.join(',')}
                    </td>
                    <td className="py-2 pr-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {row.lab.map((v) => v.toFixed(1)).join(', ')}
                    </td>
                    <td className="py-2 pr-2">
                      <input
                        type="text"
                        aria-label={`Hasil acuan ${row.padId}`}
                        value={acuan[row.padId] ?? ''}
                        onChange={(e) =>
                          setAcuan((p) => ({ ...p, [row.padId]: e.target.value }))
                        }
                        className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </td>
                    <td className="py-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`Waktu baca ${row.padId}`}
                        value={waktuBaca[row.padId] ?? ''}
                        onChange={(e) =>
                          setWaktuBaca((p) => ({ ...p, [row.padId]: e.target.value }))
                        }
                        className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="mt-3">
        <label htmlFor="catatan" className="block text-sm font-semibold">
          Catatan penelitian
        </label>
        <textarea
          id="catatan"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
          rows={3}
          placeholder="Kondisi pencahayaan, merek strip, WIB, dan lain-lain"
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-950"
        />
      </Card>

      <div className="mt-4 space-y-2">
        <SecondaryButton
          onClick={() => {
            alert('Simpan foto mentah + RGB/Lab ke IndexedDB aktif pada Tahap 4.')
          }}
        >
          Simpan data penelitian
        </SecondaryButton>
        <SecondaryButton
          onClick={() => {
            alert('Ekspor CSV aktif pada Tahap 4.')
          }}
        >
          Ekspor CSV
        </SecondaryButton>
      </div>

      {strip?.dummy && (
        <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">
          Peta warna dummy, belum divalidasi.
        </p>
      )}
    </div>
  )
}
