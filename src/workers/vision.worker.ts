import { prosesBaca } from '../vision/pipeline.ts'
import type { BalasanVision, PermintaanVision } from './protocol.ts'

/**
 * Web Worker pipeline vision.
 *
 * Menerima frame burst RGBA + konfigurasi strip, menjalankan seluruh pipeline
 * di luar thread UI, lalu mengirim hasil (atau pesan galat) kembali.
 */

const ctx = self as unknown as {
  onmessage: ((event: MessageEvent<PermintaanVision>) => void) | null
  postMessage: (pesan: BalasanVision) => void
}

ctx.onmessage = (event) => {
  const permintaan = event.data
  if (!permintaan || permintaan.tipe !== 'baca') return

  try {
    const hasil = prosesBaca({
      frames: permintaan.frames,
      strip: permintaan.strip,
      nomorSampel: permintaan.nomorSampel,
      opsi: permintaan.opsi,
    })
    const balasan: BalasanVision = { tipe: 'hasil', id: permintaan.id, hasil }
    ctx.postMessage(balasan)
  } catch (err) {
    const balasan: BalasanVision = {
      tipe: 'galat',
      id: permintaan.id,
      pesan: err instanceof Error ? err.message : 'Gagal memproses gambar.',
    }
    ctx.postMessage(balasan)
  }
}

export {}
