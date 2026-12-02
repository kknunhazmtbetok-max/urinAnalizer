import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Info, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card as ShadcnCard } from '@/components/ui/card'
import { cn } from '@/lib/utils'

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
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="-ml-2 size-12 shrink-0 rounded-full text-muted-foreground"
        >
          <Link to={backTo} aria-label="Kembali">
            <ArrowLeft className="size-6" />
          </Link>
        </Button>
      )}
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
    </header>
  )
}

type ButtonProps = React.ComponentProps<typeof Button>

/** Tombol utama full-width (target sentuh 48px). */
export function PrimaryButton({
  children,
  className,
  type = 'button',
  ...rest
}: Omit<ButtonProps, 'variant' | 'size'>) {
  return (
    <Button
      type={type}
      className={cn(
        'min-h-12 w-full gap-2 rounded-xl px-5 text-base font-semibold shadow-sm',
        className,
      )}
      {...rest}
    >
      {children}
    </Button>
  )
}

/** Tombol sekunder (outline) full-width. */
export function SecondaryButton({
  children,
  className,
  type = 'button',
  ...rest
}: Omit<ButtonProps, 'variant' | 'size'>) {
  return (
    <Button
      type={type}
      variant="outline"
      className={cn('min-h-12 w-full gap-2 rounded-xl px-5 text-base font-medium', className)}
      {...rest}
    >
      {children}
    </Button>
  )
}

/** Kartu container standar (shadcn Card dengan padding aplikasi). */
export function Card({
  children,
  className,
  ...rest
}: React.ComponentProps<typeof ShadcnCard>) {
  return (
    <ShadcnCard className={cn('gap-0 rounded-2xl p-4 ring-border', className)} {...rest}>
      {children}
    </ShadcnCard>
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
  const Icon = warn ? TriangleAlert : Info
  return (
    <div
      role={warn ? 'alert' : 'status'}
      className={cn(
        'flex gap-2.5 rounded-xl border p-3 text-sm',
        warn
          ? 'border-warning-border bg-warning-muted text-warning-muted-foreground'
          : 'border-primary/25 bg-accent text-accent-foreground',
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? 'mt-0.5' : ''}>{children}</div>
      </div>
    </div>
  )
}
