import { useEffect } from 'react'

/** Deslizar hacia abajo desde arriba del todo ejecuta «onRefresh». */
export function usePullToRefresh(onRefresh: () => void, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    let startY = 0
    let pulling = false
    const start = (e: TouchEvent) => { pulling = window.scrollY <= 0; startY = e.touches[0].clientY }
    const end = (e: TouchEvent) => { if (pulling && e.changedTouches[0].clientY - startY > 110) onRefresh(); pulling = false }
    document.addEventListener('touchstart', start, { passive: true })
    document.addEventListener('touchend', end, { passive: true })
    return () => { document.removeEventListener('touchstart', start); document.removeEventListener('touchend', end) }
  }, [onRefresh, enabled])
}
