import { createContext } from 'react'
import type { ResolvedTheme, ThemeMode } from './theme.ts'

/** Nilai konteks tema yang dibagikan ke seluruh komponen. */
export interface ThemeContextValue {
  /** Mode pilihan pengguna (termasuk `system`). */
  mode: ThemeMode
  /** Tema yang sedang aktif setelah `system` diselesaikan. */
  resolved: ResolvedTheme
  /** Ganti mode dan simpan ke perangkat. */
  setMode: (mode: ThemeMode) => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)
