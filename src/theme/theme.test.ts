import { describe, expect, it } from 'vitest'
import {
  THEME_STORAGE_KEY,
  bacaModeTersimpan,
  harusGelap,
  isThemeMode,
  resolveTheme,
  terapkanTema,
} from './theme.ts'
import type { ThemeMode } from './theme.ts'

function simpanan(nilai: string | null) {
  return { getItem: (kunci: string) => (kunci === THEME_STORAGE_KEY ? nilai : null) }
}

function targetPalsu() {
  const kelas = new Set<string>()
  return {
    kelas,
    classList: {
      toggle: (nama: string, paksa?: boolean) => {
        const aktif = paksa ?? !kelas.has(nama)
        if (aktif) kelas.add(nama)
        else kelas.delete(nama)
        return aktif
      },
    },
    dataset: {} as Record<string, string | undefined>,
    style: { colorScheme: '' },
  }
}

describe('isThemeMode', () => {
  it('menerima keempat mode yang didukung', () => {
    for (const mode of ['light', 'dark', 'system', 'glass'] as const) {
      expect(isThemeMode(mode)).toBe(true)
    }
  })

  it('menolak nilai lain', () => {
    expect(isThemeMode('sepia')).toBe(false)
    expect(isThemeMode(null)).toBe(false)
    expect(isThemeMode(1)).toBe(false)
  })
})

describe('bacaModeTersimpan', () => {
  it('mengembalikan mode tersimpan yang valid', () => {
    expect(bacaModeTersimpan(simpanan('glass'))).toBe('glass')
    expect(bacaModeTersimpan(simpanan('dark'))).toBe('dark')
  })

  it('jatuh ke system bila kosong/tidak valid', () => {
    expect(bacaModeTersimpan(simpanan(null))).toBe('system')
    expect(bacaModeTersimpan(simpanan('sepia'))).toBe('system')
    expect(bacaModeTersimpan(null)).toBe('system')
  })

  it('jatuh ke system bila penyimpanan melempar galat', () => {
    const rusak = {
      getItem: () => {
        throw new Error('diblokir')
      },
    }
    expect(bacaModeTersimpan(rusak)).toBe('system')
  })
})

describe('resolveTheme', () => {
  it('menyelesaikan system sesuai preferensi perangkat', () => {
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('mode eksplisit tidak terpengaruh preferensi sistem', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('glass', true)).toBe('glass')
  })

  it('hanya dark yang memasang class .dark', () => {
    expect(harusGelap('dark', false)).toBe(true)
    expect(harusGelap('system', true)).toBe(true)
    expect(harusGelap('light', true)).toBe(false)
    expect(harusGelap('glass', true)).toBe(false)
  })
})

describe('terapkanTema', () => {
  it('memasang class .dark dan data-theme untuk mode gelap', () => {
    const target = targetPalsu()
    const hasil = terapkanTema(target, 'dark', false)
    expect(hasil).toBe('dark')
    expect(target.kelas.has('dark')).toBe(true)
    expect(target.dataset.theme).toBe('dark')
    expect(target.style.colorScheme).toBe('dark')
  })

  it('melepas class .dark untuk mode terang', () => {
    const target = targetPalsu()
    target.kelas.add('dark')
    terapkanTema(target, 'light', true)
    expect(target.kelas.has('dark')).toBe(false)
    expect(target.dataset.theme).toBe('light')
    expect(target.style.colorScheme).toBe('light')
  })

  it('glass selalu terang agar panel analyzer tetap kontras', () => {
    const target = targetPalsu()
    const hasil = terapkanTema(target, 'glass', true)
    expect(hasil).toBe('glass')
    expect(target.kelas.has('dark')).toBe(false)
    expect(target.dataset.theme).toBe('glass')
    expect(target.style.colorScheme).toBe('light')
  })

  it('system mengikuti preferensi gelap perangkat', () => {
    const target = targetPalsu()
    terapkanTema(target, 'system', true)
    expect(target.kelas.has('dark')).toBe(true)
    expect(target.dataset.theme).toBe('system')
    expect(target.style.colorScheme).toBe('dark')
  })
})

describe('daftar mode', () => {
  it('label mode tercakup oleh tipe ThemeMode', () => {
    const mode: ThemeMode[] = ['light', 'dark', 'system', 'glass']
    expect(mode).toHaveLength(4)
  })
})
