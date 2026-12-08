import { useCallback, useEffect, useState } from 'react'
import {
  addSession, setWeekVisible, copyWeek, createExercise, createWeek, deleteItem, deleteSession, deleteWeek,
  listExercises, loadWeeks, renameSession, reorderItems, saveItem, updateExercise, updateItemFields
} from '../lib/api'
import { describeItem, formatSets, groupLabel, initialPrescription, parseReps, plannedVolume, type Exercise, type Item, type Session, type Week } from '../lib/helpers'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import ExercisePicker from './ExercisePicker'
import ItemEditor from './ItemEditor'
import InlineField from '../components/InlineField'
import { VolumeBars } from './VolumePanel'

const Chevron = ({ up }: { up: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
)

export default function ProgramScreen({ client, onBack, embedded = false }: { client: { id: string; name: string }; onBack: () => void; embedded?: boolean }) {
  const [weeks, setWeeks] = useState<Week[] | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ item: Item; sessionId: string } | null>(null)
  const [picking, setPicking] = useState<string | null>(null)
  const [ordering, setOrdering] = useState<string | null>(null)
  const [closed, setClosed] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)

  const reload = useCallback(async (pick?: string) => {
    try {
      const [w, ex] = await Promise.all([loadWeeks(client.id), listExercises()])
      setWeeks(w)
      setExercises(ex)
      setSelected(prev => {
        const want = pick ?? prev
        return w.some(x => x.id === want) ? want : (w[w.length - 1]?.id ?? null)
      })
    } catch (e) {
      setError((e as Error).message)
    }
  }, [client.id])

  useEffect(() => { void reload() }, [reload])

  async function act<T>(fn: () => Promise<T>, pick?: (r: T) => string | undefined) {
    setError(null)
    try {
      const r = await fn()
      await reload(pick?.(r))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function confirm() {
    if (!ask) return
    const current = ask
    setAsk(null)
    await act(current.run)
  }

  const createEx = async (name: string, group: string | null) => {
    const ex = await createExercise(name, group)
    setExercises(prev => [...prev, ex].sort((a, b) => a.name.localeCompare(b.name)))
    return ex
  }

  async function addItems(s: Session, ids: string[]) {
    setPicking(null)
    await act(async () => {
      let pos = s.program_items[s.program_items.length - 1]?.position ?? 0
      for (const id of ids) {
        pos += 1
        const remembered = (exercises.find(x => x.id === id)?.default_variants ?? []).filter(v => v !== id && exercises.some(y => y.id === v))
        const base = initialPrescription(id, weeks ?? [], exercises.find(x => x.id === id))
        await saveItem(s.id, pos, { exercise_id: id, sets: base.sets, reps: base.reps, weight_kg: base.weight_kg, note: null, variant_ids: remembered }, null)
      }
    })
  }

  const flash = (m: string) => { setError(m); void reload() }

  /** Cambia series, repeticiones o kilos directamente desde la fila y lo recuerda para la próxima vez. */
  function commitField(item: Item, field: 'sets' | 'reps' | 'weight', raw: string) {
    setError(null)
    const patch: { sets?: number; reps?: string; weight_kg?: number | null } = {}
    if (field === 'sets') {
      const n = Number(raw)
      if (!Number.isInteger(n) || n < 1 || n > 20) return flash('Las series deben ser un número entre 1 y 20')
      patch.sets = n
    } else if (field === 'reps') {
      const r = parseReps(raw)
      if (!r) return flash('Las repeticiones son un número (8) o un rango (8-10)')
      patch.reps = r
    } else {
      const t = raw.trim().replace(',', '.')
      if (t === '') patch.weight_kg = null
      else {
        const w = Number(t)
        if (Number.isNaN(w) || w < 0 || w > 999) return flash('Los kilos no son válidos')
        patch.weight_kg = w
      }
    }
    void act(async () => {
      await updateItemFields(item.id, patch)
      const ex = exercises.find(x => x.id === item.exercise_id)
      const sets = patch.sets ?? item.sets
      const reps = patch.reps ?? item.reps
      if (ex && (ex.default_sets !== sets || ex.default_reps !== reps)) await updateExercise(ex.id, { default_sets: sets, default_reps: reps })
    })
  }

  function move(s: Session, index: number, dir: -1 | 1) {
    const ids = s.program_items.map(i => i.id)
    const j = index + dir
    if (j < 0 || j >= ids.length) return
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    void act(() => reorderItems(ids))
  }

  if (!weeks) return error ? <p className="msg error" role="alert">{error}</p> : null

  const week = weeks.find(w => w.id === selected) ?? null
  const idx = week ? weeks.indexOf(week) : -1
  const prev = idx > 0 ? weeks[idx - 1] : null
  const nextNumber = (weeks[weeks.length - 1]?.week_number ?? 0) + 1
  const nameOf = (id: string) => exercises.find(x => x.id === id)?.name ?? '—'
  const pickSession = week?.program_sessions.find(s => s.id === picking) ?? null

  return (
    <>
      {!embedded && (
        <>
          <button className="link back" onClick={onBack}>← Clientes</button>
          <h1 className="brand">{client.name}</h1>
        </>
      )}

      <div className="weekbar">
        {weeks.map(w => (
          <button key={w.id} aria-pressed={w.id === selected} onClick={() => setSelected(w.id)}>S{w.week_number}</button>
        ))}
        <button className="add" onClick={() => act(() => createWeek(client.id, nextNumber), r => r)}>+ Semana</button>
      </div>

      {error && <p className="msg error" role="alert">{error}</p>}
      {weeks.length === 0 && <p className="hint">Este cliente aún no tiene programa. Pulsa «+ Semana» para empezar.</p>}

      {week && (
        <>
          <div className="actions wrap">
            <button className={'btn ' + (week.visible ? 'vis-on' : '')} onClick={() => act(() => setWeekVisible(week.id, !week.visible))}>
              {week.visible ? 'Visible para el cliente ✓' : 'Borrador · Mostrar al cliente'}
            </button>
            <button className="btn" onClick={() => act(() => copyWeek(week.id), r => r)}>Copiar a S{nextNumber}</button>
          </div>

          {prev && (
            <details className="prev">
              <summary>Ver semana {prev.week_number} (para programar en base a ella)</summary>
              {prev.program_sessions.map(s => (
                <div key={s.id} className="prev-session">
                  <p className="card-main">{s.title}</p>
                  {s.program_items.map(i => <p key={i.id} className="small-text">{nameOf(i.exercise_id)} · {describeItem(i)}</p>)}
                </div>
              ))}
            </details>
          )}

          <details className="prev" open>
            <summary>Volumen programado de la semana · {formatSets(week.program_sessions.reduce((a, x) => a + x.program_items.reduce((b, i) => b + i.sets, 0), 0))} series</summary>
            <VolumeBars rows={plannedVolume(week.program_sessions, exercises)} error={null}
              note="Series programadas: 1 para el grupo principal de cada ejercicio y 0,5 para cada secundario. Los kilos son series × repeticiones × peso." />
          </details>

          {week.program_sessions.map(s => {
            const isClosed = closed.includes(s.id)
            const isOrdering = ordering === s.id
            return (
              <section className="pcard" key={s.id}>
                <div className="pcard-head">
                  <input
                    key={s.id + s.title}
                    defaultValue={s.title}
                    aria-label="Nombre de la sesión"
                    onBlur={e => {
                      const t = e.target.value.trim()
                      if (t !== '' && t !== s.title) void act(() => renameSession(s.id, t))
                    }}
                  />
                  <button className="iconbtn" aria-label={isClosed ? 'Desplegar sesión' : 'Plegar sesión'} aria-expanded={!isClosed}
                    onClick={() => setClosed(c => (c.includes(s.id) ? c.filter(x => x !== s.id) : [...c, s.id]))}><Chevron up={!isClosed} /></button>
                </div>
                {s.program_items.length > 0 && (
                  <p className="muted small-text" style={{ margin: '0 14px 8px' }}>
                    {s.program_items.reduce((a, i) => a + i.sets, 0)} series · {plannedVolume([s], exercises).slice(0, 3).map(r => groupLabel(r.muscle_group) + ' ' + formatSets(r.sets_done)).join(' · ')}
                  </p>
                )}
                {isClosed && <p className="muted small-text" style={{ margin: '0 14px 12px' }}>{s.program_items.length} ejercicio{s.program_items.length === 1 ? '' : 's'}</p>}
                {!isClosed && (
                  <>
                    {s.program_items.map((i, n) => {
                      const hints = [i.note ? 'nota' : '', i.item_variants.length > 0 ? i.item_variants.length + (i.item_variants.length === 1 ? ' variante' : ' variantes') : ''].filter(Boolean).join(' · ')
                      const body = (
                        <>
                          <span className="pnum">{n + 1}</span>
                          <span className="pmain">
                            <b>{nameOf(i.exercise_id)}</b>
                            <small>{describeItem(i)}{hints && <span className="hint-warm"> · {hints}</span>}</small>
                          </span>
                        </>
                      )
                      return isOrdering ? (
                        <div className="prow" key={i.id}>
                          {body}
                          <span className="arrows">
                            <button aria-label="Subir" disabled={n === 0} onClick={() => move(s, n, -1)}>↑</button>
                            <button aria-label="Bajar" disabled={n === s.program_items.length - 1} onClick={() => move(s, n, 1)}>↓</button>
                          </span>
                        </div>
                      ) : (
                        <div className="prow2" key={i.id}>
                          <button className="prow2-name" onClick={() => setEditing({ item: i, sessionId: s.id })}>
                            <span className="pnum">{n + 1}</span>
                            <span className="pmain">
                              <b>{nameOf(i.exercise_id)}</b>
                              {hints && <small className="hint-warm">{hints}</small>}
                            </span>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                          </button>
                          <div className="ifields">
                            <InlineField label="Series" mode="numeric" value={String(i.sets)} onCommit={v => commitField(i, 'sets', v)} />
                            <InlineField label="Reps" mode="text" value={i.reps} onCommit={v => commitField(i, 'reps', v)} />
                            <InlineField label="Kg" mode="decimal" placeholder="—" value={i.weight_kg !== null ? String(i.weight_kg) : ''} onCommit={v => commitField(i, 'weight', v)} />
                          </div>
                        </div>
                      )
                    })}
                    <div className="pcard-foot">
                      <button className="btn" style={{ width: '100%' }} onClick={() => setPicking(s.id)}>+ Añadir ejercicio</button>
                      <div className="actions">
                        {s.program_items.length > 1 && <button className="small" onClick={() => setOrdering(isOrdering ? null : s.id)}>{isOrdering ? 'Listo' : 'Ordenar'}</button>}
                        <button className="small danger" onClick={() => setAsk({
                          title: '¿Borrar la sesión?',
                          text: 'Se borrará «' + s.title + '» con todos sus ejercicios.',
                          confirmLabel: 'Borrar sesión', danger: true, run: () => deleteSession(s.id)
                        })}>Borrar sesión</button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            )
          })}

          <button className="btn btn-main" style={{ width: '100%', height: 52 }} onClick={() => {
            const pos = (week.program_sessions[week.program_sessions.length - 1]?.position ?? 0) + 1
            void act(() => addSession(week.id, pos, 'Sesión ' + pos))
          }}>+ Añadir sesión</button>

          <button className="link" onClick={() => setAsk({
            title: '¿Borrar la semana ' + week.week_number + '?',
            text: 'Se borrarán todas sus sesiones y ejercicios.',
            confirmLabel: 'Borrar semana', danger: true, run: () => deleteWeek(week.id)
          })}>Borrar semana {week.week_number}</button>
        </>
      )}

      {pickSession && (
        <ExercisePicker title="Añadir ejercicio" exercises={exercises} confirmLabel={n => 'Añadir (' + n + ')'}
          onCancel={() => setPicking(null)} onCreate={createEx} onDone={ids => void addItems(pickSession, ids)} />
      )}
      {editing && (
        <ItemEditor item={editing.item} exercises={exercises} onCreateExercise={createEx} onCancel={() => setEditing(null)}
          onRemove={() => setAsk({
            title: '¿Quitar ejercicio?',
            text: 'Se quitará «' + nameOf(editing.item.exercise_id) + '» de esta sesión.',
            confirmLabel: 'Quitar', danger: true,
            run: async () => { const id = editing.item.id; setEditing(null); await deleteItem(id) }
          })}
          onSave={async input => {
            await saveItem(editing.sessionId, editing.item.position, input, editing.item)
            const exId = editing.item.exercise_id
            const saved = exercises.find(x => x.id === exId)?.default_variants ?? []
            const same = saved.length === input.variant_ids.length && saved.every(v => input.variant_ids.includes(v))
            const ex = exercises.find(x => x.id === exId)
            const patch: Parameters<typeof updateExercise>[1] = {}
            if (!same) patch.default_variants = input.variant_ids
            if (ex && (ex.default_sets !== input.sets || ex.default_reps !== input.reps)) { patch.default_sets = input.sets; patch.default_reps = input.reps }
            if (Object.keys(patch).length > 0) await updateExercise(exId, patch)
            setEditing(null)
            await reload()
          }} />
      )}
      {ask && <ConfirmDialog ask={ask} onConfirm={confirm} onCancel={() => setAsk(null)} />}
    </>
  )
}
