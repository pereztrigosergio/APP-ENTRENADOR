import { Fragment, useEffect, useRef, useState } from 'react'
import { useBackNav } from '../lib/useBackNav'
import { showToast } from '../components/toast'
import { deleteSetLog, loadLast, loadSetLogs, myCatalog, saveSetLogs, upsertLog, type CatalogEx } from '../lib/api'
import { cacheGet, cacheSet, clearDraft, enqueue, getPending, readDraft, syncSession, writeDraft, type Pending } from '../lib/offline'
import ExerciseChooser from '../components/ExerciseChooser'
import HowTo from '../components/HowTo'
import ItemBoundary from '../components/ItemBoundary'
import TimerOverlay from '../components/TimerOverlay'
import { blockLetters, describePauta, METHOD_HELP, METHOD_NAME, parseNote, repsKind, restSeconds, supersetLabels, workSeconds } from '../lib/methods'
import {
  buildSetRows, describeLast, FEELINGS, firstNumber, groupLabel, fromUi, toUi, todayIso,
  type LastMap, type ProgSession, type SessionLog, type UiRow
} from '../lib/helpers'

type Row = UiRow & { id?: string }


const Check = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
)
const Chevron = ({ up }: { up: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
)

export default function SessionScreen({ session, log: initialLog, onBack, preview = false }: { session: ProgSession; log: SessionLog | null; onBack: () => void; preview?: boolean }) {
  const [log, setLog] = useState<SessionLog | null>(initialLog)
  const [rows, setRows] = useState<Row[] | null>(null)
  const [last, setLast] = useState<LastMap>({})
  const [catalog, setCatalog] = useState<CatalogEx[]>(() => (preview ? [] : cacheGet<CatalogEx[]>('catalog') ?? []))
  const [chooser, setChooser] = useState<string | null>(null)
  const [how, setHow] = useState<string | null>(null)
  const [timer, setTimer] = useState<{ itemId: string; name: string; work: number; rest: number; sets: number[] } | null>(null)
  const deleted = useRef<string[]>([])
  const warned = useRef(false)
  const [openIds, setOpenIds] = useState<string[]>([])
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [feeling, setFeeling] = useState<number | null>(initialLog?.feeling ?? null)
  const [feelingNote, setFeelingNote] = useState(initialLog?.feeling_note ?? '')

  useBackNav(() => { void goBack() })
  const fail = (e: unknown) => setMsg({ kind: 'error', text: (e as Error).message })
  const toRows = (saved: Awaited<ReturnType<typeof loadSetLogs>>): Row[] => saved.map(x => ({ ...toUi(x), id: x.id }))

  useEffect(() => {
    if (preview) return
    myCatalog().then(c => { setCatalog(c); cacheSet('catalog', c) }).catch(() => undefined)
  }, [])

  useEffect(() => {
    const ids = Array.from(new Set(session.items.flatMap(i => [i.exercise_id, ...i.variants.map(v => v.exercise_id)])))
    const pend = getPending(session.id)
    const draft = pend ? null : readDraft<Row>(initialLog?.id ?? 'local-' + session.id)
    const show = (r: Row[], text?: string) => {
      setRows(r)
      const firstPending = session.items.find(i => r.some(x => x.item_id === i.id && !x.done))
      setOpenIds([(firstPending ?? session.items[0])?.id].filter((x): x is string => !!x))
      if (text) setMsg({ kind: 'info', text })
    }
    if (preview) return show([])
    loadLast(ids, initialLog?.id.startsWith('local-') ? undefined : initialLog?.id).then(setLast).catch(() => undefined)
    if (pend) return show(pend.rows.map(r => ({ ...toUi(r), id: r.id })), 'Este entrenamiento está guardado en el móvil y se enviará solo cuando haya conexión.')
    if (draft) return show(draft, 'Hemos recuperado tus series guardadas en el móvil.')
    if (!initialLog || initialLog.id.startsWith('local-')) return show([])
    loadSetLogs(initialLog.id).then(saved => show(toRows(saved))).catch(fail)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id])

  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  useEffect(() => { if (!preview && log && rows && rows.length > 0) writeDraft(log.id, rows) }, [log, rows, preview])

  const leave = () => { if (log) clearDraft(log.id); onBack() }

  async function start() {
    if (preview) { setRows(buildSetRows(session.items).map(r => toUi(r) as Row)); setMsg({ kind: 'info', text: 'Vista previa: así empieza el cliente. Nada de lo que hagas aquí se guarda.' }); return }
    setBusy(true); setMsg(null)
    try {
      // si la sesión ya tiene series guardadas, se enseñan tal cual: no se toca ni la fecha ni los datos
      if (log && !log.id.startsWith('local-')) {
        const existing = await loadSetLogs(log.id)
        if (existing.length > 0) { setRows(toRows(existing)); return }
      }
      const redate = !log || (log.status !== 'done' && log.scheduled_date !== todayIso())
      const l = redate ? await upsertLog(session.id, { scheduled_date: todayIso() }) : log as SessionLog
      setLog(l)
      await saveSetLogs(l.id, buildSetRows(session.items))
      setRows(toRows(await loadSetLogs(l.id)))
    } catch (e) {
      // si hay internet, se dice el motivo real; se entrena igualmente y se envía después
      if (navigator.onLine) setMsg({ kind: 'error', text: 'No se ha podido guardar en el servidor (' + (e as Error).message + '). Puedes entrenar igual: se guardará en el móvil.' })
      setLog(l0 => l0 ? (l0.status === 'done' ? l0 : { ...l0, scheduled_date: todayIso() }) : { id: 'local-' + session.id, session_id: session.id, scheduled_date: todayIso(), status: 'planned', feeling: null, feeling_note: null })
      setRows(buildSetRows(session.items).map(r => toUi(r) as Row))
    } finally { setBusy(false) }
  }

  /** Guarda en el servidor; si no se puede, lo deja en el móvil para enviarlo solo más tarde. Nunca falla. */
  async function commit(finished: boolean): Promise<'synced' | 'queued'> {
    if (preview || !log || !rows) return 'synced'
    const p: Pending = {
      sessionId: session.id, scheduled_date: log.scheduled_date, rows: rows.map(fromUi).map(r => (r.done ? r : { ...r, reps_done: null, weight_done: null })), deleted: deleted.current,
      done: finished, wasDone: log.status === 'done', feeling, feeling_note: feelingNote.trim() || null,
      completed_at: finished && log.status !== 'done' ? new Date().toISOString() : null
    }
    try {
      const l = await syncSession(p)
      clearDraft(log.id); clearDraft(l.id); clearDraft('local-' + session.id)
      deleted.current = []
      return 'synced'
    } catch {
      enqueue(p)
      return 'queued'
    }
  }

  async function goBack() {
    if (log && rows && rows.length > 0) {
      setBusy(true)
      const r = await commit(false)
      setBusy(false)
      if (r === 'queued') showToast('Sin conexión: progreso guardado en el móvil')
    }
    leave()
  }

  async function finish() {
    if (!log || !rows) return
    if (feeling === null) return setMsg({ kind: 'error', text: 'Elige cómo te has sentido' })
    const needsKg = (itemId: string) => { const l = parseNote(session.items.find(i => i.id === itemId)?.note ?? null).load; return l === 'kg' || l === 'bwplus' }
    const missing = rows.filter(r => r.done && r.weightStr.trim() === '' && needsKg(r.item_id) && repsKind(r.prescribed_reps ?? '') === 'reps').length
    if (missing > 0 && !warned.current) {
      warned.current = true
      return setMsg({ kind: 'info', text: 'Hay ' + missing + (missing === 1 ? ' serie hecha sin kilos' : ' series hechas sin kilos') + '. Ponlos si quieres que tu entrenador los vea; si no hace falta (peso corporal), pulsa Terminar otra vez.' })
    }
    setBusy(true); setMsg(null)
    const r = await commit(true)
    setBusy(false)
    showToast(r === 'synced' ? 'Entrenamiento guardado ✓' : 'Guardado en el móvil. Se enviará solo cuando haya conexión.')
    leave()
  }

  const update = (r: Row, patch: Partial<Row>) => setRows(rows => rows && rows.map(x => (x === r ? { ...x, ...patch } : x)))

  const chooseExercise = (itemId: string, exerciseId: string) =>
    setRows(rows => rows && rows.map(x => (x.item_id === itemId ? { ...x, exercise_id: exerciseId } : x)))

  /** Al cambiar un valor, las series siguientes que aún no están hechas y llevaban el mismo valor lo heredan. */
  function editValue(r: Row, field: 'repsStr' | 'weightStr', value: string) {
    setRows(rows => rows && rows.map(x => {
      if (x === r) {
        // escribir repeticiones o kilos marca la serie como hecha; si se borran las dos, se desmarca
        const reps = field === 'repsStr' ? value : x.repsStr
        const kg = field === 'weightStr' ? value : x.weightStr
        return { ...x, [field]: value, done: reps.trim() !== '' || kg.trim() !== '' }
      }
      if (x.item_id === r.item_id && x.set_number > r.set_number && !x.done && x[field] === r[field]) return { ...x, [field]: value }
      return x
    }))
  }

  function useLast(r: Row) {
    const l = last[r.exercise_id]?.[r.set_number]
    if (!l || l.reps === null) return
    setRows(rows => rows && rows.map(x => (x === r ? { ...x, repsStr: String(l.reps), weightStr: l.weight === null ? '' : String(l.weight), done: true } : x)))
  }

  /** Marca o desmarca una serie; al terminar todas las de un ejercicio se abre el siguiente (el anterior sigue abierto). */
  function completeSet(itemId: string, setNumber: number, secs: number) {
    const item = session.items.find(i => i.id === itemId)
    const load = parseNote(item?.note ?? null).load
    setRows(rs => rs && rs.map(x => (x.item_id === itemId && x.set_number === setNumber && !x.done
      ? { ...x, done: true, repsStr: String(secs), weightStr: x.weightStr.trim() !== '' || (load !== 'kg' && load !== 'bwplus') ? x.weightStr : x.prescribed_weight !== null ? String(x.prescribed_weight) : '' }
      : x)))
  }

  function toggleDone(r: Row) {
    if (r.done) update(r, { done: false })
    else {
      // al marcar una serie vacía se rellena con lo programado (o con lo de la última vez), para que siempre haya kilos
      const l = last[r.exercise_id]?.[r.set_number]
      const n = r.prescribed_reps ? firstNumber(r.prescribed_reps) : NaN
      const repsStr = r.repsStr.trim() !== '' ? r.repsStr : Number.isFinite(n) ? String(n) : l && l.reps !== null ? String(l.reps) : ''
      const load = parseNote(session.items.find(i => i.id === r.item_id)?.note ?? null).load
      const weightStr = r.weightStr.trim() !== '' || (load !== 'kg' && load !== 'bwplus') ? r.weightStr : r.prescribed_weight !== null ? String(r.prescribed_weight) : l && l.weight !== null ? String(l.weight) : ''
      update(r, { done: true, repsStr, weightStr })
    }
    if (r.done || !rows) return
    const left = rows.filter(x => x.item_id === r.item_id && x !== r && !x.done).length
    if (left > 0) return
    const i = session.items.findIndex(x => x.id === r.item_id)
    const next = session.items[i + 1]
    if (next) setOpenIds(ids => (ids.includes(next.id) ? ids : [...ids, next.id]))
  }

  /** La serie nueva sale con los kilos y repeticiones que ya tiene escritos la última serie. */
  function addExtra(itemId: string) {
    setRows(rows => {
      if (!rows) return rows
      const lastRow = rows.filter(x => x.item_id === itemId).slice(-1)[0]
      const extra: Row = {
        ...toUi({ item_id: itemId, exercise_id: lastRow.exercise_id, set_number: lastRow.set_number + 1, prescribed_reps: null, prescribed_weight: null, reps_done: null, weight_done: null, done: false }),
        repsStr: lastRow.repsStr, weightStr: lastRow.weightStr
      }
      const idx = rows.lastIndexOf(lastRow)
      return [...rows.slice(0, idx + 1), extra, ...rows.slice(idx + 1)]
    })
  }

  async function removeExtra(r: Row) {
    if (r.id && !preview) { try { await deleteSetLog(r.id) } catch { deleted.current.push(r.id) } }
    setRows(rows => rows && rows.filter(x => x !== r))
  }

  const isDone = log?.status === 'done'
  const started = rows !== null && rows.length > 0

  const bLetters = blockLetters(session.items)
  const blockHead = (idx: number) => {
    const m = parseNote(session.items[idx].note)
    const prev = idx > 0 ? parseNote(session.items[idx - 1].note).block : null
    if (!m.block || m.block === prev) return null
    return <p className="blockhead client">Bloque {bLetters.get(m.block)}{m.blockTitle ? ' · ' + m.blockTitle : ''} · {describePauta(session.items[idx])}</p>
  }

  return (
    <div className="sv">
      <div className="sv-inner">
        {timer && <TimerOverlay title={timer.name} work={timer.work} rest={timer.rest} rounds={timer.sets.length}
          onWorkDone={k => completeSet(timer.itemId, timer.sets[k], timer.work)} onClose={() => setTimer(null)} />}
        {how && <HowTo name={how} onClose={() => setHow(null)} />}
        {chooser && <ExerciseChooser list={catalog} current={rows?.find(r => r.item_id === chooser)?.exercise_id ?? ''}
          onPick={id => { chooseExercise(chooser, id); setChooser(null) }} onCancel={() => setChooser(null)} />}
        {!online && <p className="offlinebar" role="status">Sin conexión · tus series se guardan en el móvil y se envían solos cuando vuelva la señal.</p>}
        <div className="sv-top">
          <button className="backbtn" aria-label="Volver a Entrenos" disabled={busy} onClick={goBack}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            <span>Entrenos</span>
          </button>
          <h1>{session.title}</h1>
          {started && !finishing ? <button className="textbtn" onClick={() => setFinishing(true)}>{isDone ? 'Sensaciones' : 'Terminar'}</button> : <span />}
        </div>

        {started && !finishing && (
          <div className="prog" role="progressbar" aria-valuemin={0} aria-valuemax={rows!.length} aria-valuenow={rows!.filter(x => x.done).length}>
            <span style={{ width: (rows!.length ? (rows!.filter(x => x.done).length / rows!.length) * 100 : 0) + '%' }} />
            <small>{rows!.filter(x => x.done).length}/{rows!.length} series</small>
          </div>
        )}
        {isDone && started && !finishing && <p className="msg info" style={{ margin: 16 }}>Sesión terminada. Puedes corregir repeticiones y kilos; se guarda al volver.</p>}
        {msg && <p className={'msg ' + msg.kind} style={{ margin: 16 }} role={msg.kind === 'error' ? 'alert' : undefined}>{msg.text}</p>}

        {rows !== null && !started && (
          <div className="ex-info" style={{ paddingTop: 16 }}>
            {session.items.map((i, idx) => (
              <Fragment key={i.id}>
                {blockHead(idx)}
                <div className="srow" style={{ margin: 0, padding: 0, minHeight: 56 }}>
                  <div>
                    <div className="ex-name">{i.exercise_name}</div>
                    <div className="ex-meta">{i.sets} × {i.reps}{i.weight_kg !== null ? ' · ' + i.weight_kg + ' kg' : ''}</div>
                  </div>
                </div>
              </Fragment>
            ))}
            <button className="btn btn-main" style={{ height: 48 }} disabled={busy} onClick={start}>Empezar entrenamiento</button>
          </div>
        )}

        {started && !finishing && session.items.map((item, idx) => {
          const itemRows = rows!.filter(r => r.item_id === item.id)
          const chosen = itemRows[0]?.exercise_id ?? item.exercise_id
          const options = [{ exercise_id: item.exercise_id, name: item.exercise_name }, ...item.variants]
          const cx = catalog.find(c => c.id === chosen)
          const name = options.find(o => o.exercise_id === chosen)?.name ?? cx?.name ?? item.exercise_name
          const group = cx?.muscle_group ? groupLabel(cx.muscle_group) : ''
          const isOpen = openIds.includes(item.id)
          const doneCount = itemRows.filter(r => r.done).length
          const pauta = describePauta(item)
          const meta = parseNote(item.note)
          const kind = repsKind(item.reps)
          const timed = kind !== 'reps'
          const ssl = supersetLabels(session.items).get(item.id)
          const showKg = meta.load === 'kg' || meta.load === 'bwplus'
          return (
            <Fragment key={item.id}>
            {blockHead(idx)}
            <ItemBoundary name={name}>
            <section className="ex">
              <button className="ex-head" aria-expanded={isOpen} onClick={() => setOpenIds(ids => (ids.includes(item.id) ? ids.filter(x => x !== item.id) : [...ids, item.id]))}>
                <span>
                  <span className="ex-name">{ssl ? ssl + ' · ' : ''}{name}</span>
                  {group && <span className="exgroup">{group}</span>}
                  <span className="ex-meta">{isOpen ? 'Pauta ' + pauta : doneCount + '/' + itemRows.length + ' series · ' + pauta}</span>
                </span>
                <Chevron up={isOpen} />
              </button>
              {isOpen && (
                <div className="ex-body">
                  <div className="ex-info">
                    {item.variants.length > 0 && (
                      <div className="vbar" role="group" aria-label="Variante">
                        {options.map(o => (
                          <button type="button" key={o.exercise_id} aria-pressed={chosen === o.exercise_id} onClick={() => chooseExercise(item.id, o.exercise_id)}>{o.name}</button>
                        ))}
                      </div>
                    )}
                    <button type="button" className="swapbtn" onClick={() => setHow(name)}>Ver cómo se hace</button>
                    {catalog.length > 0 && <button type="button" className="swapbtn" onClick={() => setChooser(item.id)}>¿Has hecho otro ejercicio? Elígelo de la lista</button>}
                    {chosen !== item.exercise_id && (
                      <div className="nota"><b>Cambiado · </b>Programado: {item.exercise_name}. Has hecho: {name}.{' '}
                        <button type="button" className="link" style={{ margin: 0 }} onClick={() => chooseExercise(item.id, item.exercise_id)}>Volver al programado</button>
                      </div>
                    )}
                    {ssl && <div className="nota"><b>Superserie {ssl[0]} · </b>haz {ssl} y los demás ejercicios {ssl[0]} seguidos, alternando, sin descanso entre ellos; descansa al acabar el grupo.</div>}
                    {meta.method !== '' && <div className="nota"><b>{METHOD_NAME[meta.method]} · </b>{METHOD_HELP[meta.method]}</div>}
                    {meta.text && <div className="nota"><b>Nota de tu entrenador · </b>{meta.text}</div>}
                    {timed && (
                      <button type="button" className="swapbtn" disabled={itemRows.every(r => r.done)} onClick={() => {
                        const pending = itemRows.filter(r => !r.done).map(r => r.set_number)
                        setTimer({ itemId: item.id, name, work: workSeconds(item.reps) ?? 30, rest: restSeconds(item.reps), sets: kind === 'interval' ? pending : pending.slice(0, 1) })
                      }}>Cronómetro ({kind === 'interval' ? 'intervalos' : 'una serie'})</button>
                    )}
                  </div>
                  <div className="sets-head"><span>SERIE</span><span>ÚLTIMA VEZ</span><span>{timed ? 'SEG' : 'REPS'}</span><span>{meta.load === 'bwplus' ? '+KG' : 'KG'}</span><span /></div>
                  {itemRows.map(r => (
                    <div className={'set' + (r.done ? ' done' : '')} key={r.set_number}>
                      <span className="setn">{r.set_number}</span>
                      {r.prescribed_reps === null
                        ? <button className="rmbtn" aria-label={'Quitar serie ' + r.set_number} onClick={() => removeExtra(r)}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                          </button>
                        : (last[r.exercise_id]?.[r.set_number]
                          ? <button className="lastbtn" aria-label={'Copiar la última vez: ' + describeLast(last[r.exercise_id]?.[r.set_number], timed)} onClick={() => useLast(r)}>{describeLast(last[r.exercise_id]?.[r.set_number], timed)}</button>
                          : <span className="last">—</span>)}
                      <input inputMode="numeric" aria-label={'Repeticiones serie ' + r.set_number} value={r.repsStr} onChange={e => editValue(r, 'repsStr', e.target.value)} />
                      {showKg
                        ? <input inputMode="decimal" aria-label={'Kilos serie ' + r.set_number} value={r.weightStr} onChange={e => editValue(r, 'weightStr', e.target.value)} />
                        : <span className="last">{meta.load === 'band' ? 'goma' : 'cuerpo'}</span>}
                      <button className="chk" aria-pressed={r.done} aria-label={'Confirmar serie ' + r.set_number} onClick={() => toggleDone(r)}><Check /></button>
                    </div>
                  ))}
                  <p className="hintline">Toca ✓ para confirmar la serie. Si cambias un valor, las series siguientes lo heredan. Toca «Última vez» para copiar lo que hiciste.</p>
                  <button className="addset" onClick={() => addExtra(item.id)}>+ Añadir serie</button>
                </div>
              )}
            </section>
            </ItemBoundary>
            </Fragment>
          )
        })}

        {started && finishing && (
          <section className="ex-info" style={{ paddingTop: 16 }}>
            <p className="ex-name" style={{ color: 'var(--ink)' }}>¿Cómo te has sentido?</p>
            <div className="faces">
              {FEELINGS.map(([n, face, label]) => (
                <button type="button" key={n} aria-pressed={feeling === n} onClick={() => setFeeling(n)}>
                  <span className="face">{face}</span><span className="small-text">{label}</span>
                </button>
              ))}
            </div>
            <label>Comentario (opcional)
              <textarea rows={3} maxLength={500} value={feelingNote} onChange={e => setFeelingNote(e.target.value)} />
            </label>
            <div className="actions end">
              <button className="btn" onClick={() => setFinishing(false)}>Volver</button>
              <button className="btn btn-main" disabled={busy} onClick={finish}>Guardar y terminar</button>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
