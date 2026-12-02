import { describe, expect, it } from 'vitest'
import { formatDurasi, formatTanggal, formatWaktu, hitungStatusKedaluwarsa } from './tanggal.ts'

describe('hitungStatusKedaluwarsa', () => {
  const sekarang = new Date(2026, 11, 2, 7, 46) // 2 Des 2026

  it('mengembalikan null bila tanggal kosong atau tidak valid', () => {
    expect(hitungStatusKedaluwarsa(null, sekarang)).toBeNull()
    expect(hitungStatusKedaluwarsa('bukan tanggal', sekarang)).toBeNull()
  })

  it('menandai strip yang sudah lewat', () => {
    const status = hitungStatusKedaluwarsa('2026-11-30', sekarang)
    expect(status).not.toBeNull()
    expect(status!.lewat).toBe(true)
    expect(status!.hariTersisa).toBeLessThan(0)
    expect(status!.pesan).toContain('Sudah lewat')
  })

  it('memperlakukan tanggal kedaluwarsa hari ini sebagai masih berlaku', () => {
    const status = hitungStatusKedaluwarsa('2026-12-02', sekarang)
    expect(status).not.toBeNull()
    expect(status!.lewat).toBe(false)
    expect(status!.hariTersisa).toBe(0)
    expect(status!.pesan).toContain('hari ini')
  })

  it('memberi peringatan bila kurang dari 30 hari lagi', () => {
    const status = hitungStatusKedaluwarsa('2026-12-20', sekarang)
    expect(status!.lewat).toBe(false)
    expect(status!.hariTersisa).toBe(18)
    expect(status!.pesan).toContain('18 hari')
  })

  it('menghitung hari tersisa untuk kedaluwarsa jangka panjang', () => {
    const status = hitungStatusKedaluwarsa('2027-06-30', sekarang)
    expect(status!.lewat).toBe(false)
    expect(status!.hariTersisa).toBe(210)
  })
})

describe('formatTanggal', () => {
  it('memformat tanggal ISO ke bahasa Indonesia', () => {
    expect(formatTanggal('2027-06-30')).toBe('30 Juni 2027')
  })

  it('mengembalikan tanda hubung untuk nilai kosong', () => {
    expect(formatTanggal(null)).toBe('-')
  })
})

describe('formatWaktu', () => {
  it('memformat epoch ms', () => {
    const d = new Date(2026, 11, 2, 7, 46)
    expect(formatWaktu(d.getTime())).toBe('2 Des 2026, 07.46')
  })
})

describe('formatDurasi', () => {
  it('format detik saja', () => {
    expect(formatDurasi(45000)).toBe('45d')
  })

  it('format menit dan detik', () => {
    expect(formatDurasi(65000)).toBe('1m 05d')
  })
})
