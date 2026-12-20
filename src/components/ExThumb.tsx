import { useEffect, useState } from 'react'
import { fold } from '../lib/helpers'
import { loadRefs, refImgUrl } from '../lib/refs'

/** Miniatura del ejercicio (primera foto de la biblioteca, buscada por nombre). Si no hay foto, deja un recuadro gris. */
export default function ExThumb({ name, size = 44 }: { name: string; size?: number }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    loadRefs().then(r => {
      const e = r.byName.get(fold(name))
      if (alive) setSrc(e && e.n > 0 ? refImgUrl(e.id, 0) : null)
    }).catch(() => undefined)
    return () => { alive = false }
  }, [name])
  return (
    <span className="exthumb" style={{ width: size, height: size }} aria-hidden="true">
      {src && <img src={src} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} />}
    </span>
  )
}
