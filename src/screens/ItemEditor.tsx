import { useState } from 'react'
import { groupLabel, parseReps, stepValue, type Exercise, type Item } from '../lib/helpers'
import type { ItemInput } from '../lib/api'
import { useBackNav } from '../lib/useBackNav'
import ExercisePicker from './ExercisePicker'

const QUICK = ['6', '8', '10', '12', '8-10', '10-12']

function Stepper({ label, value, onChange, onStep, placeholder, unit, mode }: {
  label: string; value: string; onChange: (v: string) => void; onStep: (d: number) => void; placeholder?: string; unit?: string; mode: 'numeric' | 'decimal'
}) {
  return (
    <div>
      <p className="label">{label}</p>
      <div className="stepper">
        <button type="button" aria-label={'Menos ' + label.toLowerCase()} onClick={() => onStep(-1)}>−</button>
        <span className="stepbox">
          <input inputMode={mode} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} aria-label={label} />
          {unit && value !== '' && <small>{unit}</small>}
        </span>
        <button type="button" aria-label={'Más ' + label.toLowerCase()} onClick={() => onStep(1)}>+</button>
      </div>
    </div>
  )
}

type Props = {
  item: Item
  exercises: Exercise[]
  onSave: (input: ItemInput) => Promise<void>
  onRemove: () => void
  onCancel: () => void
  onCreateExercise: (name: string, group: string | null) => Promise<Exercise>
}

export default function ItemEditor({ item, exercises, onSave, onRemove, onCancel, onCreateExercise }: Props) {
  const [sets, setSets] = useState(String(item.sets))
  const [reps, setReps] = useState(item.reps)
  const [weight, setWeight] = useState(item.weight_kg !== null ? String(item.weight_kg) : '')
  const [note, setNote] = useState(item.note ?? '')
  const [variants, setVariants] = useState<string[]>(item.item_variants.map(v => v.exercise_id))
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useBackNav(onCancel)

  const ex = exercises.find(x => x.id === item.exercise_id)
  const nameOf = (id: string) => exercises.find(x => x.id === id)?.name ?? '—'

  async function save() {
    setError(null)
    const nSets = Number(sets)
    if (!Number.isInteger(nSets) || nSets < 1 || nSets > 20) return setError('Las series deben ser un número entre 1 y 20')
    const cleanReps = parseReps(reps)
    if (!cleanReps) return setError('Las repeticiones son un número (8) o un rango (8-10)')
    const w = weight.trim() === '' ? null : Number(weight.replace(',', '.'))
    if (w !== null && (Number.isNaN(w) || w < 0 || w > 999)) return setError('Los kilos no son válidos')
    setBusy(true)
    try {
      await onSave({ exercise_id: item.exercise_id, sets: nSets, reps: cleanReps, weight_kg: w, note: note.trim() === '' ? null : note.trim(), variant_ids: variants })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="sv" role="dialog" aria-label="Editar ejercicio">
      <div className="sv-inner">
        <div className="sv-top">
          <button className="iconbtn" aria-label="Cerrar" onClick={onCancel}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <h1>{ex?.name ?? 'Ejercicio'}</h1>
          <span style={{ width: 44 }} />
        </div>
        <div className="editor">
          {ex?.muscle_group && <p className="muted small-text" style={{ margin: 0 }}>{groupLabel(ex.muscle_group)}</p>}
          <Stepper label="Series" value={sets} mode="numeric" onChange={setSets} onStep={d => setSets(stepValue(sets, d, 1, { min: 1, max: 20 }))} />
          <div>
            <p className="label">Repeticiones</p>
            <div className="chipset">
              {QUICK.map(q => <button type="button" key={q} aria-pressed={reps === q} onClick={() => setReps(q)}>{q}</button>)}
            </div>
            <input className="otherreps" value={reps} onChange={e => setReps(e.target.value)} placeholder="Otra cifra o rango (ej. 15 o 12-15)" aria-label="Repeticiones" />
          </div>
          <Stepper label="Kilos (opcional)" value={weight} mode="decimal" unit="kg" placeholder="Sin kilos"
            onChange={setWeight} onStep={d => setWeight(stepValue(weight, d, 2.5, { min: 0, allowEmpty: true, start: 20 }))} />
          <label>Nota para el cliente
            <textarea className="notebox" rows={3} maxLength={300} value={note} onChange={e => setNote(e.target.value)} />
          </label>
          <div>
            <p className="label">Variantes (el cliente elige)</p>
            <div className="chipset">
              {variants.map(id => (
                <span className="vtag" key={id}>{nameOf(id)}
                  <button aria-label={'Quitar variante ' + nameOf(id)} onClick={() => setVariants(variants.filter(v => v !== id))}>✕</button>
                </span>
              ))}
              <button type="button" className="dashed" onClick={() => setPicking(true)}>+ Añadir variante</button>
            </div>
          </div>
          {error && <p className="msg error" role="alert">{error}</p>}
        </div>
        <div style={{ height: 110 }} />
        <div className="sheetbar two">
          <button className="btn danger-btn" onClick={onRemove}>Quitar</button>
          <button className="btn btn-main" style={{ height: 52 }} disabled={busy} onClick={save}>Guardar</button>
        </div>
      </div>
      {picking && (
        <ExercisePicker title="Variantes" exercises={exercises} exclude={[item.exercise_id]} initial={variants}
          confirmLabel={n => 'Listo (' + n + ')'} onCancel={() => setPicking(false)} onCreate={onCreateExercise}
          onDone={ids => { setVariants(ids); setPicking(false) }} />
      )}
    </div>
  )
}
