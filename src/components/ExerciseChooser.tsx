import { useState } from 'react'
import { groupLabel } from '../lib/helpers'
import { useBackNav } from '../lib/useBackNav'
import type { CatalogEx } from '../lib/api'

const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Lista de todos los ejercicios del entrenador para que el cliente elija el que ha hecho en realidad. */
export default function ExerciseChooser({ list, current, onPick, onCancel }: { list: CatalogEx[]; current: string; onPick: (id: string) => void; onCancel: () => void }) {
  const [q, setQ] = useState('')
  useBackNav(onCancel)
  const shown = list.filter(x => norm(x.name).includes(norm(q.trim())))
  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog tall" role="dialog" aria-modal="true" aria-label="Elegir ejercicio" onClick={e => e.stopPropagation()}>
        <h2>¿Qué ejercicio has hecho?</h2>
        <input type="search" placeholder="Buscar ejercicio" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar ejercicio" />
        <div style={{ overflowY: 'auto', maxHeight: '50vh', display: 'grid', gap: 8, marginTop: 8 }}>
          {shown.length === 0 && <p className="muted">No hay ningún ejercicio con ese nombre.</p>}
          {shown.map(x => (
            <button key={x.id} className="tplmain" aria-pressed={x.id === current} onClick={() => onPick(x.id)}>
              <b>{x.name}</b>{x.muscle_group && <small>{groupLabel(x.muscle_group)}</small>}
            </button>
          ))}
        </div>
        <div className="actions end"><button className="small" onClick={onCancel}>Cerrar</button></div>
      </div>
    </div>
  )
}
