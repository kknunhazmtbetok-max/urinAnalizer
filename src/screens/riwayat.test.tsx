import { beforeEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App.tsx'
import { buatHasilDummy } from '../data/dummyResult.ts'
import { getStrip } from '../data/strips.ts'
import { db, hapusSemuaData, simpanScan } from '../data/db.ts'

function masukSebagaiPengguna() {
  localStorage.setItem(
    'stripscan.session.v1',
    JSON.stringify({
      onboarded: true,
      researchMode: false,
      nomorSampelBerikutnya: 1,
      stripKey: 'merek-a',
      kedaluwarsa: null,
    }),
  )
}

async function simpanContoh() {
  const cfg = getStrip('merek-a')!
  await simpanScan({
    ...buatHasilDummy(cfg, 4),
    id: 'scan-riwayat',
    nomorSampel: '000042',
    dibuatPada: new Date(2026, 11, 2, 7, 46).getTime(),
  })
}

beforeEach(async () => {
  cleanup()
  localStorage.clear()
  await db.open()
  await hapusSemuaData()
})

describe('riwayat dari IndexedDB', () => {
  it('menampilkan hasil tersimpan pada daftar riwayat', async () => {
    masukSebagaiPengguna()
    await simpanContoh()

    render(
      <MemoryRouter initialEntries={['/riwayat']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText('000042')).toBeInTheDocument()
    expect(screen.getByText(/1 pemeriksaan/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Ekspor CSV/i })).toBeEnabled()
  })

  it('memuat detail berdasarkan id dari IndexedDB', async () => {
    masukSebagaiPengguna()
    await simpanContoh()

    render(
      <MemoryRouter initialEntries={['/riwayat/scan-riwayat']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Sampel 000042')).toBeInTheDocument()
    const tabel = screen.getAllByRole('list')[0]
    expect(within(tabel).getByText('COLOUR')).toBeInTheDocument()
  })

  it('menampilkan pesan bila id tidak ditemukan', async () => {
    masukSebagaiPengguna()

    render(
      <MemoryRouter initialEntries={['/riwayat/tidak-ada']}>
        <App />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Hasil tidak ditemukan')).toBeInTheDocument()
  })
})
