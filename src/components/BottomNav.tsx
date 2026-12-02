import { NavLink } from 'react-router-dom'
import { History, ScanLine, Settings } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const ITEMS: NavItem[] = [
  { to: '/periksa', label: 'Periksa', icon: ScanLine },
  { to: '/riwayat', label: 'Riwayat', icon: History },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]

export default function BottomNav() {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="mx-auto flex w-full max-w-[420px] items-stretch">
        {ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [
                'flex min-h-[64px] flex-1 flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-medium transition-colors',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="size-6" aria-hidden="true" />
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={[
                    'h-0.5 w-8 rounded-full transition-colors',
                    isActive ? 'bg-primary' : 'bg-transparent',
                  ].join(' ')}
                />
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
