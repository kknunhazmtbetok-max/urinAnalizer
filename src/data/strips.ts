import type { StripConfig } from '../types/strip.ts'
import merekA from './strips/merek-a.json'
import merekB from './strips/merek-b.json'

/**
 * Registri konfigurasi strip.
 *
 * Jumlah pad dan urutan parameter SELALU diambil dari berkas konfigurasi,
 * tidak pernah di-hardcode di komponen. Menambah merek = menambah berkas JSON
 * lalu mendaftarkannya di sini.
 */
const REGISTRY: Record<string, StripConfig> = {
  'merek-a': merekA as unknown as StripConfig,
  'merek-b': merekB as unknown as StripConfig,
}

/** Metadata ringan untuk daftar pemilihan strip. */
export interface StripSummary {
  key: string
  merek: string
  versi: string
  jumlahPad: number
  dummy: boolean
  kedaluwarsaDefault: string | null
  parameterIds: string[]
}

export function listStrips(): StripSummary[] {
  return Object.entries(REGISTRY).map(([key, cfg]) => ({
    key,
    merek: cfg.merek,
    versi: cfg.versi,
    jumlahPad: cfg.jumlahPad,
    dummy: cfg.dummy,
    kedaluwarsaDefault: (cfg as unknown as { kedaluwarsaDefault?: string }).kedaluwarsaDefault ?? null,
    parameterIds: cfg.pad.map((p) => p.id),
  }))
}

export function getStrip(key: string): StripConfig | undefined {
  return REGISTRY[key]
}

/**
 * Validasi konsistensi konfigurasi. Nilai Lab acuan yang belum diisi (0,0,0)
 * menandakan peta warna belum dikalibrasi.
 */
export function validateStrip(cfg: StripConfig): string[] {
  const errors: string[] = []
  if (cfg.pad.length !== cfg.jumlahPad) {
    errors.push(`jumlahPad (${cfg.jumlahPad}) tidak sama dengan jumlah pad (${cfg.pad.length})`)
  }
  for (const pad of cfg.pad) {
    if (pad.tingkat.length === 0) {
      errors.push(`pad ${pad.id} tidak memiliki tingkat warna`)
    }
    for (const t of pad.tingkat) {
      if (t.lab.every((v) => v === 0)) {
        errors.push(`pad ${pad.id} tingkat "${t.label}" belum punya nilai Lab acuan`)
      }
    }
  }
  return errors
}
