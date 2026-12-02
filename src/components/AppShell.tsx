import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { SessionProvider } from 'state/session.tsx'
import { useSession } from 'state/useSession.ts'
import BottomNav from './BottomNav.tsx'
import InstallPrompt from './InstallPrompt.tsx'

/**
 * Kerangka aplikasi: penyedia state + bottom nav.
 *
 * Layar yang butuh navigasi penuh (kamera, timer) disembunyikan dari bottom nav
 * supaya area tombol shutter tidak tertutup navigasi.
 */
export default function AppShell() {
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  )
}

const FULLSCREEN_ROUTES = new Set(['/kamera', '/timer'])

function Shell() {
  const location = useLocation()
  const { onboarded } = useSession()
  const fullscreen = FULLSCREEN_ROUTES.has(location.pathname)

  // Onboarding hanya tampil sekali; setelah selesai, langsung ke Beranda.
  if (!onboarded && location.pathname !== '/selamat-datang') {
    return <Navigate to="/selamat-datang" replace />
  }
  if (onboarded && location.pathname === '/selamat-datang') {
    return <Navigate to="/" replace />
  }

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <main
        className={
          fullscreen
            ? 'min-h-dvh'
            : 'mx-auto flex min-h-dvh w-full max-w-[420px] flex-col px-4 pb-28 pt-4'
        }
      >
        <Outlet />
      </main>
      {!fullscreen && <BottomNav />}
      <InstallPrompt />
    </div>
  )
}
