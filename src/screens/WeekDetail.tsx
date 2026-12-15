import { useRef, useState } from 'react'
import {
  addSession, copyWeek, createExercise, deleteItem, deleteSession, deleteWeek, duplicateSession, renameSession,
  reorderItems, saveItem, setWeekVisible, updateExercise, updateItemFields, saveTemplate, applyTemplate, reorderSessions } from '../lib/api'
import {
  describeItem, formatSets, groupLabel, initialPrescription, parseReps, plannedVolume, shiftWeek, weekEnd, weekLabel, todayIso,
  type Exercise, type Item, type Session, type Week
} from '../lib/helpers'
import { useBackNav } from '../lib/useBackNav'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import TopBar from '../components/TopBar'
import { showToast } from '../components/toast'
import InlineField from '../components/InlineField'
import ExercisePicker from './ExercisePicker'
import ItemEditor from './ItemEditor'
import TemplatePicker from '../components/TemplatePicker'
import { VolumeBars } from './VolumePanel'

type Props = {
  client: { id: string; name: string }
  week: Week
  weeks: Week[]
  exercises: Exercise[]
  monthLabel: string
  onBack: () => void
  reload: () => Promise<void>
  setExercises: React.Dispatch<React.SetStateAction<Exercise[]>>
}

const Chevron = ({ up }: { up: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
)
const Grip = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14" /></svg>
)

