import { useRef, useState } from 'react'
import { groupLabel, parseReps, stepValue, type Exercise, type Item } from '../lib/helpers'
import type { ItemInput } from '../lib/api'
import { useBackNav } from '../lib/useBackNav'
import ConfirmDialog from '../components/ConfirmDialog'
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
  context?: string
  onSave: (input: ItemInput) => Promise<void>
  onRemove: () => void
  onCancel: () => void
  onCreateExercise: (name: string, group: string | null) => Promise<Exercise>
}

export default function ItemEditor({ item, exercises, context, onSave, onRemove, onCancel, onCreateExercise }: Props) {
  const [sets, setSets] = useState(String(item.sets))
  const [reps, setReps] = useState(item.reps)
  const [weight, setWeight] = useState(item.weight_kg !== null ? String(item.weight_kg) : '')
  const [note, setNote] = useState(item.note ?? '')
  const [variants, setVariants] = useState<string[]>(item.item_variants.map(v => v.exercise_id))
  const [picking, setPicking] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const start = useRef({ sets: String(item.sets), reps: item.reps, weight: item.weight_kg !== null ? String(item.weight_kg) : '', note: item.note ?? '', variants: item.item_variants.map(v => v.exercise_id).sort().join() })

  const dirty = sets !== start.current.sets || reps !== start.current.reps || weight !== start.current.weight || note !== start.current.note
    || [...variants].sort().join() !== start.current.variants
  const close = () => { if (dirty && !busy) setDiscard(true); else onCancel() }
  useBackNav(close)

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
          <button className="textbtn muted-btn" onClick={close}>Cancelar</button>
          <h1>Editar ejercicio</h1>
          <button className="textbtn strong" style={{ justifySelf: 'end' }} disabled={busy} onClick={save}>Guardar</button>
        </div>
        {context && <p className="eyebrow">{context}</p>}
        <div className="editor">
          <div>
            <h2 className="weektitle" style={{ margin: 0 }}>{ex?.name ?? 'Ejercicio'}</h2>
            {ex?.muscle_group && <p className="muted small-text" style={{ margin: 0 }}>{groupLabel(ex.muscle_group)}</p>}
          </div>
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
          <button className="removebtn" onClick={onRemove}>Quitar este ejercicio</button>
        </div>
      </div>
      {picking && (
        <ExercisePicker title="Variantes" exercises={exercises} exclude={[item.exercise_id]} initial={variants}
          confirmLabel={n => 'Listo (' + n + ')'} onCancel={() => setPicking(false)} onCreate={onCreateExercise}
          onDone={ids => { setVariants(ids); setPicking(false) }} />
      )}
      {discard && (
        <ConfirmDialog
          ask={{ title: '¿Descartar los cambios?', text: 'Has cambiado este ejercicio y no lo has guardado.', confirmLabel: 'Descartar', cancelLabel: 'Seguir editando', danger: true, run: async () => onCancel() }}
          onConfirm={() => { setDiscard(false); onCancel() }} onCancel={() => setDiscard(false)} />
      )}
    </div>
  )
}
