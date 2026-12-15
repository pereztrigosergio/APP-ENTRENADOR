import { useEffect, useRef } from 'react'

type Entry = { close: () => void; pushed: boolean }

let ignore = 0
const stack: Entry[] = []
let listening = false

// Si la pantalla de encima decide no cerrarse (por ejemplo, pregunta «¿descartar cambios?»),
// recuperamos la entrada del historial para que el siguiente «atrás» siga cerrando solo esa pantalla.
function repushIfStillOpen(e: Entry) {
  setTimeout(() => {
    if (stack.includes(e) && !e.pushed) { history.pushState({ nav: true }, ''); e.pushed = true }
  }, 60)
}

// Un solo oyente para toda la app: el gesto «atrás» o Esc cierran únicamente la pantalla de encima.
function onPop() {
  if (ignore > 0) { ignore--; return }
  const top = stack[stack.length - 1]
  if (!top) return
  top.pushed = false
  top.close()
  repushIfStillOpen(top)
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') stack[stack.length - 1]?.close()
}
function listen() {
  if (listening) return
  listening = true
  window.addEventListener('popstate', onPop)
  window.addEventListener('keydown', onKey as EventListener)
}

/** Registra una pantalla que debe cerrarse con «atrás» o Esc. Devuelve cómo darla de baja. */
export function registerBackNav(close: () => void) {
  listen()
  const entry: Entry = { close, pushed: true }
  stack.push(entry)
  history.pushState({ nav: true }, '')
  return {
    unregister() {
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      if (entry.pushed) { entry.pushed = false; ignore++; history.back() }
    }
  }
}

/**
 * Hace que el gesto de «atrás» del móvil (deslizar desde el borde, botón atrás de Android) y la tecla Esc
 * cierren esta pantalla en lugar de salir de la app. Si hay varias abiertas, solo cierra la de encima.
 */
export function useBackNav(close: () => void) {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => registerBackNav(() => ref.current()).unregister, [])
}
