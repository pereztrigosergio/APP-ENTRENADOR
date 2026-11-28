import { useEffect, useState } from 'react'
import { clientSessions } from '../lib/api'
import {
  dateKey, FEELINGS, formatDay, monthGrid, sessionDay, todayIso, weekRange, type SessionRow
} from '../lib/helpers'
import SessionDetail from './SessionDetail'
import VolumePanel from './VolumePanel'

const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const feelingLabel = (n: number | null) => FEELINGS.find(f => f[0] === n)?.[2] ?? ''

export default function ProgressScreen({ client }: { client: { id: string; name: string } }) {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null)
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const [day, setDay] = useState<string | null>(null)
  const [detail, setDetail] = useState<SessionRow | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    clientSessions(client.id).then(setSessions).catch(e => setError((e as Error).message))
  }, [client.id])

  if (detail) return <SessionDetail row={detail} client={client} onBack={() => setDetail(null)} />
  if (error) return <p className="msg error" role="alert">{error}</p>
  if (!sessions) return null

  const today = todayIso()
  const [ws, we] = weekRange(new Date())
  const inWeek = sessions.filter(s => { const k = sessionDay(s); return k !== null && k >= dateKey(ws) && k < dateKey(we) })
  const doneWeek = inWeek.filter(s => s.status === 'done').length
  const felt = sessions.filter(s => s.status === 'done' && s.feeling !== null).slice(0, 5)
  const avg = felt.length ? Math.round(felt.reduce((a, s) => a + (s.feeling ?? 0), 0) / felt.length) : null

  const marks: Record<string, 'done' | 'plan'> = {}
  for (const s of sessions) {
    const k = sessionDay(s)
    if (!k) continue
    if (s.status === 'done') marks[k] = 'done'
    else if (!marks[k]) marks[k] = 'plan'
  }

  const y = month.getFullYear()
  const m = month.getMonth()
  const monthLabel = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())
  const shown = day ? sessions.filter(s => sessionDay(s) === day) : sessions.slice(0, 8)

  return (
    <>
      <div className="stats">
        <div className="stat"><small>Esta semana</small><b>{doneWeek} de {inWeek.length} sesiones</b></div>
        <div className="stat"><small>Sensación media</small><b>{avg === null ? '—' : feelingLabel(avg)}</b></div>
      </div>

      <div className="calhead">
        <h2>{monthLabel}</h2>
        <div>
          <button className="iconbtn" aria-label="Mes anterior" onClick={() => setMonth(new Date(y, m - 1, 1))}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button className="iconbtn" aria-label="Mes siguiente" onClick={() => setMonth(new Date(y, m + 1, 1))}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
      <div className="calgrid">
        {DOW.map(d => <span className="dow" key={d}>{d}</span>)}
        {monthGrid(y, m).map((n, i) => {
          if (n === null) return <div key={'b' + i} />
          const key = dateKey(new Date(y, m, n))
          const mark = marks[key]
          const cls = 'cal' + (mark ? ' ' + mark : '') + (key === today ? ' today' : '') + (key === day ? ' sel' : '')
          return mark
            ? <button key={key} className={cls} aria-label={formatDay(key)} onClick={() => setDay(day === key ? null : key)}><span>{n}</span></button>
            : <div key={key} className={cls}><span>{n}</span></div>
        })}
      </div>
      <div className="legend"><span>● Hecha</span><span>○ Planificada</span><span>Naranja: hoy</span></div>

      <p className="sec-title">{day ? 'SESIONES DEL ' + formatDay(day).toUpperCase() : 'SESIONES RECIENTES'}</p>
      {day && <button className="link" style={{ margin: 0 }} onClick={() => setDay(null)}>Ver recientes</button>}
      {shown.length === 0 && <p className="hint">Todavía no hay sesiones registradas.</p>}
      {shown.map(s => {
        const k = sessionDay(s)
        return (
          <button className="srow listbtn" key={s.log_id} onClick={() => setDetail(s)}>
            <span>
              <span className="srow-title" style={{ display: 'block' }}>{s.title}</span>
              <span className="srow-meta">{k ? (k === today && s.status !== 'done' ? 'Hoy' : formatDay(k)) : ''} · {s.sets_done}/{s.sets_total} series</span>
            </span>
            <span className={s.status === 'done' ? 'donetxt' : 'srow-meta'}>{s.status === 'done' ? feelingLabel(s.feeling) || 'Hecha' : 'Planificada'}</span>
          </button>
        )
      })}

      <VolumePanel clientId={client.id} />
    </>
  )
}
