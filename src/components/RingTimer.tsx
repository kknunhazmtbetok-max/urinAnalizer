import type { ReactNode } from 'react'

/**
 * Lingkaran progres (SVG) untuk timer per pad.
 * `value` 0..1 = proporsi waktu yang sudah berjalan.
 */
export default function RingTimer({
  value,
  size = 240,
  strokeWidth = 14,
  children,
}: {
  value: number
  size?: number
  strokeWidth?: number
  children?: ReactNode
}) {
  const clamped = Math.min(1, Math.max(0, value))
  const radius = (size - strokeWidth) / 2
  const keliling = 2 * Math.PI * radius
  const offset = keliling * (1 - clamped)

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={keliling}
          strokeDashoffset={offset}
          className="stroke-brand-600 transition-[stroke-dashoffset] duration-300 ease-linear dark:stroke-brand-400"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}
