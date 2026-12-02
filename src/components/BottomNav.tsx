import { NavLink } from 'react-router-dom'

interface NavItem {
  to: string
  label: string
  icon: (props: { className?: string }) => React.ReactElement
}

const IconPeriksa = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="2.5" width="10" height="19" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
    <path d="M7 7h10" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="2" fill="currentColor" />
  </svg>
)

const IconRiwayat = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 7v5l3.5 2"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
  </svg>
)

const IconPengaturan = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4L5.3 5.3"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
)

const ITEMS: NavItem[] = [
  { to: '/periksa', label: 'Periksa', icon: IconPeriksa },
  { to: '/riwayat', label: 'Riwayat', icon: IconRiwayat },
  { to: '/pengaturan', label: 'Pengaturan', icon: IconPengaturan },
]

export default function BottomNav() {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95"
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
                  ? 'text-brand-600 dark:text-brand-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
              ].join(' ')
            }
          >
            {({ isActive }) => (
              <>
                <item.icon className="h-6 w-6" />
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={[
                    'h-0.5 w-8 rounded-full transition-colors',
                    isActive ? 'bg-brand-600 dark:bg-brand-400' : 'bg-transparent',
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
