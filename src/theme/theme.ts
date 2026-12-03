/**
 * Utilitas tema murni (tanpa React/DOM global).
 *
 * Mode tema:
 * - `light`  : terang
 * - `dark`   : gelap (class `.dark` pada <html>)
 * - `system` : mengikuti preferensi sistem
 * - `glass`  : permukaan kaca buram gelap dengan gradasi plum-violet
 *
 * Semua fungsi di sini bisa diuji tanpa merender komponen.
 */

export type ThemeMode = 'light' | 'dark' | 'system' | 'glass'

export type ResolvedTheme = 'light' | 'dark' | 'glass'

export const THEME_STORAGE_KEY = 'stripscan.theme.v1'

export const THEME_MODES: readonly ThemeMode[] = ['light', 'dark', 'system', 'glass']

export const THEME_LABEL: Record<ThemeMode, string> = {
  light: 'Terang',
  dark: 'Gelap',
  system: 'Sistem',
  glass: 'Glass',
}

/** Validasi nilai dari localStorage/atribut menjadi ThemeMode. */
export function isThemeMode(nilai: unknown): nilai is ThemeMode {
  return typeof nilai === 'string' && (THEME_MODES as readonly string[]).includes(nilai)
}

/** Baca mode tersimpan; jatuh ke `system` bila tidak valid. */
export function bacaModeTersimpan(simpanan: Pick<Storage, 'getItem'> | null): ThemeMode {
  if (!simpanan) return 'system'
  try {
    const nilai = simpanan.getItem(THEME_STORAGE_KEY)
    return isThemeMode(nilai) ? nilai : 'system'
  } catch {
    return 'system'
  }
}

/** Tema yang benar-benar dipakai (system sudah diselesaikan). */
export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === 'system') return prefersDark ? 'dark' : 'light'
  return mode
}

/** Apakah class `.dark` harus dipasang? */
export function harusGelap(mode: ThemeMode, prefersDark: boolean): boolean {
  return resolveTheme(mode, prefersDark) !== 'light'
}

export interface ThemeTarget {
  classList: Pick<DOMTokenList, 'toggle'>
  dataset: Record<string, string | undefined>
  style: Pick<CSSStyleDeclaration, 'colorScheme'>
}

/**
 * Terapkan tema ke elemen root (biasanya `document.documentElement`).
 * Dipisah dari React agar bisa dipakai skrip anti-flash di index.html.
 */
export function terapkanTema(
  root: ThemeTarget,
  mode: ThemeMode,
  prefersDark: boolean,
): ResolvedTheme {
  const resolved = resolveTheme(mode, prefersDark)
  root.classList.toggle('dark', resolved !== 'light')
  root.dataset.theme = mode
  root.style.colorScheme = resolved === 'light' ? 'light' : 'dark'
  return resolved
}
