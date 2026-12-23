import { useCallback, useEffect, useState } from 'react'
import { clientProgramPreview, clientSessions, myLogs, myProgram, upsertLog } from '../lib/api'
import { friendlyError } from '../lib/helpers'
import { cacheGet, cacheSet, flushPending, pendingAsLog, pendingList } from '../lib/offline'
import { showToast } from '../components/toast'
import { refreshApp } from '../lib/refresh'
import { normalizeProgram } from '../lib/program'
import { usePullToRefresh } from '../lib/usePullToRefresh'
import { APP_VERSION } from '../version'
import { bucketByMonthWeek, formatDay, todayIso, weekEnd, weekLabel, type ProgSession, type ProgWeek, type SessionLog } from '../lib/helpers'
import SessionScreen from './SessionScreen'
import ClientLinks from './ClientLinks'
import Loading from '../components/Loading'

type WS = ProgSession & { starts_on: string }
type Item = { s: WS; log: SessionLog | undefined }
const Arrow = ({ left }: { left: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
)

type Preview = { clientId: string; name: string; onExit: () => void }

export default function TrainingScreen({ preview, self = false }: { preview?: Preview; self?: boolean } = {}) {
  const [sessions, setSessions] = useState<WS[] | null>(null)
  const [rawLogs, setLogs] = useState<SessionLog[]>([])
  const [pendN, setPendN] = useState(() => (preview ? 0 : pendingList().length))
  const [offline, setOffline] = useState(false)
  const pends = preview ? [] : pendingList()
  const logs: SessionLog[] = [...rawLogs.filter(l => !pends.some(p => p.sessionId === l.session_id)), ...pends.map(pendingAsLog)]
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const [open, setOpen] = useState<ProgSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const apply = (w0: ProgWeek[], l: SessionLog[]) => {
      const w = normalizeProgram(w0)
      setSessions(w.flatMap(x => x.sessions.map(sess => ({ ...sess, starts_on: x.starts_on }))))
      setLogs(l)
    }
    if (preview) {
      // Vista del entrenador: el programa y las sesiones del cliente, sin tocar nada de la copia guardada en este móvil
      try {
        const [w, rows] = await Promise.all([clientProgramPreview(preview.clientId), clientSessions(preview.clientId).catch(() => [])])
        apply(w, rows.filter(r => r.log_id && r.status !== 'new').map(r => ({ id: r.log_id as string, session_id: r.session_id, scheduled_date: r.scheduled_date, status: r.status as 'planned' | 'done', feeling: r.feeling, feeling_note: r.feeling_note })))
        setOffline(false); setError(null)
      } catch (e) { setError(friendlyError((e as Error).message)) }
      return
    }
    try {
      const [w, l] = await Promise.all([myProgram(), myLogs()])
      cacheSet('program', w); cacheSet('logs', l)
      apply(w, l); setOffline(false); setError(null)
    } catch (e) {
      const w = cacheGet<ProgWeek[]>('program')
      if (w && w.length > 0) { apply(w, cacheGet<SessionLog[]>('logs') ?? []); setOffline(true) } else setError(friendlyError((e as Error).message))
    }
  }, [preview?.clientId]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load() }, [load])
  usePullToRefresh(() => { void refreshApp() }, open === null && !preview)

  const sendNow = useCallback(async () => {
    const n = await flushPending()
    setPendN(pendingList().length)
    if (n > 0) { showToast('Entrenamientos enviados ✓'); void load() }
  }, [load])
  useEffect(() => {
    if (preview) return
    const upd = () => setPendN(pendingList().length)
    const onVis = () => { if (document.visibilityState === 'visible') void sendNow() }
    window.addEventListener('entrenos:pending', upd)
    window.addEventListener('online', sendNow)
    document.addEventListener('visibilitychange', onVis)
    void sendNow()
    const t = setInterval(() => { if (navigator.onLine && pendingList().length > 0) void sendNow() }, 30000)
    return () => { clearInterval(t); window.removeEventListener('entrenos:pending', upd); window.removeEventListener('online', sendNow); document.removeEventListener('visibilitychange', onVis) }
  }, [sendNow])

  async function setDate(s: WS, date: string) {
    setError(null)
    if (preview) return setError('Vista previa: aquí no se puede cambiar el día.')
    if (date && (date < s.starts_on || date > weekEnd(s.starts_on))) return setError('Elige un día de la semana del ' + weekLabel(s.starts_on, weekEnd(s.starts_on)))
    try {
      const log = await upsertLog(s.id, { scheduled_date: date || null })
      setLogs(prev => [...prev.filter(l => l.session_id !== s.id), log])
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (open) {
    return <SessionScreen preview={!!preview} session={open} log={logs.find(l => l.session_id === open.id) ?? null}
      onBack={() => { setOpen(null); void load() }} />
  }

  const today = todayIso()
  const items: Item[] = (sessions ?? []).map(s => ({ s, log: logs.find(l => l.session_id === s.id) }))
  const y = month.getFullYear()
  const m = month.getMonth()
  const weeks = bucketByMonthWeek(items, x => x.s.starts_on, y, m).filter(w => w.items.length > 0)
  const inMonth = weeks.flatMap(w => w.items)
  const doneN = inMonth.filter(x => x.log?.status === 'done').length
  const label = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())

  const pendingAll = items.filter(x => x.log?.status !== 'done').sort((a, b) => a.s.starts_on.localeCompare(b.s.starts_on) || a.s.position - b.s.position)
  const thisWeek = items.filter(x => today >= x.s.starts_on && today <= weekEnd(x.s.starts_on))
  const todayList = items.filter(x => x.log?.scheduled_date === today && x.log?.status !== 'done')
  const pendingWeek = thisWeek.filter(x => x.log?.status !== 'done')
  const focus = todayList[0] ?? pendingWeek[0]
  const todayCard = !sessions ? null : focus ? (
    <div className="today-card">
      <small>{todayList.length > 0 ? 'SESIÓN EN CURSO' : 'PRÓXIMA SESIÓN DE ESTA SEMANA'}</small>
      <b>{focus.s.title}</b>
      <span>{focus.s.items.length} ejercicio{focus.s.items.length === 1 ? '' : 's'}{todayList.length > 1 ? ' · hoy tienes ' + todayList.length + ' sesiones' : ''}</span>
      <button className="btn btn-main" style={{ height: 52 }} onClick={() => setOpen(focus.s)}>{focus.log?.status === 'planned' && focus.log.id ? 'Continuar' : 'Entrenar'}</button>
    </div>
  ) : thisWeek.length > 0 ? (
    <div className="today-card done"><b>Semana completada ✓</b><span>Has hecho todas las sesiones de esta semana.</span></div>
  ) : null

  const row = ({ s, log }: Item) => {
    const date = log?.scheduled_date ?? null
    const isDone = log?.status === 'done'
    const dateInput = <input type="date" aria-label={'Día de ' + s.title} value={date ?? ''} min={s.starts_on} max={weekEnd(s.starts_on)} onChange={e => setDate(s, e.target.value)} />
    return (
      <div className="srow" key={s.id}>
        <div>
          <button className="srow-title" onClick={() => setOpen(s)}>{s.title}</button>
          <div className="srow-meta">
            {s.items.length} ejercicio{s.items.length === 1 ? '' : 's'} ·{' '}
            {date === today && !isDone && <span className="today">Hoy</span>}{' '}
            <span className="datepick">{date ? formatDay(date) : 'Sin día'}{dateInput}</span>
          </div>
        </div>
        {isDone ? (
          <button className="btn" onClick={() => setOpen(s)}><span className="donetxt">Hecha · editar</span></button>
        ) : date ? (
          <button className={'btn' + (date <= today ? ' btn-main' : '')} onClick={() => setOpen(s)}>Entrenar</button>
        ) : (
          <button className="btn" onClick={() => setOpen(s)}>Entrenar</button>
        )}
      </div>
    )
  }

  return (
    <>
      {preview && (
        <div className="msg info" role="status" style={{ marginTop: 0 }}>
          <b>Vista previa de {preview.name}</b>: así ve el cliente su pantalla de entrenos. Nada de lo que toques aquí se guarda.{' '}
          <button className="small" onClick={preview.onExit}>Salir</button>
          {sessions && sessions.length > 0 && (
            <label style={{ display: 'block', marginTop: 8 }}>Ir a la semana
              <select value="" onChange={e => { if (e.target.value) { const [yy, mm] = e.target.value.split('-').map(Number); setMonth(new Date(yy, mm - 1, 1)) } }}>
                <option value="">Elegir…</option>
                {Array.from(new Set(sessions.map(x => x.starts_on))).sort().map(d => <option key={d} value={d}>{weekLabel(d, weekEnd(d))}</option>)}
              </select>
            </label>
          )}
        </div>
      )}
      <h1 className="brand">Entrenos</h1>
      <p className="muted small-text" style={{ marginTop: 0 }}>Versión {APP_VERSION} · {sessions ? new Set(sessions.map(x => x.starts_on)).size + ' semanas, ' + sessions.length + ' sesiones recibidas' : 'cargando…'} · desliza hacia abajo para actualizar</p>
      {!preview && !error && sessions && sessions.length > 0 && <button className="small" style={{ marginBottom: 8 }} onClick={() => void refreshApp()}>Actualizar (no borra nada)</button>}
      {!preview && !self && <ClientLinks onlyPending />}
      {error && <p className="msg error" role="alert">{error}</p>}
      {(error || (sessions && sessions.length === 0)) && <button className="btn btn-main" onClick={() => void refreshApp()}>Actualizar</button>}
      {sessions === null && !error && <Loading />}
      {offline && <p className="offlinebar" role="status">Sin conexión · te mostramos tu último programa guardado.</p>}
      {pendN > 0 && (
        <p className="offlinebar" role="status">
          Tienes {pendN} entrenamiento{pendN === 1 ? '' : 's'} guardado{pendN === 1 ? '' : 's'} en el móvil sin enviar.{pends[0]?.error ? ' (' + pends[0].error + ')' : ''}{' '}
          <button className="small" onClick={() => void sendNow()}>Enviar ahora</button>
        </p>
      )}
      {todayCard}
      {pendingAll.length > 0 && (
        <>
          <p className="sec-title">TODAS TUS SESIONES PENDIENTES ({pendingAll.length})</p>
          {pendingAll.slice(0, 30).map(it => row(it))}
        </>
      )}
      {sessions && sessions.length === 0 && <p className="hint">Tu entrenador aún no te ha publicado ninguna semana.</p>}

      {sessions && sessions.length > 0 && (
        <>
          <div className="calhead" style={{ marginTop: 16 }}>
            <div>
              <h2>{label}</h2>
              <span className="muted small-text">{doneN} de {inMonth.length} sesiones hechas</span>
            </div>
            <div>
              <button className="iconbtn" aria-label="Mes anterior" onClick={() => setMonth(new Date(y, m - 1, 1))}><Arrow left /></button>
              <button className="iconbtn" aria-label="Mes siguiente" onClick={() => setMonth(new Date(y, m + 1, 1))}><Arrow left={false} /></button>
            </div>
          </div>
          {weeks.length === 0 && <p className="hint">No hay sesiones con fecha en este mes.</p>}
          {weeks.map(w => (
            <section key={w.start}>
              <p className="sec-title">
                {weekLabel(w.start, w.end).toUpperCase()}
                {today >= w.start && today <= w.end && <span className="today" style={{ marginLeft: 8 }}>Esta semana</span>}
              </p>
              <div className="listwrap">{w.items.map(row)}</div>
            </section>
          ))}
        </>
      )}
    </>
  )
}
