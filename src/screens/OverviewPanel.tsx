import { useEffect, useState } from 'react'
import { clientProgress, clientVolume, clientWeekVolume } from '../lib/api'
import {
  adherence, avgFeeling, currentWeekIndex, FEELINGS, formatKg, formatSets, formatDay, groupByWeek, groupLabel, monthRange,
  volumeDelta, type ProgressRow, type SessionRow, type VolumeRow
} from '../lib/helpers'

export default function OverviewPanel({ clientId, sessions }: { clientId: string; sessions: SessionRow[] }) {
  const weeks = groupByWeek(sessions)
  const idx = currentWeekIndex(weeks)
  const cur = weeks[idx]
  const prev = idx > 0 ? weeks[idx - 1] : null
  const [now, setNow] = useState<VolumeRow[] | null>(null)
  const [before, setBefore] = useState<VolumeRow[]>([])
  const [month, setMonth] = useState<VolumeRow[] | null>(null)
  const [prog, setProg] = useState<ProgressRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setNow(null); setError(null)
    Promise.all([clientWeekVolume(clientId, cur.week_id), prev ? clientWeekVolume(clientId, prev.week_id) : Promise.resolve([])])
      .then(([a, b]) => { setNow(a); setBefore(b) })
      .catch(e => setError((e as Error).message))
    const [mFrom, mTo] = monthRange(new Date())
    clientVolume(clientId, mFrom, mTo).then(setMonth).catch(() => setMonth([]))
    clientProgress(clientId).then(setProg).catch(e => setError((e as Error).message))
  }, [clientId, cur.week_id, prev?.week_id])

  const tot = (r: VolumeRow[] | null) => r ? formatSets(r.reduce((a, x) => a + x.sets_done, 0)) + ' series · ' + formatKg(r.reduce((a, x) => a + x.tonnage, 0)) + ' kg' : '…'
  const ad = adherence(weeks)
  const feel = avgFeeling(sessions)
  const feelLabel = FEELINGS.find(f => f[0] === feel)?.[2] ?? '—'
  const last6 = weeks.slice(0, idx + 1).slice(-6)
  const deltas = now ? volumeDelta(now, before).filter(d => d.now > 0 || d.before > 0) : []
  const max = Math.max(1, ...deltas.map(d => d.now))
  const improving = (prog ?? []).filter(p => p.sessions >= 2 && p.best_weight > p.first_weight).slice(0, 5)
  const firsts = (prog ?? []).filter(p => p.sessions < 2).slice(0, 3)

  return (
    <>
      {error && <p className="msg error" role="alert">{error}</p>}
      <div className="stats">
        <div className="stat"><small>Cumplimiento (4 semanas)</small><b>{ad.total ? ad.pct + ' %' : '—'}</b><small>{ad.done} de {ad.total} sesiones</small></div>
        <div className="stat"><small>Sensación media</small><b>{feelLabel}</b><small>últimas 5 sesiones</small></div>
      </div>

      <div className="stats">
        <div className="stat"><small>Volumen de esta semana</small><b>{tot(now)}</b></div>
        <div className="stat"><small>Volumen de este mes</small><b>{tot(month)}</b></div>
      </div>

      <p className="sec-title">SESIONES POR SEMANA</p>
      <div className="wkbars">
        {last6.map(w => {
          const done = w.sessions.filter(s => s.status === 'done').length
          return (
            <div className="wkcol" key={w.week_id}>
              <span className="wkfill-wrap"><span className="wkfill" style={{ height: (w.sessions.length ? (done / w.sessions.length) * 100 : 0) + '%' }} /></span>
              <small>S{w.week_number}</small>
              <small className="muted">{done}/{w.sessions.length}</small>
            </div>
          )
        })}
      </div>

      <p className="sec-title">VOLUMEN: ESTA SEMANA{prev ? ' FRENTE A LA ANTERIOR' : ''}</p>
      {now && deltas.length === 0 && <p className="hint">Todavía no hay series hechas esta semana.</p>}
      {deltas.map(d => (
        <div className="volrow delta" key={d.muscle_group}>
          <span className="vollabel">{groupLabel(d.muscle_group)}</span>
          <span className="bartrack"><span className="bar" style={{ width: Math.max(4, (d.now / max) * 100) + '%' }} /></span>
          <span className="volnum">{formatSets(d.now)}</span>
          <span className={'dlt ' + (d.delta > 0 ? 'up' : d.delta < 0 ? 'down' : '')}>{!prev ? '' : d.delta > 0 ? '↑ ' + formatSets(d.delta) : d.delta < 0 ? '↓ ' + formatSets(-d.delta) : '='}</span>
        </div>
      ))}

      <p className="sec-title">MEJORAS DE FUERZA</p>
      {prog && improving.length === 0 && <p className="hint">Aún no hay ejercicios repetidos en varias sesiones con los que comparar.</p>}
      {improving.map(p => (
        <div className="progrow" key={p.exercise_id}>
          <span><b>{p.exercise_name}</b><small className="muted">{p.muscle_group ? groupLabel(p.muscle_group) : 'Sin grupo'} · {p.sessions} sesiones · mejor el {formatDay(p.best_date.slice(0, 10))}</small></span>
          <span className="gain"><b>+{formatKg(p.best_weight - p.first_weight)} kg</b><small>{formatKg(p.first_weight)} → {formatKg(p.best_weight)}</small></span>
        </div>
      ))}
      {firsts.length > 0 && <p className="hint">Primera vez registrada: {firsts.map(p => p.exercise_name + ' (' + formatKg(p.best_weight) + ' kg)').join(', ')}.</p>}
    </>
  )
}
