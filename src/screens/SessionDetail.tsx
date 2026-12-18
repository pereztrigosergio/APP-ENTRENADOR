import { parseNote, repsKind } from '../lib/methods'
import { useEffect, useState } from 'react'
import { clientSessionSets, listExercises, trainerEditSets, trainerSetExercise, trainerSetSessionDate, type CatalogEx, type SetEdit } from '../lib/api'
import ExerciseChooser from '../components/ExerciseChooser'
import { clearSets } from '../lib/sessionSets'
import { useBackNav } from '../lib/useBackNav'
import TopBar from '../components/TopBar'
import Loading from '../components/Loading'
import { changedItemsCount, diffLabels, FEELINGS, formatDay, formatKg, sessionDay, setLogged, setsTotals, formatSetDone, type DetailSet, type SessionRow } from '../lib/helpers'

const Chevron = ({ up }: { up: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
)

export default function SessionDetail({ row, client, onBack, onChanged }: { row: SessionRow; client: { name: string }; onBack: () => void; onChanged?: () => void }) {
  const [dateDraft, setDateDraft] = useState<string | null>(null)
  const [sets, setSets] = useState<DetailSet[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string[]>([])
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState<Record<string, { reps: string; kg: string }>>({})
  const [saving, setSaving] = useState(false)
  const [chooser, setChooser] = useState<string | null>(null)
  const [exs, setExs] = useState<CatalogEx[] | null>(null)
  const keyOf = (r: DetailSet) => r.item_id + ':' + r.set_number
  const was = (r: DetailSet) => ({ reps: r.reps_done === null ? '' : String(r.reps_done), kg: r.weight_done === null ? '' : String(r.weight_done) })
  useBackNav(onBack)

  useEffect(() => {
    clientSessionSets(row.log_id as string)
      .then(r => { setSets(r); setOpen(Array.from(new Set(r.map(x => x.item_id)))) })
      .catch(e => setError((e as Error).message))
  }, [row.log_id])

  async function openChooser(itemId: string) {
    setError(null)
    try {
      if (!exs) setExs((await listExercises()).map(x => ({ id: x.id, name: x.name, muscle_group: x.muscle_group })))
      setChooser(itemId)
    } catch (e) { setError((e as Error).message) }
  }

  async function changeExercise(itemId: string, exerciseId: string | null) {
    setError(null)
    try {
      await trainerSetExercise(row.log_id as string, itemId, exerciseId)
      clearSets(row.log_id as string)
      setSets(await clientSessionSets(row.log_id as string))
    } catch (e) { setError((e as Error).message) }
  }

  async function saveDate() {
    if (!dateDraft) return
    setError(null)
    try { await trainerSetSessionDate(row.log_id as string, dateDraft); onChanged?.() } catch (e) { setError((e as Error).message) }
  }

  function startEdit() {
    const d: Record<string, { reps: string; kg: string }> = {}
    for (const r of sets ?? []) d[keyOf(r)] = was(r)
    setDraft(d); setEditing(true); setError(null)
  }

  async function saveEdit() {
    if (!sets) return
    const changes: SetEdit[] = []
    for (const r of sets) {
      const d = draft[keyOf(r)]
      if (!d) continue
      const reps = d.reps.trim(), kg = d.kg.trim().replace(',', '.')
      if (reps !== '' && !/^\d{1,3}$/.test(reps)) return setError('Las repeticiones (o segundos) son un número entero')
      if (kg !== '' && (Number.isNaN(Number(kg)) || Number(kg) < 0 || Number(kg) > 999)) return setError('Los kilos no son válidos')
      const w = was(r)
      if (reps !== w.reps || kg !== w.kg) changes.push({ item_id: r.item_id, set_number: r.set_number, reps_done: reps, weight_done: kg })
    }
    if (changes.length === 0) return setEditing(false)
    setSaving(true); setError(null)
    try {
      await trainerEditSets(row.log_id as string, changes)
      clearSets(row.log_id as string)
      setSets(await clientSessionSets(row.log_id as string))
      setEditing(false)
    } catch (e) { setError((e as Error).message) } finally { setSaving(false) }
  }

  const k = sessionDay(row)
  const feeling = FEELINGS.find(f => f[0] === row.feeling)
  const items = sets ? Array.from(new Set(sets.map(s => s.item_id))) : []

  return (
    <div className="slide">
      <TopBar back="Progreso" onBack={onBack} />
      <p className="eyebrow">{client.name.toUpperCase()} · PROGRESO</p>
      <h1 className="brand" style={{ fontSize: '1.4rem' }}>{row.title}</h1>
      <p className="lead">{client.name}{k ? ' · ' + formatDay(k) : ''}</p>
      {error && <p className="msg error" role="alert">{error}</p>}

      {row.status === 'done' && feeling && (
        <div className="feelcard">
          <small>SENSACIÓN DEL CLIENTE</small>
          <div className="feelrow"><b>{feeling[2]}</b><span className="dots">{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= feeling[0] ? 'on' : ''} />)}</span></div>
          {row.feeling_note && <p>{row.feeling_note}</p>}
        </div>
      )}
      {row.status !== 'done' && <p className="hint">Esta sesión aún no está terminada.</p>}
      {sets === null && !error && <Loading />}
      {sets && sets.length === 0 && <p className="hint">El cliente todavía no ha empezado esta sesión.</p>}

      <div className="actions" style={{ alignItems: 'center', margin: '8px 0' }}>
        <label className="small-text">Fecha de la sesión{' '}
          <input type="date" value={dateDraft ?? sessionDay(row) ?? ''} onChange={e => setDateDraft(e.target.value)} />
        </label>
        {dateDraft && dateDraft !== sessionDay(row) && <button className="btn btn-main" onClick={() => void saveDate()}>Guardar fecha</button>}
      </div>

      {sets && sets.length > 0 && (editing
        ? <div className="actions" style={{ margin: '8px 0' }}>
            <button className="btn btn-main" disabled={saving} onClick={() => void saveEdit()}>Guardar cambios</button>
            <button className="btn" disabled={saving} onClick={() => setEditing(false)}>Cancelar</button>
          </div>
        : <button className="btn" style={{ margin: '8px 0' }} onClick={startEdit}>Editar repeticiones y kilos</button>)}

      {sets && sets.length > 0 && (
        <div className="stats3">
          <div className="stat"><small>Series</small><b>{sets.filter(setLogged).length}/{sets.length}</b></div>
          <div className="stat"><small>Volumen</small><b>{formatKg(setsTotals(sets).kg)} kg</b></div>
          <div className="stat"><small>Marcas</small><b>{new Set(sets.filter(x => x.is_pr).map(x => x.item_id)).size}</b></div>
        </div>
      )}
      {sets && changedItemsCount(sets) > 0 && (
        <p className="msg info">El cliente ha cambiado {changedItemsCount(sets) === 1 ? '1 ejercicio' : changedItemsCount(sets) + ' ejercicios'} respecto a lo programado. Verás «CAMBIADO» en cada uno.</p>
      )}
      {items.map(id => {
        const rows = sets!.filter(s => s.item_id === id)
        const head = rows[0]
        const changed = head.exercise_name.trim().toLowerCase() !== head.prescribed_exercise.trim().toLowerCase()
        const isOpen = open.includes(id)
        const done = rows.filter(setLogged).length
        const pr = rows.filter(r => r.is_pr && r.weight_done !== null).reduce((a, r) => Math.max(a, r.weight_done ?? 0), 0)
        return (
          <section className="ex" style={{ margin: '0 -20px' }} key={id}>
            <button className="ex-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? open.filter(x => x !== id) : [...open, id])}>
              <span>
                <span className="ex-name">{changed ? <><s className="orig">{head.prescribed_exercise}</s> → {head.exercise_name}</> : head.exercise_name}</span>
                <span className="ex-meta">
                  {changed ? <b className="chg">CAMBIADO · programado: {head.prescribed_exercise} · </b> : null}{done}/{rows.length} series
                  {pr > 0 && <> · <span className="pr">Marca nueva: {formatKg(pr)} kg</span></>}
                </span>
              </span>
              <Chevron up={isOpen} />
            </button>
            {isOpen && (
              <div className="ex-body">
                {parseNote(head.note).text && <div className="ex-info"><div className="nota"><b>Tu nota · </b>{parseNote(head.note).text}</div></div>}
                {editing && (
                  <div className="ex-info">
                    <button type="button" className="swapbtn" onClick={() => void openChooser(id)}>Cambiar el ejercicio que hizo</button>
                    {changed && <button type="button" className="swapbtn" onClick={() => void changeExercise(id, null)}>Volver al programado ({head.prescribed_exercise})</button>}
                  </div>
                )}
                <div className="dset dhead"><span>SERIE</span><span>PAUTA</span><span>HECHO</span></div>
                {rows.map(r => (
                  <div className="dset" key={r.set_number}>
                    <span className="setn">{r.set_number}</span>
                    <span className="last">{r.prescribed_reps === null ? 'Extra' : r.prescribed_reps + (r.prescribed_weight !== null ? ' × ' + formatKg(r.prescribed_weight) + ' kg' : '')}</span>
                    {editing ? (
                      <span className="editset">
                        <input inputMode="numeric" aria-label={'Repeticiones serie ' + r.set_number} placeholder={repsKind(r.prescribed_reps ?? '') === 'reps' ? 'reps' : 'seg'}
                          value={draft[keyOf(r)]?.reps ?? ''} onChange={e => setDraft(d => ({ ...d, [keyOf(r)]: { ...(d[keyOf(r)] ?? was(r)), reps: e.target.value } }))} />
                        {['kg', 'bwplus'].includes(parseNote(head.note).load) && (
                          <input inputMode="decimal" aria-label={'Kilos serie ' + r.set_number} placeholder="kg"
                            value={draft[keyOf(r)]?.kg ?? ''} onChange={e => setDraft(d => ({ ...d, [keyOf(r)]: { ...(d[keyOf(r)] ?? was(r)), kg: e.target.value } }))} />
                        )}
                      </span>
                    ) : setLogged(r) ? (
                      <span className="doneval">
                        {formatSetDone(r)}{' '}
                        {!r.done && <small className="muted">(sin marcar ✓)</small>}{' '}
                        {diffLabels(r).map(d => <small key={d.text} className={'diff-' + d.kind}>{d.text} </small>)}
                      </span>
                    ) : <span className="last">No hecha</span>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}
      {chooser && exs && (
        <ExerciseChooser list={exs} current={sets?.find(x => x.item_id === chooser)?.exercise_id ?? ''}
          onPick={exId => { const it = chooser; setChooser(null); void changeExercise(it, exId) }} onCancel={() => setChooser(null)} />
      )}
    </div>
  )
}
