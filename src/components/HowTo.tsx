import { useEffect, useState } from 'react'
import { fold } from '../lib/helpers'
import { loadRefs, refImgUrl, youtubeUrl, type RefEntry } from '../lib/refs'
import { useBackNav } from '../lib/useBackNav'

/** «Ver cómo se hace»: fotos de referencia (si las hay) y buscador de vídeos. */
export default function HowTo({ name, onClose }: { name: string; onClose: () => void }) {
  const [ref, setRef] = useState<RefEntry | null | undefined>(undefined)
  useBackNav(onClose)
  useEffect(() => { loadRefs().then(r => setRef(r.byName.get(fold(name)) ?? null)).catch(() => setRef(null)) }, [name])
  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog tall" role="dialog" aria-modal="true" aria-label={'Cómo se hace ' + name} onClick={e => e.stopPropagation()}>
        <h2>{name}</h2>
        {ref === undefined && <p className="muted">Cargando…</p>}
        {ref && (
          <div className="refimgs">
            {Array.from({ length: ref.n }, (_, i) => (
              <img key={i} src={refImgUrl(ref.id, i)} alt={name + ', posición ' + (i + 1)} loading="lazy"
                onError={e => { e.currentTarget.style.display = 'none' }} />
            ))}
          </div>
        )}
        {ref === null && <p className="hint">No tengo fotos de este ejercicio.</p>}
        <a className="btn btn-main" style={{ display: 'block', textAlign: 'center', marginTop: 12 }} href={youtubeUrl(name)} target="_blank" rel="noopener noreferrer">Buscar vídeo en YouTube</a>
        <div className="actions end"><button className="small" onClick={onClose}>Cerrar</button></div>
      </div>
    </div>
  )
}
