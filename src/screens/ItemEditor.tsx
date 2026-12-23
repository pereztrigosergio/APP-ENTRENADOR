import { useRef, useState } from 'react'
import { groupLabel, parseReps, stepValue, type Exercise, type Item } from '../lib/helpers'
import type { ItemInput } from '../lib/api'
import { useBackNav } from '../lib/useBackNav'
import ConfirmDialog from '../components/ConfirmDialog'
import ExercisePicker from './ExercisePicker'
import ExThumb from '../components/ExThumb'
import HowTo from '../components/HowTo'
import { buildNote, LOAD_NAME, METHOD_HELP, METHOD_NAME, parseNote, repsKind, restSeconds, workSeconds, type Load, type Method, type RepsKind } from '../lib/methods'

const QUICK = ['6', '8', '10', '12', '8-10', '10-12']
const QUICK_SECS = ['20', '30', '45', '60']
const LOADS: Load[] = ['kg', 'bw', 'bwplus', 'band']
const METHOD_LIST: Method[] = ['drop', 'rp', 'fallo']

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
  const meta0 = parseNote(item.note)
  const kind0 = repsKind(item.reps)
  const [sets, setSets] = useState(String(item.sets))
  const [kind, setKind] = useState<RepsKind>(kind0)
  const [reps, setReps] = useState(kind0 === 'reps' ? item.reps : '')
  const [secs, setSecs] = useState(kind0 === 'time' ? item.reps.replace(/s$/, '') : '')
  const [work, setWork] = useState(kind0 === 'interval' ? String(workSeconds(item.reps)) : '')
  const [rest, setRest] = useState(kind0 === 'interval' ? String(restSeconds(item.reps)) : '')
  const [load, setLoad] = useState<Load>(meta0.load)
  const [ss, setSs] = useState<string | null>(meta0.ss)
  const [method, setMethod] = useState<Method>(meta0.method)
  const [weight, setWeight] = useState(item.weight_kg !== null ? String(item.weight_kg) : '')
  const [note, setNote] = useState(meta0.text)
  const [variants, setVariants] = useState<string[]>(item.item_variants.map(v => v.exercise_id))
  const [picking, setPicking] = useState(false)
  const [exId, setExId] = useState(item.exercise_id)
  const [swapping, setSwapping] = useState(false)
  const [how, setHow] = useState(false)
  const [discard, setDiscard] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const start = useRef({ sets: String(item.sets), weight: item.weight_kg !== null ? String(item.weight_kg) : '', variants: item.item_variants.map(v => v.exercise_id).sort().join() })

  const repsValue = kind === 'reps' ? reps : kind === 'time' ? secs.trim().replace(/s$/i, '') + 's' : work.trim() + 's/' + (rest.trim() === '' ? '0' : rest.trim()) + 's'
  const noteValue = buildNote({ ss, load, method, text: note, block: meta0.block, blockTitle: meta0.blockTitle })
  const showKg = load === 'kg' || load === 'bwplus'

  const dirty = sets !== start.current.sets || repsValue !== item.reps || (showKg ? weight : '') !== start.current.weight
    || (noteValue ?? '') !== (item.note ?? '') || [...variants].sort().join() !== start.current.variants || exId !== item.exercise_id
  const close = () => { if (dirty && !busy) setDiscard(true); else onCancel() }
  useBackNav(close)

  const ex = exercises.find(x => x.id === exId)
  const nameOf = (id: string) => exercises.find(x => x.id === id)?.name ?? '—'

  async function save() {
    setError(null)
    const nSets = Number(sets)
    if (!Number.isInteger(nSets) || nSets < 1 || nSets > 20) return setError('Las series deben ser un número entre 1 y 20')
    const cleanReps = parseReps(repsValue)
    if (!cleanReps) return setError(kind === 'reps' ? 'Las repeticiones son un número (8) o un rango (8-10)' : kind === 'time' ? 'El tiempo son segundos (30) o un rango (30-45)' : 'Pon los segundos de trabajo y de descanso')
    const w = !showKg || weight.trim() === '' ? null : Number(weight.replace(',', '.'))
    if (w !== null && (Number.isNaN(w) || w < 0 || w > 999)) return setError('Los kilos no son válidos')
    setBusy(true)
    try {
      await onSave({ exercise_id: exId, sets: nSets, reps: cleanReps, weight_kg: w, note: noteValue, variant_ids: variants })
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="sv" role="dialog" aria-label="Editar ejercicio" onClick={e => { if (e.target === e.currentTarget && !busy) { if (dirty) void save(); else onCancel() } }}>
      <div className="sv-inner">
        <div className="sv-top">
          <button className="textbtn muted-btn" onClick={close}>Cancelar</button>
          <h1>Editar ejercicio</h1>
          <button className="textbtn strong" style={{ justifySelf: 'end' }} disabled={busy} onClick={save}>Guardar</button>
        </div>
        {context && <p className="eyebrow">{context}</p>}
        <div className="editor">
          <div className="withthumb" style={{ alignItems: 'flex-start' }}>
            <button type="button" className="thumbbtn" aria-label="Ver fotos del ejercicio" onClick={() => setHow(true)}><ExThumb name={ex?.name ?? ''} size={72} /></button>
            <div>
            <h2 className="weektitle" style={{ margin: 0 }}>{ex?.name ?? 'Ejercicio'}</h2>
            {ex?.muscle_group && <p className="muted small-text" style={{ margin: 0 }}>{groupLabel(ex.muscle_group)}</p>}
            <button type="button" className="dashed" style={{ marginTop: 8 }} onClick={() => setSwapping(true)}>Cambiar ejercicio</button>
            {exId !== item.exercise_id && <p className="muted small-text" style={{ margin: '6px 0 0' }}>Antes: {nameOf(item.exercise_id)}. Se mantienen series, repeticiones y nota; pulsa Guardar.</p>}
            </div>
          </div>
          <Stepper label={kind === 'interval' ? 'Rondas' : 'Series'} value={sets} mode="numeric" onChange={setSets} onStep={d => setSets(stepValue(sets, d, 1, { min: 1, max: 20 }))} />
          <div>
            <p className="label">Cómo se mide</p>
            <div className="chipset">
              {([['reps', 'Repeticiones'], ['time', 'Tiempo'], ['interval', 'Intervalos']] as [RepsKind, string][]).map(([k, l]) => (
                <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>
              ))}
            </div>
            {kind === 'reps' && (
              <>
                <div className="chipset" style={{ marginTop: 8 }}>
                  {QUICK.map(q => <button type="button" key={q} aria-pressed={reps === q} onClick={() => setReps(q)}>{q}</button>)}
                </div>
                <input className="otherreps" value={reps} onChange={e => setReps(e.target.value)} placeholder="Otra cifra o rango (ej. 15 o 12-15)" aria-label="Repeticiones" />
              </>
            )}
            {kind === 'time' && (
              <>
                <div className="chipset" style={{ marginTop: 8 }}>
                  {QUICK_SECS.map(q => <button type="button" key={q} aria-pressed={secs === q} onClick={() => setSecs(q)}>{q} s</button>)}
                </div>
                <input className="otherreps" inputMode="numeric" value={secs} onChange={e => setSecs(e.target.value)} placeholder="Segundos por serie (ej. 30 o 30-45)" aria-label="Segundos por serie" />
              </>
            )}
            {kind === 'interval' && (
              <div style={{ display: 'grid', gap: 8, marginTop: 8 }}>
                <input className="otherreps" inputMode="numeric" value={work} onChange={e => setWork(e.target.value)} placeholder="Segundos de trabajo (ej. 30)" aria-label="Segundos de trabajo" />
                <input className="otherreps" inputMode="numeric" value={rest} onChange={e => setRest(e.target.value)} placeholder="Segundos de descanso (ej. 15)" aria-label="Segundos de descanso" />
                <p className="muted small-text" style={{ margin: 0 }}>Las rondas son las series de arriba. El cliente tendrá un cronómetro que avisa de cada cambio.</p>
              </div>
            )}
          </div>
          <div>
            <p className="label">Con qué se hace</p>
            <div className="chipset">
              {LOADS.map(l => <button type="button" key={l} aria-pressed={load === l} onClick={() => setLoad(l)}>{LOAD_NAME[l]}</button>)}
            </div>
          </div>
          {showKg && (
            <Stepper label={load === 'bwplus' ? 'Kilos extra (opcional)' : 'Kilos (opcional)'} value={weight} mode="decimal" unit="kg" placeholder="Sin kilos"
              onChange={setWeight} onStep={d => setWeight(stepValue(weight, d, 2.5, { min: 0, allowEmpty: true, start: load === 'bwplus' ? 5 : 20 }))} />
          )}
          <div>
            <p className="label">Método</p>
            <div className="chipset">
              <button type="button" aria-pressed={ss === null && method === ''} onClick={() => { setSs(null); setMethod('') }}>Normal</button>
              <button type="button" aria-pressed={ss !== null} onClick={() => { setSs(ss ?? 'A'); setMethod('') }}>Superserie</button>
              {METHOD_LIST.map(m => <button type="button" key={m} aria-pressed={method === m} onClick={() => { setMethod(m); setSs(null) }}>{METHOD_NAME[m]}</button>)}
            </div>
            {ss !== null && (
              <>
                <div className="chipset" style={{ marginTop: 8 }}>
                  {['A', 'B', 'C', 'D'].map(l => <button type="button" key={l} aria-pressed={ss === l} onClick={() => setSs(l)}>Grupo {l}</button>)}
                </div>
                <p className="muted small-text" style={{ margin: '6px 0 0' }}>Los ejercicios seguidos con el mismo grupo se hacen alternados, sin descanso entre ellos (A1, A2…).</p>
              </>
            )}
            {method !== '' && <p className="muted small-text" style={{ margin: '6px 0 0' }}>{METHOD_HELP[method]}</p>}
          </div>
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
        <ExercisePicker title="Variantes" exercises={exercises} exclude={[exId]} initial={variants}
          confirmLabel={n => 'Listo (' + n + ')'} onCancel={() => setPicking(false)} onCreate={onCreateExercise}
          onDone={ids => { setVariants(ids); setPicking(false) }} />
      )}
      {how && <HowTo name={ex?.name ?? ''} onClose={() => setHow(false)} />}
      {swapping && (
        <ExercisePicker title="Cambiar ejercicio" exercises={exercises} exclude={[exId]} single
          confirmLabel={n => (n > 0 ? 'Elegir este' : 'Elige uno')} onCancel={() => setSwapping(false)} onCreate={onCreateExercise}
          onDone={ids => { if (ids[0]) { setExId(ids[0]); setVariants(v => v.filter(x => x !== ids[0])) } setSwapping(false) }} />
      )}
      {discard && (
        <ConfirmDialog
          ask={{ title: '¿Descartar los cambios?', text: 'Has cambiado este ejercicio y no lo has guardado.', confirmLabel: 'Descartar', cancelLabel: 'Seguir editando', danger: true, run: async () => onCancel() }}
          onConfirm={() => { setDiscard(false); onCancel() }} onCancel={() => setDiscard(false)} />
      )}
    </div>
  )
}
