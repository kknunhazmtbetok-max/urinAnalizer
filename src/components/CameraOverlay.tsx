import { useMemo } from 'react'
import {
  hitungPanduan,
  hitungViewport,
  posisiTandaPad,
} from '../camera/overlayGeometry.ts'

/**
 * Overlay garis panduan di atas pratinjau kamera.
 *
 * Isi:
 *  - SATU garis vertikal di tengah (tempat strip diluruskan)
 *  - N tanda horizontal untuk posisi pad (N dari konfigurasi merek)
 *  - bingkai kartu referensi di sisi strip
 *
 * Semua posisi dihitung dari geometri yang sama dengan dipakai pipeline
 * pembacaan (Tahap 3), supaya yang tampil di layar = yang dianalisis.
 */
export default function CameraOverlay({
  lebarContainer,
  tinggiContainer,
  lebarVideo,
  tinggiVideo,
  jumlahPad,
  panjangStripFraksi,
  lebarStripFraksi,
}: {
  lebarContainer: number
  tinggiContainer: number
  lebarVideo: number
  tinggiVideo: number
  jumlahPad: number
  panjangStripFraksi?: number
  lebarStripFraksi?: number
}) {
  const geometri = useMemo(() => {
    const panduan = hitungPanduan(lebarVideo, tinggiVideo, {
      jumlahPad,
      panjangStripFraksi,
      lebarStripFraksi,
    })
    const viewport = hitungViewport(lebarContainer, tinggiContainer, lebarVideo, tinggiVideo)
    const tanda = posisiTandaPad(panduan, viewport, lebarVideo, tinggiVideo)

    // Garis vertikal: dari atas ke bawah frame, setebal 2px.
    const garisX = panduan.x * (viewport.lebarVideo / lebarVideo) + viewport.offsetX

    // Bingkai kartu referensi.
    const skala = viewport.lebarVideo / lebarVideo
    const bingkai = {
      x: panduan.bingkaiKartu.x * skala + viewport.offsetX,
      y: panduan.bingkaiKartu.y * skala + viewport.offsetY,
      lebar: panduan.bingkaiKartu.lebar * skala,
      tinggi: panduan.bingkaiKartu.tinggi * skala,
    }

    return { tanda, garisX, bingkai }
  }, [
    lebarContainer,
    tinggiContainer,
    lebarVideo,
    tinggiVideo,
    jumlahPad,
    panjangStripFraksi,
    lebarStripFraksi,
  ])

  if (lebarVideo <= 0 || tinggiVideo <= 0 || lebarContainer <= 0) return null

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {/* Bingkai kartu referensi */}
      <div
        className="absolute rounded-lg border-2 border-dashed border-amber-400/80"
        style={{
          left: geometri.bingkai.x,
          top: geometri.bingkai.y,
          width: geometri.bingkai.lebar,
          height: geometri.bingkai.tinggi,
        }}
      >
        <span className="absolute -top-5 left-0 whitespace-nowrap text-[10px] font-semibold text-amber-300">
          kartu
        </span>
      </div>

      {/* SATU garis vertikal di tengah */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-emerald-400/90 shadow-[0_0_8px_rgba(52,211,153,0.7)]"
        style={{ left: geometri.garisX }}
      />

      {/* N tanda horizontal untuk posisi pad */}
      {geometri.tanda.map((t, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-emerald-300/85"
          style={{
            left: t.x - t.lebar / 2,
            top: t.y - t.tinggi / 2,
            width: t.lebar,
            height: t.tinggi,
          }}
        />
      ))}
    </div>
  )
}
