/**
 * Tipe inti untuk konfigurasi strip dan hasil pembacaan.
 *
 * Konfigurasi strip (src/data/strips/*.json) TIDAK boleh mengarang nilai acuan
 * klinis. Data yang dipakai pipeline adalah nilai Lab per tingkat pada tiap pad.
 * Sel Brandt: `dummy: true` menandakan peta warna belum divalidasi dan wajib
 * menampilkan peringatan di UI.
 */

/** CIE Lab D65: [L*, a*, b*] */
export type Lab = readonly [number, number, number]

/** RGB 8-bit: [r, g, b] */
export type Rgb = readonly [number, number, number]

export interface StripLevel {
  /** Teks yang ditampilkan di layar Hasil, mis. "Negatif", "++", "1.010" */
  label: string
  /** Nilai acuan warna pad pada tingkat ini (Lab D65) */
  lab: Lab
  /** Nilai angka pad pada tingkat ini (opsional; dipakai ekspor CSV mode penelitian) */
  nilai?: number
  /**
   * Warna sRGB placeholder. HANYA dipakai konfigurasi dummy (dummy:true)
   * sebagai sumber nilai `lab`. Data acuan asli diisi manual pada `lab`.
   */
  rgb?: Rgb
}

export interface StripPad {
  /** Id unik pad dalam strip ini, mis. "BLD" */
  id: string
  /** Nama parameter klinis, mis. "Blood" / "GLU" */
  parameter: string
  /** Satuan tampilan, mis. "mg/dL", "ERY/µL", "LEU/µL" */
  satuan: string
  /** Waktu baca pad dalam detik (opsional; default global dipakai bila absen) */
  waktuBacaDetik?: number
  /** Daftar tingkat warna pad, urut dari negatif/normal ke positif */
  tingkat: StripLevel[]
}

export interface StripConfig {
  /** Nama merek strip */
  merek: string
  /** Versi konfigurasi / datasheet */
  versi: string
  /** Jumlah pad pada strip; HARUS sama dengan panjang `pad` */
  jumlahPad: number
  /** Urutan pad pada strip — mengikuti urutan fisik strip, bukan urutan asumsi */
  pad: StripPad[]
  /** true = peta warna placeholder, belum divalidasi terhadap alat acuan */
  dummy: boolean
}

/** Hasil pembacaan satu pad */
export interface PadReading {
  padId: string
  parameter: string
  satuan: string
  /** Teks tingkat terpilih, mis. "Negatif" */
  label: string
  /** Nilai numerik bila konfigurasi menyediakannya */
  nilai?: number
  /** Keyakinan 0..1 = 1 - d1/d2 */
  keyakinan: number
  /** Lab warna terukur (dummy pada tahap 1) */
  lab: Lab
  /** RGB warna terukur (dummy pada tahap 1) */
  rgb: Rgb
}

export interface ScanResult {
  id: string
  /** Nomor sampel 6 digit, mis. "000002" */
  nomorSampel: string
  merek: string
  versi: string
  /** Epoch ms */
  dibuatPada: number
  /** true bila peta warna yang dipakai masih dummy */
  dummy: boolean
  rows: PadReading[]
  /**
   * Foto mentah (JPEG) bila mode penelitian aktif saat pemindaian.
   * Disimpan bersama hasil di IndexedDB.
   */
  fotoMentah?: Blob | null
}
