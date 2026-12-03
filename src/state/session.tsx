import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { getStrip } from '../data/strips.ts'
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
  }, [])

  const setKedaluwarsa = useCallback((exp: string | null) => {
    setKedaluwarsaState(exp)
  }, [])

  const naikkanNomorSampel = useCallback(() => {
    const current = nomorSampelBerikutnya
    setNomorSampelBerikutnya((n) => n + 1)
    return current
  }, [nomorSampelBerikutnya])

  const reset = useCallback(() => {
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
      result,
      pilihStrip,
      setKedaluwarsa,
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
      result,
      pilihStrip,
      setKedaluwarsa,
      naikkanNomorSampel,
      reset,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
