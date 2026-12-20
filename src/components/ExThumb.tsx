import { useEffect, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { fold } from '../lib/helpers'
import { loadRefs, refImgUrl } from '../lib/refs'
import HowTo from './HowTo'

/** Miniatura del ejercicio (primera foto de la biblioteca, buscada por nombre). Con `zoom`, al tocarla se amplía sin activar la fila donde está. */
export default function ExThumb({ name, size = 44, zoom = false }: { name: string; size?: number; zoom?: boolean }) {
  const [src, setSrc] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    let alive = true
    loadRefs().then(r => {
      const e = r.byName.get(fold(name))
      if (alive) setSrc(e && e.n > 0 ? refImgUrl(e.id, 0) : null)
    }).catch(() => undefined)
    return () => { alive = false }
  }, [name])
  const onClick = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); setOpen(true) }
  return (
    <>
      <span className={'exthumb' + (zoom ? ' zoomable' : '')} style={{ width: size, height: size }}
        {...(zoom ? { role: 'button', 'aria-label': 'Ampliar ' + name, onClick } : { 'aria-hidden': true })}>
        {src && <img src={src} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} />}
      </span>
      {open && createPortal(<span onClick={e => e.stopPropagation()}><HowTo name={name} onClose={() => setOpen(false)} /></span>, document.body)}
    </>
  )
}
