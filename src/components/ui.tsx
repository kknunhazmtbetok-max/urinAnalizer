import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

/** Judul layar dengan tombol kembali opsional. */
export function ScreenHeader({
  title,
  subtitle,
  backTo,
}: {
  title: string
  subtitle?: string
  backTo?: string
}) {
  return (
    <header className="mb-4 flex items-start gap-3">
      {backTo && (
        <Link
          to={backTo}
          aria-label="Kembali"
          className="-ml-2 flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200 active:bg-slate-300 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true">
            <path
              d="M15 5l-7 7 7 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      )}
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
    </header>
  )
}

/** Tombol utama full-width. */
export function PrimaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type' | 'disabled'>) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold',
        'bg-brand-600 text-white shadow-sm transition-colors',
        'hover:bg-brand-700 active:bg-brand-800',
        'disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-700',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Tombol sekunder (outline). */
export function SecondaryButton({
  children,
  onClick,
  type = 'button',
  disabled,
  className = '',
  ...rest
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'type' | 'disabled'>) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={[
        'flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-5 text-base font-medium',
        'border border-slate-300 bg-white text-slate-800',
        'hover:bg-slate-50 active:bg-slate-100',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Kartu container standar. */
export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={[
        'rounded-2xl border border-slate-200 bg-white p-4 shadow-sm',
        'dark:border-slate-800 dark:bg-slate-900',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}

/**
 * Banner peringatan.
 * `variant="warn"` = amber (peringatan), `variant="info"` = teal (informasi).
 */
export function Banner({
  variant = 'warn',
  title,
  children,
}: {
  variant?: 'warn' | 'info'
  title?: string
  children: ReactNode
}) {
  const warn = variant === 'warn'
  return (
    <div
      role={warn ? 'alert' : 'status'}
      className={[
        'rounded-xl border p-3 text-sm',
        warn
          ? 'border-warn-300 bg-warn-50 text-warn-900 dark:border-warn-700/60 dark:bg-warn-950/40 dark:text-warn-100'
          : 'border-brand-300 bg-brand-50 text-brand-900 dark:border-brand-700/60 dark:bg-brand-950/40 dark:text-brand-100',
      ].join(' ')}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? 'mt-0.5' : ''}>{children}</div>
    </div>
  )
}
