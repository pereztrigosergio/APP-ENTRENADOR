import { useEffect, useState } from 'react'

type Listener = (m: string) => void
const listeners: Listener[] = []

/** Muestra un aviso breve abajo («Guardado ✓»). */
export const showToast = (m: string) => listeners.forEach(l => l(m))

export function Toaster() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    let t = 0
    const l: Listener = m => { setMsg(m); window.clearTimeout(t); t = window.setTimeout(() => setMsg(null), 1800) }
    listeners.push(l)
    return () => { listeners.splice(listeners.indexOf(l), 1); window.clearTimeout(t) }
  }, [])
  return msg ? <div className="toast" role="status">{msg}</div> : null
}
