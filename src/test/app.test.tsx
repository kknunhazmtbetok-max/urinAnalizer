import { beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { useEffect } from 'react'
import App from '../App.tsx'
import { SessionProvider } from '../state/session.tsx'
import { useSession } from '../state/useSession.ts'
import { getStrip, listStrips } from '../data/strips.ts'
import { buatHasilDummy, formatNomorSampel } from '../data/dummyResult.ts'
import { ThemeProvider } from '../theme/ThemeProvider.tsx'
import type { ScanResult } from '../types/strip.ts'

/** Uji alur navigasi Tahap 1: setiap layar harus dapat dirender. */
function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

/** Suntikkan hasil ke session lalu render layar Hasil. */
function WithResult({ hasil }: { hasil: ScanResult }) {
  const { setResult } = useSession()
  useEffect(() => {
    setResult(hasil)
  }, [setResult, hasil])
  return null
}

beforeEach(() => {
  localStorage.clear()
  cleanup()
  document.documentElement.classList.remove('dark')
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.style.colorScheme = ''
})

/** Render aplikasi lengkap dengan penyedia tema. */
function renderDenganTema(path: string) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>,
  )
}

describe('alur aplikasi', () => {
  it('menampilkan onboarding saat belum selesai', () => {
    renderApp('/')
    expect(screen.getByText(/Baca strip urin dari kamera HP/i)).toBeInTheDocument()
    expect(screen.getByText(/bukan diagnosis/i)).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Navigasi utama' })).not.toBeInTheDocument()
  })

  it('onboarding menjelaskan jig, kartu referensi, dan izin kamera', () => {
    renderApp('/')
    expect(screen.getAllByText(/Jig \(pelindung\) strip/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Kartu referensi warna/i).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Izinkan akses kamera/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Mulai memeriksa/i })).toBeInTheDocument()
  })

  it('navigasi utama membuka Riwayat dan Pengaturan setelah onboarding', async () => {
    localStorage.setItem(
      'stripscan.session.v1',
      JSON.stringify({
        onboarded: true,
        researchMode: false,
        nomorSampelBerikutnya: 1,
        stripKey: null,
        kedaluwarsa: null,
      }),
    )

    renderDenganTema('/')

    fireEvent.click(screen.getByRole('link', { name: 'Riwayat' }))
    expect(await screen.findByRole('heading', { name: 'Riwayat' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Pengaturan' }))
    expect(await screen.findByRole('heading', { name: 'Pengaturan' })).toBeInTheDocument()
  })
})

describe('konfigurasi strip', () => {
  it('memuat dua merek dengan jumlah pad berbeda', () => {
    const strips = listStrips()
    expect(strips.length).toBe(2)
    expect(strips[0].jumlahPad).toBe(11)
    expect(strips[1].jumlahPad).toBe(8)
  })

  it('urutan pad Merek A dimulai dari COLOUR lalu BLD', () => {
    const a = getStrip('merek-a')!
    expect(a.pad[0].id).toBe('COLOUR')
    expect(a.pad[1].id).toBe('BLD')
  })

  it('menyertakan satuan yang diminta pada layar Hasil', () => {
    const a = getStrip('merek-a')!
    const satuan = a.pad.map((p) => p.satuan)
    expect(satuan).toContain('ERY/µL')
    expect(satuan).toContain('mg/dL')
    expect(satuan).toContain('LEU/µL')
  })
})

describe('tema', () => {
  it('menampilkan pilihan tema di Pengaturan dan menerapkan glass', async () => {
    localStorage.setItem(
      'stripscan.session.v1',
      JSON.stringify({
        onboarded: true,
        researchMode: false,
        nomorSampelBerikutnya: 1,
        stripKey: null,
        kedaluwarsa: null,
      }),
    )

    renderDenganTema('/pengaturan')

    expect(await screen.findByText('Tema tampilan')).toBeInTheDocument()
    const tabGlass = screen.getByRole('tab', { name: /Glass/i })
    fireEvent.mouseDown(tabGlass)

    await waitFor(() => {
      expect(document.documentElement.getAttribute('data-theme')).toBe('glass')
    })
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(localStorage.getItem('stripscan.theme.v1')).toBe('glass')
  })

  it('mode gelap memasang class .dark', async () => {
    localStorage.setItem(
      'stripscan.session.v1',
      JSON.stringify({
        onboarded: true,
        researchMode: false,
        nomorSampelBerikutnya: 1,
        stripKey: null,
        kedaluwarsa: null,
      }),
    )

    renderDenganTema('/pengaturan')
    fireEvent.mouseDown(await screen.findByRole('tab', { name: /Gelap/i }))

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true)
    })
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })
})

describe('tampilan analyzer', () => {
  it('menampilkan nomor sampel 6 digit dan baris per pad', async () => {
    const { default: ResultScreen } = await import('../screens/ResultScreen.tsx')
    const cfg = getStrip('merek-a')!
    const hasil: ScanResult = {
      ...buatHasilDummy(cfg, 5),
      id: 'scan-test',
      nomorSampel: formatNomorSampel(2),
      dibuatPada: new Date(2026, 11, 2, 7, 46).getTime(),
    }

    render(
      <MemoryRouter>
        <SessionProvider>
          <WithResult hasil={hasil} />
          <ResultScreen />
        </SessionProvider>
      </MemoryRouter>,
    )

    expect(screen.getByText('000002')).toBeInTheDocument()
    expect(screen.getByText('* Hasil skrining, bukan diagnosis')).toBeInTheDocument()

    const tabel = screen.getByRole('table')
    for (const pad of cfg.pad) {
      expect(within(tabel).getByRole('row', { name: new RegExp(`^${pad.id}`, 'i') })).toBeInTheDocument()
    }
  })
})
