import { createContext } from 'react'
import type { ChecklistItem, PrepChecklistKey } from './checklist.ts'
import type { ScanResult, StripConfig } from '../types/strip.ts'

/** Tipe state alur pemeriksaan. */

export interface SessionState {
  /** Key merek strip yang dipilih (lihat src/data/strips.ts) */
  stripKey: string | null
  strip: StripConfig | null
  /** Tanggal kedaluwarsa strip (ISO yyyy-mm-dd) */
  kedaluwarsa: string | null
  checklist: ChecklistItem[]
  /** Hasil pembacaan terakhir (dummy pada tahap 1) */
  result: ScanResult | null
  /** Selesai onboarding? */
  onboarded: boolean
  /** Mode penelitian aktif? */
  researchMode: boolean
  /** Nomor sampel berikutnya (6 digit) */
  nomorSampelBerikutnya: number
}

export interface SessionActions {
  pilihStrip: (key: string, kedaluwarsa: string | null) => void
  setKedaluwarsa: (kedaluwarsa: string | null) => void
  toggleChecklist: (key: PrepChecklistKey) => void
  resetChecklist: () => void
  setResult: (result: ScanResult | null) => void
  setOnboarded: (v: boolean) => void
  setResearchMode: (v: boolean) => void
  /** Naikkan nomor sampel, dipakai setelah hasil disimpan. */
  naikkanNomorSampel: () => number
  reset: () => void
}

export type SessionContextValue = SessionState & SessionActions

export const SessionContext = createContext<SessionContextValue | null>(null)
