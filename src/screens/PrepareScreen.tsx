import { useNavigate } from 'react-router-dom'
import { Camera, ClipboardList } from 'lucide-react'
import { useSession } from 'state/useSession.ts'
import { Banner, Card, PrimaryButton, ScreenHeader } from '../components/ui.tsx'
import { formatTanggal, hitungStatusKedaluwarsa } from '../utils/tanggal.ts'

export default function PrepareScreen() {
  const navigate = useNavigate()
  const { strip, kedaluwarsa } = useSession()
  const status = hitungStatusKedaluwarsa(kedaluwarsa)

  if (!strip) {
    return (
      <div>
        <ScreenHeader title="Siapkan foto" backTo="/pilih-strip" />
        <Banner variant="warn" title="Strip belum dipilih">
          Pilih merek strip terlebih dahulu.{' '}
          <button
            type="button"
            onClick={() => navigate('/pilih-strip')}
            className="font-medium underline underline-offset-2"
          >
            Pilih sekarang
          </button>
        </Banner>
      </div>
    )
  }

  return (
    <div>
      <ScreenHeader
        title="Siapkan foto"
        subtitle={`${strip.merek} · ${strip.jumlahPad} pad`}
        backTo="/pilih-strip"
      />

      {status?.lewat && (
        <div className="mb-3">
          <Banner variant="warn" title="Strip kedaluwarsa">
            {status.pesan} Tetap boleh melanjutkan, tetapi hasilnya tidak valid.{' '}
            {formatTanggal(kedaluwarsa)}
          </Banner>
        </div>
      )}

      <Card>
        <div className="flex items-center gap-2">
          <ClipboardList className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Panduan pengambilan gambar</h2>
        </div>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-muted-foreground">
          <li>
            Letakkan strip mendatar di permukaan putih matte (bukan dipegang), dengan kartu
            referensi di sampingnya.
          </li>
          <li>
            Foto dari atas dengan jarak dan sudut yang sama, tanpa flash langsung dan tanpa
            pantulan.
          </li>
          <li>Catat waktu pembacaan dan hasil dari alat acuan untuk strip yang sama.</li>
          <li>
            Ulangi pada beberapa sampel dengan hasil berbeda (negatif sampai positif) agar peta
            warna mencakup semua tingkat.
          </li>
        </ul>
      </Card>

      <div className="mt-4">
        <PrimaryButton onClick={() => navigate('/kamera')}>
          <Camera className="size-5" aria-hidden="true" />
          Lanjut ambil gambar
        </PrimaryButton>
      </div>
    </div>
  )
}
