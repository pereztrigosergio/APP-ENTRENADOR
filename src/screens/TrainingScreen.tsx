import { useCallback, useEffect, useState } from 'react'
import { myLogs, myProgram, upsertLog } from '../lib/api'
import { bucketByMonthWeek, formatDay, todayIso, weekEnd, weekLabel, type ProgSession, type SessionLog } from '../lib/helpers'
import SessionScreen from './SessionScreen'
import ClientLinks from './ClientLinks'

type WS = ProgSession & { starts_on: string }
type Item = { s: WS; log: SessionLog | undefined }
const Arrow = ({ left }: { left: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
)

export default function TrainingScreen() {
  const [sessions, setSessions] = useState<WS[] | null>(null)
  const [logs, setLogs] = useState<SessionLog[]>([])
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const [open, setOpen] = useState<ProgSession | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const [w, l] = await Promise.all([myProgram(), myLogs()])
      setSessions(w.flatMap(x => x.sessions.map(sess => ({ ...sess, starts_on: x.starts_on }))))
      setLogs(l)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  async function setDate(s: WS, date: string) {
    setError(null)
    if (date && (date < s.starts_on || date > weekEnd(s.starts_on))) return setError('Elige un día de la semana del ' + weekLabel(s.starts_on, weekEnd(s.starts_on)))
    try {
      const log = await upsertLog(s.id, { scheduled_date: date || null })
      setLogs(prev => [...prev.filter(l => l.session_id !== s.id), log])
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (open) {
    return <SessionScreen session={open} log={logs.find(l => l.session_id === open.id) ?? null}
      onBack={() => { setOpen(null); void load() }} />
  }

  const today = todayIso()
  const items: Item[] = (sessions ?? []).map(s => ({ s, log: logs.find(l => l.session_id === s.id) }))
  const y = month.getFullYear()
  const m = month.getMonth()
  const weeks = bucketByMonthWeek(items, x => x.log?.scheduled_date ?? x.s.starts_on, y, m).filter(w => w.items.length > 0)
  const inMonth = weeks.flatMap(w => w.items)
  const doneN = inMonth.filter(x => x.log?.status === 'done').length
  const label = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())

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
          <button className="btn" onClick={() => setOpen(s)}><span className="donetxt">Hecha</span></button>
        ) : date ? (
          <button className={'btn' + (date <= today ? ' btn-main' : '')} onClick={() => setOpen(s)}>Entrenar</button>
        ) : (
          <span className="datepick"><span className="btn">Elegir día</span>{dateInput}</span>
        )}
      </div>
    )
  }

  return (
    <>
      <h1 className="brand">Entrenos</h1>
      <ClientLinks onlyPending />
      {error && <p className="msg error" role="alert">{error}</p>}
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
