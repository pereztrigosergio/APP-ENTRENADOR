import { useCallback, useEffect, useState } from 'react'
import { addExercises, createExercise, deleteExercise, listExercises, updateExercise } from '../lib/api'
import { fold, groupLabel, MUSCLE_GROUPS, type Exercise } from '../lib/helpers'
import { LIBRARY } from '../data/library'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'

function GroupPicker({ primary, secondary, onChange }: { primary: string | null; secondary: string[]; onChange: (p: string | null, s: string[]) => void }) {
  return (
    <div className="pickers">
      <div>
        <p className="label">Grupo principal</p>
        <div className="chipset">
          {Object.entries(MUSCLE_GROUPS).map(([k, l]) => (
            <button type="button" key={k} aria-pressed={primary === k}
              onClick={() => onChange(primary === k ? null : k, secondary.filter(x => x !== k))}>{l}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">También trabaja (secundarios)</p>
        <div className="chipset">
          {Object.entries(MUSCLE_GROUPS).filter(([k]) => k !== primary).map(([k, l]) => (
            <button type="button" key={k} aria-pressed={secondary.includes(k)}
              onClick={() => onChange(primary, secondary.includes(k) ? secondary.filter(x => x !== k) : [...secondary, k])}>{l}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function ExercisesScreen() {
  const [list, setList] = useState<Exercise[] | null>(null)
  const [name, setName] = useState('')
  const [primary, setPrimary] = useState<string | null>(null)
  const [secondary, setSecondary] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)

  const load = useCallback(async () => {
    try { setList(await listExercises()) } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) }
  }, [])
  useEffect(() => { void load() }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (name.trim() === '') return setMsg({ kind: 'error', text: 'Escribe el nombre del ejercicio' })
    try {
      await createExercise(name, primary, secondary)
      setName(''); setPrimary(null); setSecondary([]); setAdding(false)
      await load()
    } catch (err) {
      setMsg({ kind: 'error', text: (err as Error).message === 'Eso ya existe' ? 'Ya tienes un ejercicio con ese nombre' : (err as Error).message })
    }
  }

  async function change(x: Exercise, p: string | null, s: string[]) {
    setMsg(null)
    setList(prev => prev && prev.map(y => (y.id === x.id ? { ...y, muscle_group: p, secondary_groups: s } : y)))
    try { await updateExercise(x.id, { muscle_group: p, secondary_groups: s }) } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }); await load() }
  }

  function askImport() {
    const have = new Set((list ?? []).map(x => fold(x.name)))
    const rows = LIBRARY.filter(([n]) => !have.has(fold(n))).map(([n, g, s]) => ({ name: n, muscle_group: g, secondary_groups: s }))
    if (rows.length === 0) return setMsg({ kind: 'info', text: 'Ya tienes toda la biblioteca básica.' })
    setAsk({
      title: '¿Añadir la biblioteca básica?',
      text: 'Se añadirán ' + rows.length + ' ejercicios con sus grupos musculares. Los que ya tengas no se tocan y luego puedes editar o borrar los que quieras.',
      confirmLabel: 'Añadir ' + rows.length,
      run: async () => { setAdding(true); try { await addExercises(rows) } finally { setAdding(false) } setMsg({ kind: 'info', text: 'Añadidos ' + rows.length + ' ejercicios.' }) }
    })
  }

  async function confirm() {
    if (!ask) return
    const current = ask
    setAsk(null)
    try { await current.run(); await load() } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) }
  }

  const shown = (list ?? []).filter(x => fold(x.name).includes(fold(q)) && (filter === '' || x.muscle_group === filter || (filter === 'sin_grupo' && !x.muscle_group)))

  return (
    <>
      <h1 className="brand">Ejercicios</h1>
      <p className="lead">Tu biblioteca. Cada ejercicio tiene un grupo principal y, si quieres, secundarios.</p>
      <div className="actions wrap">
        <button className="btn btn-main" disabled={adding} onClick={askImport}>Añadir biblioteca básica</button>
        <button className="btn" onClick={() => setAdding(a => !a)}>{adding ? 'Cerrar' : '+ Ejercicio nuevo'}</button>
      </div>

      {adding && (
        <form onSubmit={add} className="addform" style={{ marginTop: 12 }}>
          <label>Nombre
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Sentadilla con barra" autoComplete="off" />
          </label>
          <GroupPicker primary={primary} secondary={secondary} onChange={(p, s) => { setPrimary(p); setSecondary(s) }} />
          <button className="primary">Añadir ejercicio</button>
        </form>
      )}

      {msg && <p className={'msg ' + msg.kind} role={msg.kind === 'error' ? 'alert' : undefined} style={{ marginTop: 12 }}>{msg.text}</p>}

      <div className="filters">
        <input type="search" placeholder="Buscar ejercicio" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar ejercicio" />
        <select value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filtrar por grupo">
          <option value="">Todos los grupos</option>
          {Object.entries(MUSCLE_GROUPS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          <option value="sin_grupo">Sin grupo</option>
        </select>
      </div>
      {list && <p className="hint">{shown.length} de {list.length} ejercicios</p>}

      <section className="block">
        {list && list.length === 0 && <p className="hint">Todavía no tienes ejercicios. Pulsa «Añadir biblioteca básica» para empezar con los más habituales.</p>}
        {shown.map(x => (
          <div className="card" key={x.id}>
            <div className="exrow">
              <div>
                <p className="card-main">{x.name}</p>
                <p className="muted small-text">
                  {x.muscle_group ? groupLabel(x.muscle_group) : 'Sin grupo'}
                  {x.secondary_groups.length > 0 && ' · también: ' + x.secondary_groups.map(groupLabel).join(', ')}
                </p>
              </div>
              <div className="actions">
                <button className="small" onClick={() => setEditing(editing === x.id ? null : x.id)}>{editing === x.id ? 'Listo' : 'Editar'}</button>
                <button className="small danger" aria-label={'Borrar ' + x.name} onClick={() => setAsk({
                  title: '¿Borrar ejercicio?',
                  text: 'Se borrará «' + x.name + '» de tu biblioteca.',
                  confirmLabel: 'Borrar',
                  danger: true,
                  run: () => deleteExercise(x.id)
                })}>Borrar</button>
              </div>
            </div>
            {editing === x.id && <GroupPicker primary={x.muscle_group} secondary={x.secondary_groups} onChange={(p, s) => change(x, p, s)} />}
          </div>
        ))}
      </section>
      {ask && <ConfirmDialog ask={ask} onConfirm={confirm} onCancel={() => setAsk(null)} />}
    </>
  )
}
