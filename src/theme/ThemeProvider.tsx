import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  THEME_STORAGE_KEY,
  bacaModeTersimpan,
  resolveTheme,
  terapkanTema,
} from './theme.ts'
import type { ThemeMode } from './theme.ts'
import { ThemeContext } from './themeContext.ts'

/**
 * Penyedia tema: menyimpan pilihan di localStorage, memasang class `.dark`
 * dan `data-theme` pada <html>, serta mengikuti perubahan preferensi sistem.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() =>
    bacaModeTersimpan(typeof window === 'undefined' ? null : window.localStorage),
  )
  const [prefersDark, setPrefersDark] = useState<boolean>(() => bacaPreferensiGelap())

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (event: MediaQueryListEvent) => setPrefersDark(event.matches)
    setPrefersDark(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return
    terapkanTema(document.documentElement, mode, prefersDark)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode)
    } catch {
      // Mode privat/penyimpanan penuh: tema tetap berlaku untuk sesi ini.
    }
  }, [mode, prefersDark])

  const setMode = useCallback((next: ThemeMode) => setModeState(next), [])
  const resolved = resolveTheme(mode, prefersDark)

  const value = useMemo(() => ({ mode, resolved, setMode }), [mode, resolved, setMode])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

function bacaPreferensiGelap(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}
