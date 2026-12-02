import { useContext } from 'react'
import { ThemeContext } from './themeContext.ts'
import type { ThemeContextValue } from './themeContext.ts'

/** Akses tema. Harus dipakai di dalam <ThemeProvider>. */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme harus dipakai di dalam <ThemeProvider>')
  return ctx
}
