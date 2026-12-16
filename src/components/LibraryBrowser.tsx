import { useEffect, useState } from 'react'
import { fold, groupLabel, MUSCLE_GROUPS } from '../lib/helpers'
import { loadRefs, refImgUrl, type RefEntry } from '../lib/refs'
import { useBackNav } from '../lib/useBackNav'
import HowTo from './HowTo'

type NewEx = { name: string; muscle_group: string; secondary_groups: string[] }

/** Biblioteca grande con fotos: el entrenador busca y añade ejercicios a su lista con un toque. */
export default function LibraryBrowser({ have, onAdd, onClose }: { have: Set<string>; onAdd: (rows: NewEx[]) => Promise<void>; onClose: () => void }) {
  const [list, setList] = useState<RefEntry[] | null>(null)
  const [q, setQ] = useState('')
  const [g, setG] = useState('')
  const [count, setCount] = useState(40)
  const [added, setAdded] = useState<string[]>([])
  const [how, setHow] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useBackNav(onClose)
  useEffect(() => { loadRefs().then(r => setList(r.list)).catch(e => setError((e as Error).message)) }, [])

  const f = fold(q)
  const shown = (list ?? []).filter(e => (!g || e.group === g) && (f === '' || fold(e.name).includes(f)))

  async function add(e: RefEntry) {
    setError(null)
    try { await onAdd([{ name: e.name, muscle_group: e.group, secondary_groups: e.secondary }]); setAdded(a => [...a, fold(e.name)]) }
    catch (x) { setError((x as Error).message) }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog tall" role="dialog" aria-modal="true" aria-label="Biblioteca con fotos" onClick={e => e.stopPropagation()}>
        <h2>Biblioteca con fotos</h2>
        <input type="search" placeholder="Buscar ejercicio" value={q} onChange={e => { setQ(e.target.value); setCount(40) }} aria-label="Buscar ejercicio" />
        <div className="chipset" style={{ marginTop: 8 }}>
          {Object.entries(MUSCLE_GROUPS).map(([k, l]) => (
            <button type="button" key={k} aria-pressed={g === k} onClick={() => { setG(g === k ? '' : k); setCount(40) }}>{l}</button>
          ))}
        </div>
        {error && <p className="msg error" role="alert">{error}</p>}
        {list === null && !error && <p className="muted">Cargando…</p>}
        <div style={{ overflowY: 'auto', maxHeight: '52vh', marginTop: 8 }}>
          {list && shown.length === 0 && <p className="muted">No hay ejercicios con ese nombre.</p>}
          {shown.slice(0, count).map(e => {
            const has = have.has(fold(e.name)) || added.includes(fold(e.name))
            return (
              <div className="refrow" key={e.id}>
                <button className="thumb" aria-label={'Ver cómo se hace ' + e.name} onClick={() => setHow(e.name)}>
                  <img src={refImgUrl(e.id, 0)} alt="" loading="lazy" onError={ev => { ev.currentTarget.style.visibility = 'hidden' }} />
                </button>
                <span className="refname"><b>{e.name}</b><small>{groupLabel(e.group)}</small></span>
                <button className="small" disabled={has} onClick={() => void add(e)}>{has ? 'Ya la tienes' : 'Añadir'}</button>
              </div>
            )
          })}
          {shown.length > count && <button className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => setCount(c => c + 40)}>Mostrar más ({shown.length - count})</button>}
        </div>
        <div className="actions end"><button className="small" onClick={onClose}>Cerrar</button></div>
      </div>
      {how && <HowTo name={how} onClose={() => setHow(null)} />}
    </div>
  )
}
