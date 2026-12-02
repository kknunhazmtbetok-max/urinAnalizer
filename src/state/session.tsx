import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getStrip } from '../data/strips.ts'
import { DEFAULT_CHECKLIST } from './checklist.ts'
import type { ChecklistItem, PrepChecklistKey } from './checklist.ts'
import { SessionContext } from './sessionContext.ts'
import type { SessionContextValue } from './sessionContext.ts'
import type { ScanResult, StripConfig } from '../types/strip.ts'

/**
 * Provider state alur pemeriksaan.
 *
 * Tahap 1 memakai data dummy; state ini menyimpan hasil "pembacaan" tiruan
 * supaya seluruh layar bisa dinavigasi sebelum pipeline vision selesai.
 */

const STORAGE_KEY = 'stripscan.session.v1'

interface PersistedSession {
  onboarded: boolean
  researchMode: boolean
  nomorSampelBerikutnya: number
  stripKey: string | null
  kedaluwarsa: string | null
}

function loadPersisted(): PersistedSession {
  const fallback: PersistedSession = {
    onboarded: false,
    researchMode: false,
    nomorSampelBerikutnya: 1,
    stripKey: null,
    kedaluwarsa: null,
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<PersistedSession>
    return { ...fallback, ...parsed }
  } catch {
    return fallback
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const persisted = useMemo(loadPersisted, [])

  const [onboarded, setOnboarded] = useState(persisted.onboarded)
  const [researchMode, setResearchMode] = useState(persisted.researchMode)
  const [nomorSampelBerikutnya, setNomorSampelBerikutnya] = useState(persisted.nomorSampelBerikutnya)
  const [stripKey, setStripKey] = useState<string | null>(persisted.stripKey)
  const [kedaluwarsa, setKedaluwarsaState] = useState<string | null>(persisted.kedaluwarsa)
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_CHECKLIST)
  const [result, setResult] = useState<ScanResult | null>(null)

  useEffect(() => {
    try {
      const payload: PersistedSession = {
        onboarded,
        researchMode,
        nomorSampelBerikutnya,
        stripKey,
        kedaluwarsa,
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Penyimpanan penuh atau diblokir (mode privat) — abaikan, alur tetap jalan.
    }
  }, [onboarded, researchMode, nomorSampelBerikutnya, stripKey, kedaluwarsa])

  const strip = useMemo<StripConfig | null>(() => {
    if (!stripKey) return null
    return getStrip(stripKey) ?? null
  }, [stripKey])

  const pilihStrip = useCallback((key: string, exp: string | null) => {
    setStripKey(key)
    setKedaluwarsaState(exp)
    setChecklist(DEFAULT_CHECKLIST)
  }, [])

  const setKedaluwarsa = useCallback((exp: string | null) => {
    setKedaluwarsaState(exp)
  }, [])

  const toggleChecklist = useCallback((key: PrepChecklistKey) => {
    setChecklist((prev) =>
      prev.map((item) => (item.key === key ? { ...item, done: !item.done } : item)),
    )
  }, [])

  const resetChecklist = useCallback(() => setChecklist(DEFAULT_CHECKLIST), [])

  const naikkanNomorSampel = useCallback(() => {
    const current = nomorSampelBerikutnya
    setNomorSampelBerikutnya((n) => n + 1)
    return current
  }, [nomorSampelBerikutnya])

  const reset = useCallback(() => {
    setChecklist(DEFAULT_CHECKLIST)
    setResult(null)
  }, [])

  const value = useMemo<SessionContextValue>(
    () => ({
      onboarded,
      researchMode,
      nomorSampelBerikutnya,
      stripKey,
      strip,
      kedaluwarsa,
      checklist,
      result,
      pilihStrip,
      setKedaluwarsa,
      toggleChecklist,
      resetChecklist,
      setResult,
      setOnboarded,
      setResearchMode,
      naikkanNomorSampel,
      reset,
    }),
    [
      onboarded,
      researchMode,
      nomorSampelBerikutnya,
      stripKey,
      strip,
      kedaluwarsa,
      checklist,
      result,
      pilihStrip,
      setKedaluwarsa,
      toggleChecklist,
      resetChecklist,
      naikkanNomorSampel,
      reset,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
