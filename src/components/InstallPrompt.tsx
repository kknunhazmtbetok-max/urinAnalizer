import { useEffect, useState } from 'react'
import { Download, MonitorSmartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

/**
 * Prompt "Pasang ke layar utama".
 *
 * Event `beforeinstallprompt` hanya tersedia di Chrome/Edge/Android.
 * Di iOS Safari tidak ada event tersebut, jadi pengguna memakai menu browser.
 * Prompt tampil sebagai Sheet sekali per sesi agar tidak mengganggu.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const KUNCI_SESI = 'stripscan.install.ditunda'

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [terbuka, setTerbuka] = useState(false)

  useEffect(() => {
    let ditunda = false
    try {
      ditunda = window.sessionStorage.getItem(KUNCI_SESI) === '1'
    } catch {
      // sessionStorage bisa diblokir; prompt tetap boleh tampil.
    }

    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BeforeInstallPromptEvent)
      if (!ditunda) setTerbuka(true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const tutup = () => {
    setTerbuka(false)
    try {
      window.sessionStorage.setItem(KUNCI_SESI, '1')
    } catch {
      // abaikan
    }
  }

  const pasang = async () => {
    if (!deferred) return
    await deferred.prompt()
    await deferred.userChoice
    setDeferred(null)
    tutup()
  }

  return (
    <Sheet
      open={terbuka && deferred !== null}
      onOpenChange={(next) => {
        if (!next) tutup()
      }}
    >
      <SheetContent
        side="bottom"
        className="mx-auto w-full max-w-[420px] rounded-t-2xl pb-[calc(env(safe-area-inset-bottom)+1rem)]"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <MonitorSmartphone className="size-5 text-primary" aria-hidden="true" />
            Pasang StripScan
          </SheetTitle>
          <SheetDescription>
            Jalankan lebih cepat dari layar utama dan tetap bisa dipakai tanpa jaringan.
          </SheetDescription>
        </SheetHeader>
        <SheetFooter>
          <Button className="min-h-12 w-full gap-2 rounded-xl text-base" onClick={() => void pasang()}>
            <Download className="size-5" aria-hidden="true" />
            Pasang ke layar utama
          </Button>
          <Button variant="ghost" className="min-h-12 w-full rounded-xl" onClick={tutup}>
            Nanti saja
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
