import { useState } from 'react'
import ExercisePicker from './ExercisePicker'
import ExThumb from '../components/ExThumb'
import type { BlockParams } from '../lib/api'
import { parseReps, type Exercise, type Item } from '../lib/helpers'
import { cleanBlockTitle, LOAD_NAME, parseNote, repsKind, restSeconds, workSeconds, type Load, type RepsKind } from '../lib/methods'

const LOADS: Load[] = ['kg', 'bw', 'bwplus', 'band']

type Props = {
  exercises: Exercise[]
  /** Ejercicios que ya están en el bloque (vacío si es nuevo). */
  members: Item[]
  onSave: (p: BlockParams, newExerciseIds: string[]) => Promise<void>
  onUngroup?: () => void
  onCancel: () => void
  onCreateExercise: (name: string, group: string | null) => Promise<Exercise>
}

/** Crea o edita un bloque: una pauta (series, tiempo o repeticiones, carga) que comparten todos sus ejercicios. */
export default function BlockEditor({ exercises, members, onSave, onUngroup, onCancel, onCreateExercise }: Props) {
  const first = members[0]
  const m0 = first ? parseNote(first.note) : null
  const kind0: RepsKind = first ? repsKind(first.reps) : 'reps'
  const [title, setTitle] = useState(m0?.blockTitle ?? '')
  const [sets, setSets] = useState(first ? String(first.sets) : '3')
  const [kind, setKind] = useState<RepsKind>(kind0)
  const [reps, setReps] = useState(first && kind0 === 'reps' ? first.reps : '10')
  const [secs, setSecs] = useState(first && kind0 === 'time' ? first.reps.replace(/s$/, '') : '30')
  const [work, setWork] = useState(first && kind0 === 'interval' ? String(workSeconds(first.reps)) : '40')
  const [rest, setRest] = useState(first && kind0 === 'interval' ? String(restSeconds(first.reps)) : '20')
  const [load, setLoad] = useState<Load>(m0?.load ?? 'kg')
  const [weight, setWeight] = useState(first && first.weight_kg !== null ? String(first.weight_kg) : '')
  const [newIds, setNewIds] = useState<string[]>([])
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const nameOf = (id: string) => exercises.find(x => x.id === id)?.name ?? '—'

  async function save() {
    setError(null)
    const n = Number(sets)
    if (!Number.isInteger(n) || n < 1 || n > 20) return setError('Las series o rondas deben ser un número del 1 al 20.')
    const raw = kind === 'reps' ? reps : kind === 'time' ? secs.trim().replace(/s$/i, '') + 's' : work.trim() + 's/' + (rest.trim() === '' ? '0' : rest.trim()) + 's'
    const r = parseReps(raw)
    if (!r) return setError(kind === 'reps' ? 'Pon las repeticiones: una cifra (10) o un rango (8-10).' : 'Pon los segundos con números (por ejemplo 30 o 30-45).')
    const showKg = load === 'kg' || load === 'bwplus'
    const w = showKg && weight.trim() !== '' ? Number(weight.replace(',', '.')) : null
    if (w !== null && (!Number.isFinite(w) || w < 0)) return setError('Los kilos deben ser un número, o déjalos vacíos.')
    if (members.length + newIds.length === 0) return setError('Añade al menos un ejercicio al bloque.')
    setBusy(true)
    try { await onSave({ title: cleanBlockTitle(title), sets: n, reps: r, load, weight_kg: w }, newIds) }
    catch (e) { setError((e as Error).message); setBusy(false) }
  }

  return (
    <div className="sv" role="dialog" aria-label="Bloque">
      <div className="sv-inner">
        <div className="sv-top">
          <button className="textbtn muted-btn" onClick={onCancel}>Cancelar</button>
          <h1>{members.length > 0 ? 'Editar bloque' : 'Nuevo bloque'}</h1>
          <button className="textbtn strong" style={{ justifySelf: 'end' }} disabled={busy} onClick={save}>Guardar</button>
        </div>
        <div className="editor">
          <p className="muted small-text" style={{ margin: 0 }}>Todos los ejercicios del bloque comparten series, tiempo o repeticiones y carga. Después puedes cambiar un ejercicio suelto si lo necesita.</p>
          <div>
            <p className="label">Nombre del bloque (opcional)</p>
            <input className="otherreps" value={title} maxLength={30} onChange={e => setTitle(e.target.value)} placeholder="Ej. Circuito de core" aria-label="Nombre del bloque" />
          </div>
          <div>
            <p className="label">{kind === 'interval' ? 'Rondas' : 'Series'}</p>
            <input className="otherreps" inputMode="numeric" value={sets} onChange={e => setSets(e.target.value)} aria-label="Series o rondas" />
          </div>
          <div>
            <p className="label">Cómo se mide</p>
            <div className="chipset">
              {([['reps', 'Repeticiones'], ['time', 'Tiempo'], ['interval', 'Intervalos']] as [RepsKind, string][]).map(([k, l]) => (
                <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>
              ))}
            </div>
            {kind === 'reps' && <input className="otherreps" style={{ marginTop: 8 }} value={reps} onChange={e => setReps(e.target.value)} placeholder="Repeticiones (ej. 10 o 8-10)" aria-label="Repeticiones" />}
            {kind === 'time' && <input className="otherreps" style={{ marginTop: 8 }} inputMode="numeric" value={secs} onChange={e => setSecs(e.target.value)} placeholder="Segundos por serie (ej. 30 o 30-45)" aria-label="Segundos por serie" />}
            {kind === 'interval' && (
              <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                <input className="otherreps" inputMode="numeric" value={work} onChange={e => setWork(e.target.value)} placeholder="Segundos de trabajo (ej. 40)" aria-label="Segundos de trabajo" />
                <input className="otherreps" inputMode="numeric" value={rest} onChange={e => setRest(e.target.value)} placeholder="Segundos de descanso (ej. 20)" aria-label="Segundos de descanso" />
              </div>
            )}
          </div>
          <div>
            <p className="label">Con qué se hace</p>
            <div className="chipset">
              {LOADS.map(l => <button type="button" key={l} aria-pressed={load === l} onClick={() => setLoad(l)}>{LOAD_NAME[l]}</button>)}
            </div>
            {(load === 'kg' || load === 'bwplus') && (
              <input className="otherreps" style={{ marginTop: 8 }} inputMode="decimal" value={weight} onChange={e => setWeight(e.target.value)} placeholder={load === 'bwplus' ? 'Kilos extra (opcional)' : 'Kilos (opcional)'} aria-label="Kilos" />
            )}
          </div>
          <div>
            <p className="label">Ejercicios del bloque</p>
            {members.map(i => <p key={i.id} className="withthumb" style={{ margin: '4px 0' }}><ExThumb name={nameOf(i.exercise_id)} size={32} /><span>{nameOf(i.exercise_id)}</span></p>)}
            {newIds.map(id => (
              <p key={id} className="withthumb" style={{ margin: '4px 0' }}>
                <ExThumb name={nameOf(id)} size={32} /><span>{nameOf(id)} <small className="muted">(nuevo)</small></span>
                <button type="button" className="small" onClick={() => setNewIds(a => a.filter(x => x !== id))}>Quitar</button>
              </p>
            ))}
            {members.length + newIds.length === 0 && <p className="muted small-text" style={{ margin: '4px 0' }}>Todavía no hay ejercicios.</p>}
            <button type="button" className="dashed" style={{ marginTop: 8 }} onClick={() => setPicking(true)}>+ Añadir ejercicios al bloque</button>
          </div>
          {error && <p className="msg error" role="alert">{error}</p>}
          {onUngroup && <button type="button" className="small danger" onClick={onUngroup}>Deshacer bloque (los ejercicios se quedan sueltos)</button>}
        </div>
      </div>
      {picking && (
        <ExercisePicker title="Añadir al bloque" exercises={exercises} exclude={[...members.map(i => i.exercise_id), ...newIds]} confirmLabel={n => 'Añadir (' + n + ')'}
          onCancel={() => setPicking(false)} onCreate={onCreateExercise}
          onDone={ids => { setNewIds(a => [...a, ...ids.filter(x => !a.includes(x))]); setPicking(false) }} />
      )}
    </div>
  )
}
