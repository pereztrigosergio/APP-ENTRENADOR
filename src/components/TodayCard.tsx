import { useEffect, useState } from 'react'
import { trainerOverview, type Overview } from '../lib/api'
import { weekPace, type ClientRow } from '../lib/helpers'

const isoDow = () => { const d = new Date().getDay(); return d === 0 ? 7 : d }

/** Quién ha entrenado hoy y quién va retrasado esta semana. Si falla la carga, no se muestra. */
export default function TodayCard({ rows, onOpen }: { rows: ClientRow[]; onOpen: (c: ClientRow) => void }) {
  const [data, setData] = useState<Overview[] | null>(null)
  useEffect(() => { trainerOverview().then(setData).catch(() => setData(null)) }, [rows.length])
  if (!data || data.length === 0) return null

  const byId = new Map(rows.map(r => [r.client_id, r]))
  const chip = (o: Overview, extra = '') => {
    const r = byId.get(o.client_id)
    return r ? <button key={o.client_id} className="chipbtn" onClick={() => onOpen(r)}>{o.name}{extra}</button> : null
  }
  const today = data.filter(o => o.done_today)
  const late = data.filter(o => weekPace(o.week_total, o.week_done, isoDow()) === 'late')

  return (
    <section className="todaycard" aria-label="Resumen de hoy">
      <p className="sec-title" style={{ margin: 0 }}>HOY</p>
      <p className="todayline"><b>✓ Han entrenado hoy</b></p>
      <div className="chiprow2">{today.length > 0 ? today.map(o => chip(o)) : <span className="muted small-text">Nadie todavía</span>}</div>
      <p className="todayline"><b>⚠ Van retrasados esta semana</b></p>
      <div className="chiprow2">{late.length > 0 ? late.map(o => chip(o, ' · ' + o.week_done + '/' + o.week_total)) : <span className="muted small-text">Todos al día</span>}</div>
    </section>
  )
}
