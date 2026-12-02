import { useEffect, useState } from 'react'
import { useSession } from 'state/useSession.ts'

/**
 * Prompt "Pasang ke layar utama".
 *
 * Event `beforeinstallprompt` hanya tersedia di Chrome/Edge/Android.
 * Di iOS Safari tidak ada event tersebut, jadi ditampilkan petunjuk manual.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function InstallPrompt() {
  const { onboarded } = useSession()
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [tersembunyi, setTersembunyi] = useState(false)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  useEffect(() => {
    if (onboarded) setTersembunyi(true)
  }, [onboarded])

  if (!deferred || tersembunyi) return null

  const pasang = async () => {
    await deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
  }

  return (
    <div className="fixed inset-x-0 bottom-20 z-40 mx-auto w-full max-w-[420px] px-4">
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Pasang StripScan</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            Jalankan lebih cepat dan bisa dipakai luring
          </p>
        </div>
        <button
          type="button"
          onClick={pasang}
          className="min-h-[44px] shrink-0 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Pasang
        </button>
        <button
          type="button"
          onClick={() => setTersembunyi(true)}
          aria-label="Tutup prompt pasang"
          className="min-h-[44px] w-11 shrink-0 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          ✕
        </button>
      </div>
    </div>
  )
}
