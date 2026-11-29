import { useEffect, useRef } from 'react'

let ignore = 0

/**
 * Hace que el gesto de «atrás» del móvil (deslizar desde el borde, botón atrás de Android) cierre esta pantalla
 * en lugar de salir de la app. Se usa en cada pantalla de detalle.
 */
export function useBackNav(close: () => void) {
  const ref = useRef(close)
  ref.current = close
  useEffect(() => {
    let pushed = true
    history.pushState({ nav: true }, '')
    const onPop = () => {
      if (ignore > 0) { ignore--; return }
      pushed = false
      ref.current()
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      if (pushed) { ignore++; history.back() }
    }
  }, [])
}
