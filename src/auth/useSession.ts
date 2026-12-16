import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { cacheGet, cacheSet } from '../lib/offline'

const clearCaches = () => {
  try { Object.keys(localStorage).filter(k => k.startsWith('entrenos:cache:')).forEach(k => localStorage.removeItem(k)) } catch { /* nada */ }
}

export function useSession(): { session: Session | null; offlineUserId: string | null; loading: boolean; recovery: boolean; clearRecovery: () => void } {
  const [session, setSession] = useState<Session | null>(null)
  const [offlineUserId, setOfflineUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    // Sin conexión, Supabase no puede renovar la sesión caducada y devuelve «sin sesión».
    // En ese caso seguimos con el último usuario conocido para que la app funcione igualmente.
    const fallback = (netError: boolean) => {
      const u = cacheGet<{ id: string }>('user')
      if (u && (netError || !navigator.onLine)) setOfflineUserId(u.id)
    }
    supabase.auth.getSession().then(({ data, error }) => {
      if (data.session) { cacheSet('user', { id: data.session.user.id }); setSession(data.session) }
      else fallback(!!error && /fetch|network|timeout/i.test(error.name + ' ' + error.message))
      setLoading(false)
    }).catch(() => { fallback(true); setLoading(false) })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') { clearCaches(); setOfflineUserId(null) }
      if (s) { cacheSet('user', { id: s.user.id }); setOfflineUserId(null) }
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  return { session, offlineUserId, loading, recovery, clearRecovery: () => setRecovery(false) }
}
