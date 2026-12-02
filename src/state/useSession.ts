import { useContext } from 'react'
import { SessionContext } from './sessionContext.ts'
import type { SessionContextValue } from './sessionContext.ts'

/** Akses state sesi pemeriksaan. Harus dipakai di dalam <SessionProvider>. */
export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession harus dipakai di dalam <SessionProvider>')
  return ctx
}
