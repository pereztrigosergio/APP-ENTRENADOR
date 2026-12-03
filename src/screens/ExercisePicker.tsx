import { useState } from 'react'
import { fold, groupLabel, MUSCLE_GROUPS, type Exercise } from '../lib/helpers'
import { useBackNav } from '../lib/useBackNav'

type Props = {
  title: string
  exercises: Exercise[]
  exclude?: string[]
  initial?: string[]
  confirmLabel: (n: number) => string
  onDone: (ids: string[]) => void
  onCancel: () => void
  onCreate: (name: string, group: string | null) => Promise<Exercise>
}

export default function ExercisePicker({ title, exercises, exclude = [], initial = [], confirmLabel, onDone, onCancel, onCreate }: Props) {
  const [q, setQ] = useState('')
  const [group, setGroup] = useState('')
  const [selected, setSelected] = useState<string[]>(initial)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newGroup, setNewGroup] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useBackNav(onCancel)

  const list = exercises.filter(x => !exclude.includes(x.id) && fold(x.name).includes(fold(q)) && (group === '' || x.muscle_group === group))
  const toggle = (id: string) => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]))

  async function create() {
    setError(null)
    if (newName.trim() === '') return setError('Escribe el nombre del ejercicio')
    try {
      const ex = await onCreate(newName, newGroup)
      setSelected(s => [...s, ex.id])
      setNewName(''); setNewGroup(null); setCreating(false)
    } catch (e) {
      setError((e as Error).message === 'Eso ya existe' ? 'Ya tienes un ejercicio con ese nombre' : (e as Error).message)
    }
  }

  return (
    <div className="sv" role="dialog" aria-label={title}>
      <div className="sv-inner">
        <div className="sv-top">
          <button className="iconbtn" aria-label="Cerrar" onClick={onCancel}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <h1>{title}</h1>
          <span style={{ width: 44 }} />
        </div>
        <div style={{ padding: '12px 16px 0' }}>
          <input className="search" type="search" placeholder="Buscar ejercicio" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar ejercicio" autoFocus />
        </div>
        <div className="chiprow" role="group" aria-label="Grupo muscular">
          <button aria-pressed={group === ''} onClick={() => setGroup('')}>Todos</button>
          {Object.entries(MUSCLE_GROUPS).map(([k, l]) => <button key={k} aria-pressed={group === k} onClick={() => setGroup(group === k ? '' : k)}>{l}</button>)}
        </div>
        <p className="sec-title" style={{ margin: '8px 16px 4px' }}>RESULTADOS ({list.length})</p>
        {list.length === 0 && <p className="hint" style={{ margin: '0 16px' }}>No hay ejercicios así. Puedes crearlo abajo.</p>}
        {list.map(x => {
          const on = selected.includes(x.id)
          return (
            <button className="pickrow" key={x.id} aria-pressed={on} onClick={() => toggle(x.id)}>
              <span>
                <b>{x.name}</b>
                <small>{x.muscle_group ? groupLabel(x.muscle_group) : 'Sin grupo'}{x.secondary_groups.length > 0 && ' · también: ' + x.secondary_groups.map(groupLabel).join(', ')}</small>
              </span>
              <span className={'tick' + (on ? ' on' : '')} aria-hidden="true">
                {on && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5 9-10" /></svg>}
              </span>
            </button>
          )
        })}
        {creating && (
          <div className="addform" style={{ margin: 16 }}>
            <label>Nombre del ejercicio nuevo
              <input value={newName} onChange={e => setNewName(e.target.value)} autoComplete="off" />
            </label>
            <div className="chipset">
              {Object.entries(MUSCLE_GROUPS).map(([k, l]) => <button type="button" key={k} aria-pressed={newGroup === k} onClick={() => setNewGroup(newGroup === k ? null : k)}>{l}</button>)}
            </div>
            {error && <p className="msg error" role="alert">{error}</p>}
            <button className="primary" onClick={create}>Crear y seleccionar</button>
          </div>
        )}
        <div style={{ height: 150 }} />
        <div className="sheetbar">
          <button className="btn btn-main" style={{ height: 52 }} disabled={selected.length === 0 && initial.length === 0} onClick={() => onDone(selected)}>{confirmLabel(selected.length)}</button>
          <button className="textbtn" onClick={() => setCreating(c => !c)}>{creating ? 'Cerrar' : '+ Crear ejercicio nuevo'}</button>
        </div>
      </div>
    </div>
  )
}
