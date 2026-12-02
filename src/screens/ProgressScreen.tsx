import { useEffect, useState } from 'react'
import { clientSessions } from '../lib/api'
import {
  dateKey, FEELINGS, formatDay, groupByWeek, monthGrid, sessionDay, sessionStatusLabel, todayIso, type SessionRow
} from '../lib/helpers'
import SessionDetail from './SessionDetail'
import MonthVolume, { WeekVolume } from './VolumePanel'
import OverviewPanel from './OverviewPanel'
import ChartsPanel from './ChartsPanel'

const DOW = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const feelingLabel = (n: number | null) => FEELINGS.find(f => f[0] === n)?.[2] ?? ''
const Arrow = ({ left }: { left: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
)

export default function ProgressScreen({ client }: { client: { id: string; name: string } }) {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null)
  const [view, setView] = useState<'resumen' | 'semanas' | 'graficas' | 'calendario'>('resumen')
  const [weekId, setWeekId] = useState<string | null>(null)
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const [day, setDay] = useState<string | null>(null)
  const [detail, setDetail] = useState<SessionRow | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    clientSessions(client.id)
      .then(rows => {
        setSessions(rows)
        const weeks = groupByWeek(rows)
        const active = [...weeks].reverse().find(w => w.sessions.some(s => s.status !== 'new'))
        setWeekId((active ?? weeks[weeks.length - 1])?.week_id ?? null)
      })
      .catch(e => setError((e as Error).message))
  }, [client.id])

  if (detail) return <SessionDetail row={detail} client={client} onBack={() => setDetail(null)} />
  if (error) return <p className="msg error" role="alert">{error}</p>
  if (!sessions) return null

  const weeks = groupByWeek(sessions)
  if (weeks.length === 0) {
    return <p className="hint">Aquí verás el progreso cuando publiques una semana al cliente (botón «Mostrar al cliente» en la pestaña Programa).</p>
  }

  return (
    <>
      <div className="seg wide4" role="group" aria-label="Vista">
        <button aria-pressed={view === 'resumen'} onClick={() => setView('resumen')}>Resumen</button>
        <button aria-pressed={view === 'semanas'} onClick={() => setView('semanas')}>Semanas</button>
        <button aria-pressed={view === 'graficas'} onClick={() => setView('graficas')}>Gráficas</button>
        <button aria-pressed={view === 'calendario'} onClick={() => setView('calendario')}>Calendario</button>
      </div>

      {view === 'graficas' && <ChartsPanel clientId={client.id} />}
      {view === 'resumen' && <OverviewPanel clientId={client.id} sessions={sessions} />}

      {view === 'semanas' && (() => {
        const idx = Math.max(0, weeks.findIndex(w => w.week_id === weekId))
        const week = weeks[idx]
        const done = week.sessions.filter(s => s.status === 'done').length
        return (
          <>
            <div className="calhead" style={{ marginTop: 8 }}>
              <div>
                <h2>Semana {week.week_number}</h2>
                <span className="muted small-text">{done} de {week.sessions.length} sesiones hechas</span>
              </div>
              <div>
                <button className="iconbtn" aria-label="Semana anterior" disabled={idx === 0} style={{ opacity: idx === 0 ? 0.3 : 1 }} onClick={() => setWeekId(weeks[idx - 1].week_id)}><Arrow left /></button>
                <button className="iconbtn" aria-label="Semana siguiente" disabled={idx === weeks.length - 1} style={{ opacity: idx === weeks.length - 1 ? 0.3 : 1 }} onClick={() => setWeekId(weeks[idx + 1].week_id)}><Arrow left={false} /></button>
              </div>
            </div>
            <div className="block" style={{ marginTop: 8 }}>
              {week.sessions.map(s => {
                const k = sessionDay(s)
                const f = FEELINGS.find(x => x[0] === s.feeling)
                return (
                  <div className="sesscard" key={s.session_id}>
                    <button className="sess-main" disabled={!s.log_id} onClick={() => setDetail(s)}>
                      <span>
                        <span className="card-main" style={{ display: 'block' }}>{s.title}</span>
                        <span className="muted small-text">
                          {k ? (k === todayIso() && s.status !== 'done' ? 'Hoy' : formatDay(k)) : 'Sin día elegido'}
                          {s.sets_total > 0 && ' · ' + s.sets_done + '/' + s.sets_total + ' series'}
                        </span>
                      </span>
                      <span className={'state state-' + s.status}>{sessionStatusLabel(s)}</span>
                    </button>
                    {s.status === 'done' && f && (
                      <div className="feelbox">
                        <b>Sensación: {f[2]}</b>
                        {s.feeling_note && <span>{s.feeling_note}</span>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
            <WeekVolume clientId={client.id} weekId={week.week_id} />
          </>
        )
      })()}

      {view === 'calendario' && (() => {
        const today = todayIso()
        const logged = sessions.filter(s => s.log_id)
        const marks: Record<string, 'done' | 'plan'> = {}
        for (const s of logged) {
          const k = sessionDay(s)
          if (!k) continue
          if (s.status === 'done') marks[k] = 'done'
          else if (!marks[k]) marks[k] = 'plan'
        }
        const y = month.getFullYear()
        const m = month.getMonth()
        const monthLabel = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())
        const recent = [...logged].sort((a, b) => (sessionDay(b) ?? '').localeCompare(sessionDay(a) ?? ''))
        const shown = day ? logged.filter(s => sessionDay(s) === day) : recent.slice(0, 6)
        return (
          <>
            <div className="calhead" style={{ marginTop: 8 }}>
              <h2>{monthLabel}</h2>
              <div>
                <button className="iconbtn" aria-label="Mes anterior" onClick={() => setMonth(new Date(y, m - 1, 1))}><Arrow left /></button>
                <button className="iconbtn" aria-label="Mes siguiente" onClick={() => setMonth(new Date(y, m + 1, 1))}><Arrow left={false} /></button>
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
            <p className="sec-title">{day ? 'SESIONES DEL ' + formatDay(day).toUpperCase() : 'ÚLTIMAS SESIONES'}</p>
            {day && <button className="link" style={{ margin: 0 }} onClick={() => setDay(null)}>Ver últimas</button>}
            {shown.length === 0 && <p className="hint">Todavía no hay sesiones registradas.</p>}
            {shown.map(s => {
              const k = sessionDay(s)
              return (
                <button className="srow listbtn" key={s.session_id} onClick={() => setDetail(s)}>
                  <span>
                    <span className="srow-title" style={{ display: 'block' }}>{s.title}</span>
                    <span className="srow-meta">Semana {s.week_number}{k ? ' · ' + formatDay(k) : ''} · {s.sets_done}/{s.sets_total} series</span>
                  </span>
                  <span className={'state state-' + s.status}>{s.status === 'done' ? feelingLabel(s.feeling) || 'Hecha' : sessionStatusLabel(s)}</span>
                </button>
              )
            })}
            <MonthVolume clientId={client.id} />
          </>
        )
      })()}
    </>
  )
}