export default function WeekDetail({ client, week, weeks, exercises, monthLabel, onBack, reload, setExercises }: Props) {
  const [tplOpen, setTplOpen] = useState(false)
  const [editing, setEditing] = useState<{ item: Item; sessionId: string } | null>(null)
  const [picking, setPicking] = useState<string | null>(null)
  const [closed, setClosed] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [drag, setDrag] = useState<{ sessionId: string; from: number; to: number } | null>(null)
  const rows = useRef<Record<string, HTMLDivElement | null>>({})
  useBackNav(onBack)

  async function act<T>(fn: () => Promise<T>) {
    setError(null)
    try { await fn(); await reload() } catch (e) { setError((e as Error).message) }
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

  const nameOf = (id: string) => exercises.find(x => x.id === id)?.name ?? '—'
  const groupOf = (id: string) => { const g = exercises.find(x => x.id === id)?.muscle_group; return g ? groupLabel(g) : '' }

  async function moveSession(n: number, d: -1 | 1) {
    const ids = week.program_sessions.map(x => x.id)
    const j = n + d
    if (j < 0 || j >= ids.length) return
    const moved = ids[n]
    ;[ids[n], ids[j]] = [ids[j], ids[n]]
    await act(() => reorderSessions(ids))
    requestAnimationFrame(() => document.getElementById('s-' + moved)?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
  }
  const setsOf = (s: Session) => s.program_items.reduce((a, i) => a + i.sets, 0)
  const totalSets = week.program_sessions.reduce((a, s) => a + setsOf(s), 0)
  const end = weekEnd(week.starts_on)
  const now = todayIso() >= week.starts_on && todayIso() <= end
  const prevWeek = weeks.find(w => w.starts_on === shiftWeek(week.starts_on, -1).start) ?? null
  const pickSession = week.program_sessions.find(s => s.id === picking) ?? null

  async function addItems(s: Session, ids: string[]) {
    setPicking(null)
    await act(async () => {
      let pos = s.program_items[s.program_items.length - 1]?.position ?? 0
      for (const id of ids) {
        pos += 1
        const remembered = (exercises.find(x => x.id === id)?.default_variants ?? []).filter(v => v !== id && exercises.some(y => y.id === v))
        const base = initialPrescription(id, weeks, exercises.find(x => x.id === id))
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
      showToast('Guardado ✓')
    })
  }

  // ---- Arrastrar ejercicios desde las tres rayitas ----
  function startDrag(e: React.PointerEvent<HTMLButtonElement>, s: Session, index: number) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ sessionId: s.id, from: index, to: index })
  }
  function moveDrag(e: React.PointerEvent<HTMLButtonElement>, s: Session) {
    if (!drag || drag.sessionId !== s.id) return
    let to = 0
    s.program_items.forEach((it, j) => {
      if (j === drag.from) return
      const r = rows.current[it.id]?.getBoundingClientRect()
      if (r && r.top + r.height / 2 < e.clientY) to++
    })
    if (to !== drag.to) setDrag({ ...drag, to })
    if (e.clientY < 90) window.scrollBy(0, -14)
    else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14)
  }
  function endDrag(s: Session) {
    const d = drag
    setDrag(null)
    if (!d || d.from === d.to) return
    const ids = s.program_items.map(i => i.id)
    const [moved] = ids.splice(d.from, 1)
    ids.splice(d.to, 0, moved)
    void act(() => reorderItems(ids))
  }
  function keyMove(e: React.KeyboardEvent, s: Session, index: number) {
    const dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
    const j = index + dir
    if (!dir || j < 0 || j >= s.program_items.length) return
    e.preventDefault()
    const ids = s.program_items.map(i => i.id)
    ;[ids[index], ids[j]] = [ids[j], ids[index]]
    void act(() => reorderItems(ids))
  }

  function askCopy(n: number) {
    const dates = Array.from({ length: n }, (_, k) => { const t = shiftWeek(week.starts_on, k + 1); return weekLabel(t.start, t.end) })
    setAsk({
      title: '¿Repetir esta semana?',
      text: 'Se crearán ' + n + (n === 1 ? ' semana' : ' semanas') + ' en borrador: ' + dates.join(', ') + '. Las que ya existan no se tocan.',
      confirmLabel: 'Repetir',
      run: async () => {
        const c = await copyWeek(week.id, n)
        setInfo(c === 0 ? 'Esas semanas ya estaban programadas.' : 'Creadas ' + c + (c === 1 ? ' semana' : ' semanas') + ' en borrador.')
      }
    })
  }

  return (
    <>
      <TopBar back={monthLabel} onBack={onBack} />
      <p className="eyebrow">{client.name.toUpperCase()} · PROGRAMA · {monthLabel.toUpperCase()}</p>
      <h2 className="weektitle">{weekLabel(week.starts_on, end)}</h2>
      <p className="muted small-text" style={{ margin: '0 0 12px' }}>
        {now ? 'Esta semana · ' : ''}{week.program_sessions.length} {week.program_sessions.length === 1 ? 'sesión' : 'sesiones'} · {formatSets(totalSets)} series
      </p>

      {!week.visible && <p className="draftbar">BORRADOR · el cliente todavía no ve esta semana</p>}

      <div className="actions wrap">
        <button className={'btn ' + (week.visible ? 'vis-on' : '')} onClick={() => act(() => setWeekVisible(week.id, !week.visible))}>
          {week.visible ? 'Visible para el cliente ✓' : 'Borrador · Mostrar al cliente'}
        </button>
      </div>
      <p className="hint" style={{ marginTop: 6 }}>El cliente elige el día de cada sesión dentro de esta semana.</p>

      <p className="sec-title">REPETIR ESTA SEMANA EN LAS PRÓXIMAS</p>
      <div className="repeat">
        {[1, 2, 3, 4].map(n => <button key={n} onClick={() => askCopy(n)}>+{n}</button>)}
      </div>
      {info && <p className="msg info" role="status" style={{ marginTop: 8 }}>{info}</p>}
      {error && <p className="msg error" role="alert" style={{ marginTop: 8 }}>{error}</p>}

      {prevWeek && (
        <details className="prev">
          <summary>Ver la semana anterior ({weekLabel(prevWeek.starts_on, weekEnd(prevWeek.starts_on))})</summary>
          {prevWeek.program_sessions.map(s => (
            <div key={s.id} className="prev-session">
              <p className="card-main">{s.title}</p>
              {s.program_items.map(i => <p key={i.id} className="small-text">{nameOf(i.exercise_id)} · {describeItem(i)}</p>)}
            </div>
          ))}
        </details>
      )}

      <details className="prev" open>
        <summary>Volumen programado de la semana · {formatSets(totalSets)} series</summary>
        <VolumeBars rows={plannedVolume(week.program_sessions, exercises)} error={null}
          note="Series programadas: 1 para el grupo principal de cada ejercicio y 0,5 para cada secundario. Los kilos son series × repeticiones × peso." />
      </details>

      {week.program_sessions.map((s, sn) => {
        const isClosed = closed.includes(s.id)
        return (
          <section className="pcard" key={s.id} id={'s-' + s.id}>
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
              {week.program_sessions.length > 1 && (
                <>
                  <button className="iconbtn" aria-label="Subir sesión" disabled={sn === 0} onClick={() => void moveSession(sn, -1)}>▲</button>
                  <button className="iconbtn" aria-label="Bajar sesión" disabled={sn === week.program_sessions.length - 1} onClick={() => void moveSession(sn, 1)}>▼</button>
                </>
              )}
              <button className="iconbtn" aria-label={isClosed ? 'Desplegar sesión' : 'Plegar sesión'} aria-expanded={!isClosed}
                onClick={() => setClosed(c => (c.includes(s.id) ? c.filter(x => x !== s.id) : [...c, s.id]))}><Chevron up={!isClosed} /></button>
            </div>
            {s.program_items.length > 0 && (
              <p className="muted small-text" style={{ margin: '0 14px 8px' }}>
                {setsOf(s)} series · {plannedVolume([s], exercises).slice(0, 3).map(r => groupLabel(r.muscle_group) + ' ' + formatSets(r.sets_done)).join(' · ')}
              </p>
            )}
            {!isClosed && (
              <>
                {s.program_items.map((i, n) => {
                  const hints = [i.note ? 'nota' : '', i.item_variants.length > 0 ? i.item_variants.length + (i.item_variants.length === 1 ? ' variante' : ' variantes') : ''].filter(Boolean).join(' · ')
                  const dragging = drag?.sessionId === s.id
                  const cls = 'prow2' + (dragging && drag.from === n ? ' dragging' : '') + (dragging && drag.to === n && drag.to < drag.from ? ' drop-top' : '') + (dragging && drag.to === n && drag.to > drag.from ? ' drop-bottom' : '')
                  return (
                    <div className={cls} key={i.id} ref={el => { rows.current[i.id] = el }}>
                      <div className="prow2-top">
                        <button className="prow2-name" onClick={() => setEditing({ item: i, sessionId: s.id })}>
                          <span className="pnum">{n + 1}</span>
                          <span className="pmain">
                            <b>{nameOf(i.exercise_id)}</b>
                            {groupOf(i.exercise_id) && <small className="exgroup">{groupOf(i.exercise_id)}</small>}
                            {hints && <small className="hint-warm">{hints}</small>}
                          </span>
                        </button>
                        {s.program_items.length > 1 && (
                          <button className="handle" aria-label={'Mover ' + nameOf(i.exercise_id) + '. Arrastra o usa las flechas arriba y abajo'}
                            onPointerDown={e => startDrag(e, s, n)} onPointerMove={e => moveDrag(e, s)}
                            onPointerUp={() => endDrag(s)} onPointerCancel={() => setDrag(null)} onKeyDown={e => keyMove(e, s, n)}><Grip /></button>
                        )}
                      </div>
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
                    <button className="small" onClick={() => act(async () => { await duplicateSession(s.id); showToast('Sesión duplicada ✓') })}>Duplicar sesión</button>
                    <button className="small" onClick={() => act(async () => { await saveTemplate(s.id); showToast('Plantilla guardada ✓') })}>Guardar como plantilla</button>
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
      <button className="btn" style={{ width: '100%', marginTop: 8 }} onClick={() => setTplOpen(true)}>+ Sesión desde plantilla</button>

      <button className="link" onClick={() => setAsk({
        title: '¿Borrar esta semana?',
        text: 'Se borrarán todas sus sesiones y ejercicios (' + weekLabel(week.starts_on, end) + ').',
        confirmLabel: 'Borrar semana', danger: true, run: () => deleteWeek(week.id)
      })}>Borrar esta semana</button>

      {pickSession && (
        <ExercisePicker title="Añadir ejercicio" exercises={exercises} confirmLabel={n => 'Añadir (' + n + ')'}
          onCancel={() => setPicking(null)} onCreate={createEx} onDone={ids => void addItems(pickSession, ids)} />
      )}
      {editing && (
        <ItemEditor item={editing.item} exercises={exercises} context={client.name.toUpperCase() + ' · ' + weekLabel(week.starts_on, end).toUpperCase()} onCreateExercise={createEx} onCancel={() => setEditing(null)}
          onRemove={() => setAsk({
            title: '¿Quitar ejercicio?',
            text: 'Se quitará «' + nameOf(editing.item.exercise_id) + '» de esta sesión.',
            confirmLabel: 'Quitar', danger: true,
            run: async () => { const id = editing.item.id; setEditing(null); await deleteItem(id) }
          })}
          onSave={async input => {
            await saveItem(editing.sessionId, editing.item.position, input, editing.item)
            const exId = editing.item.exercise_id
            const ex = exercises.find(x => x.id === exId)
            const saved = ex?.default_variants ?? []
            const same = saved.length === input.variant_ids.length && saved.every(v => input.variant_ids.includes(v))
            const patch: Parameters<typeof updateExercise>[1] = {}
            if (!same) patch.default_variants = input.variant_ids
            if (ex && (ex.default_sets !== input.sets || ex.default_reps !== input.reps)) { patch.default_sets = input.sets; patch.default_reps = input.reps }
            if (Object.keys(patch).length > 0) await updateExercise(exId, patch)
            setEditing(null)
            await reload()
            showToast('Guardado ✓')
          }} />
      )}
      {tplOpen && <TemplatePicker onCancel={() => setTplOpen(false)}
        onPick={t => { setTplOpen(false); void act(async () => { await applyTemplate(t.id, week.id); showToast('Sesión añadida ✓') }) }} />}
      {ask && <ConfirmDialog ask={ask} onConfirm={confirm} onCancel={() => setAsk(null)} />}
    </>
  )
}
