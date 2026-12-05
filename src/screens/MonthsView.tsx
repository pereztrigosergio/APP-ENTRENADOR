import { useState } from 'react'
import {
  bucketByMonthWeek, dayRange, FEELINGS, formatDay, sessionDay, sessionStatusLabel, todayIso, weekLabel, type SessionRow
} from '../lib/helpers'
import { RangeVolume } from './VolumePanel'

const Arrow = ({ left }: { left: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
)

function SessionCard({ s, onOpen }: { s: SessionRow; onOpen: (s: SessionRow) => void }) {
  const k = sessionDay(s)
  const f = FEELINGS.find(x => x[0] === s.feeling)
  return (
    <div className="sesscard">
      <button className="sess-main" disabled={!s.log_id} onClick={() => onOpen(s)}>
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
        <div className="feelbox"><b>Sensación: {f[2]}</b>{s.feeling_note && <span>{s.feeling_note}</span>}</div>
      )}
    </div>
  )
}

/** Registro del cliente por meses; dentro de cada mes, por semanas con fechas; dentro de cada semana, sus sesiones. */
export default function MonthsView({ sessions, clientId, onOpen }: { sessions: SessionRow[]; clientId: string; onOpen: (s: SessionRow) => void }) {
  const [month, setMonth] = useState(() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), 1) })
  const [openWeeks, setOpenWeeks] = useState<string[] | null>(null)
  const y = month.getFullYear()
  const m = month.getMonth()
  const today = todayIso()

  const weeks = bucketByMonthWeek(sessions, sessionDay, y, m).filter(w => w.items.length > 0)
  const inMonth = weeks.flatMap(w => w.items)
  const done = inMonth.filter(s => s.status === 'done').length
  const undated = sessions.filter(s => s.status !== 'done' && !sessionDay(s))
  const def = weeks.length ? [(weeks.filter(w => w.start <= today).slice(-1)[0] ?? weeks[weeks.length - 1]).start] : []
  const open = openWeeks ?? def
  const label = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())
  const go = (n: number) => { setMonth(new Date(y, m + n, 1)); setOpenWeeks(null) }
  const [mFrom, mTo] = [new Date(y, m, 1), new Date(y, m + 1, 1)]

  return (
    <>
      <div className="calhead" style={{ marginTop: 8 }}>
        <div>
          <h2>{label}</h2>
          <span className="muted small-text">{done} de {inMonth.length} sesiones hechas</span>
        </div>
        <div>
          <button className="iconbtn" aria-label="Mes anterior" onClick={() => go(-1)}><Arrow left /></button>
          <button className="iconbtn" aria-label="Mes siguiente" onClick={() => go(1)}><Arrow left={false} /></button>
        </div>
      </div>

      {undated.length > 0 && (
        <>
          <p className="sec-title">SIN DÍA ELEGIDO</p>
          <div className="block" style={{ marginTop: 0 }}>{undated.map(s => <SessionCard key={s.session_id} s={s} onOpen={onOpen} />)}</div>
        </>
      )}

      {weeks.length === 0 && <p className="hint">No hay sesiones con fecha en este mes.</p>}
      {weeks.map(w => {
        const isOpen = open.includes(w.start)
        const wDone = w.items.filter(s => s.status === 'done').length
        const [from, to] = dayRange(w.start, w.end)
        return (
          <section className="wkgroup" key={w.start}>
            <button className="wkhead" aria-expanded={isOpen} onClick={() => setOpenWeeks(isOpen ? open.filter(x => x !== w.start) : [...open, w.start])}>
              <span>
                <b>{weekLabel(w.start, w.end)}</b>
                {today >= w.start && today <= w.end && <span className="today" style={{ marginLeft: 8 }}>Esta semana</span>}
                <small className="muted" style={{ display: 'block' }}>{wDone} de {w.items.length} sesiones hechas</small>
              </span>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={isOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
            </button>
            {isOpen && (
              <div className="block" style={{ marginTop: 8 }}>
                {w.items.map(s => <SessionCard key={s.session_id} s={s} onOpen={onOpen} />)}
                <RangeVolume clientId={clientId} from={from} to={to} title="VOLUMEN DE ESTA SEMANA" />
              </div>
            )}
          </section>
        )
      })}

      <RangeVolume clientId={clientId} from={mFrom} to={mTo} title={'VOLUMEN DE ' + label.toUpperCase()} />
    </>
  )
}
