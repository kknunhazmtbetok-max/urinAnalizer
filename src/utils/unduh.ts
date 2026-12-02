/** Utilitas unduh berkas di browser, tanpa dependensi. */

/** Nama berkas dengan stempel waktu lokal: `stripscan-riwayat-20261202-0746.csv`. */
export function namaBerkas(awalan: string, ekstensi: string, epochMs = Date.now()): string {
  const d = new Date(epochMs)
  const dua = (n: number) => String(n).padStart(2, '0')
  const cap =
    `${d.getFullYear()}${dua(d.getMonth() + 1)}${dua(d.getDate())}` +
    `-${dua(d.getHours())}${dua(d.getMinutes())}`
  return `${awalan}-${cap}.${ekstensi}`
}

/** Picu unduhan Blob lewat anchor sementara. */
export function unduhBlob(blob: Blob, nama: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = nama
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  // Beri waktu browser memulai unduhan sebelum URL dilepas.
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}
