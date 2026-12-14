import { useEffect, useRef } from 'react'

type Entry = { close: () => void; pushed: boolean }

let ignore = 0
const stack: Entry[] = []
let listening = false

// Un solo oyente para toda la app: el gesto «atrás» o Esc cierran únicamente la pantalla de encima.
function onPop() {
  if (ignore > 0) { ignore--; return }
  const top = stack[stack.length - 1]
  if (!top) return
  top.pushed = false
  top.close()
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') stack[stack.length - 1]?.close()
}
function listen() {
  if (listening) return
  listening = true
  window.addEventListener('popstate', onPop)
  window.addEventListener('keydown', onKey)
}

/**
 * Hace que el gesto de «atrás» del móvil (deslizar desde el borde, botón atrás de Android) y la tecla Esc
 * cierren esta pantalla en lugar de salir de la app. Si hay varias abiertas, solo cierra la de encima.
 */
export function useBackNav(close: () => void) {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => {
    listen()
    const entry: Entry = { close: () => ref.current(), pushed: true }
    stack.push(entry)
    history.pushState({ nav: true }, '')
    return () => {
      stack.splice(stack.indexOf(entry), 1)
      if (entry.pushed) { ignore++; history.back() }
    }
  }, [])
}
