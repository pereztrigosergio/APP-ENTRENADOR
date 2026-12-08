import { useEffect, useRef } from 'react'

let ignore = 0
const stack: symbol[] = []

/**
 * Hace que el gesto de «atrás» del móvil (deslizar desde el borde, botón atrás de Android) y la tecla Esc del ordenador
 * cierren esta pantalla en lugar de salir de la app. Si hay varias abiertas, Esc cierra solo la de encima.
 */
export function useBackNav(close: () => void) {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => {
    const id = Symbol('nav')
    stack.push(id)
    let pushed = true
    history.pushState({ nav: true }, '')
    const onPop = () => {
      if (ignore > 0) { ignore--; return }
      pushed = false
      ref.current()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === id) ref.current()
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(id), 1)
      if (pushed) { ignore++; history.back() }
    }
  }, [])
}
