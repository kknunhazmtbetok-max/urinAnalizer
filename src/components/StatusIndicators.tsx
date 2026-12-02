import type { NamaIndikator, StatusIndikatorKamera } from '../camera/qualityIndicators.ts'

/**
 * Indikator status live di layar kamera.
 * Titik hijau = siap, amber = perlu perhatian, merah = belum bisa.
 */
export default function StatusIndicators({
  indikator,
  className = '',
}: {
  indikator: StatusIndikatorKamera
  className?: string
}) {
  const labels: Record<NamaIndikator, string> = {
    posisi: 'Posisi',
    cahaya: 'Cahaya',
    fokus: 'Fokus',
    kartu: 'Kartu terdeteksi',
  }

  return (
    <ul className={['grid grid-cols-2 gap-2', className].join(' ')}>
      {(Object.keys(indikator) as NamaIndikator[]).map((kunci) => {
        const item = indikator[kunci]
        const warnaDot =
          item.status === 'ok'
            ? 'bg-emerald-400'
            : item.status === 'warn'
              ? 'bg-amber-400'
              : item.status === 'bad'
                ? 'bg-red-400'
                : 'bg-slate-500'

        const warnaTeks =
          item.status === 'ok'
            ? 'text-emerald-300'
            : item.status === 'warn'
              ? 'text-amber-300'
              : item.status === 'bad'
                ? 'text-red-300'
                : 'text-slate-400'

        return (
          <li
            key={kunci}
            className="flex items-center gap-2 rounded-lg bg-black/45 px-2.5 py-2 backdrop-blur-sm"
            title={item.pesan ?? undefined}
          >
            <span className={['h-2.5 w-2.5 shrink-0 rounded-full', warnaDot].join(' ')} />
            <span className={['text-xs font-medium', warnaTeks].join(' ')}>{labels[kunci]}</span>
          </li>
        )
      })}
    </ul>
  )
}
