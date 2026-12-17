import { useEffect, useState } from 'react'
import { clientVolume } from '../lib/api'
import { cachedSets } from '../lib/sessionSets'
import {
  dateKey, formatDay, formatKg, formatSets, changedPairs, monthRange, sessionDay, sessionStatusLabel, setsTotals, weekRange,
  type SessionRow, type VolumeRow
} from '../lib/helpers'
import { VolumeBars } from './VolumePanel'

type Tot = { sets: number; kg: number; changed: string[] }

const Arrow = ({ left }: { left: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
)

/** Semana o mes: sesiones hechas, series y kilos totales, la lista de sesiones y el reparto por músculo. */
export default function PeriodSummary({ clientId, sessions, onOpen }: { clientId: string; sessions: SessionRow[]; onOpen: (s: SessionRow) => void }) {
  const [mode, setMode] = useState<'week' | 'month'>('week')
  const [offset, setOffset] = useState(0)
  const [totals, setTotals] = useState<Record<string, Tot> | null>(null)
  const [vol, setVol] = useState<VolumeRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const now = new Date()
  const base = mode === 'week'
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset * 7)
    : new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const [from, to] = mode === 'week' ? weekRange(base) : monthRange(base)
  const a = dateKey(from)
  const b = dateKey(new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1))
  const label = mode === 'week'
    ? 'Semana del ' + from.getDate() + ' al ' + new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
    : base.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())

  const inPeriod = sessions
    .filter(s => s.log_id && s.status !== 'new')
    .filter(s => { const d = sessionDay(s); return d !== null && d >= a && d <= b })
    .sort((x, y) => (sessionDay(x) ?? '').localeCompare(sessionDay(y) ?? ''))
  const key = inPeriod.map(s => s.log_id).join(',')

  useEffect(() => {
    let alive = true
    setTotals(null); setVol(null); setError(null)
    Promise.all(inPeriod.map(async s => {
      const id = s.log_id as string
      const sets = await cachedSets(id)
      return [id, { ...setsTotals(sets), changed: changedPairs(sets) }] as const
    })).then(r => { if (alive) setTotals(Object.fromEntries(r)) }).catch(e => { if (alive) setError((e as Error).message) })
    clientVolume(clientId, from, to).then(r => { if (alive) setVol(r) }).catch(e => { if (alive) setError((e as Error).message) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, mode, offset, key])

  const all = Object.values(totals ?? {})
  const doneN = inPeriod.filter(s => s.status === 'done').length

  return (
    <>
      <div className="seg wide2" role="group" aria-label="Periodo">
        <button aria-pressed={mode === 'week'} onClick={() => { setMode('week'); setOffset(0) }}>Semana</button>
        <button aria-pressed={mode === 'month'} onClick={() => { setMode('month'); setOffset(0) }}>Mes</button>
      </div>
      <div className="calhead">
        <h2>{label}</h2>
        <div>
          <button className="iconbtn" aria-label="Anterior" onClick={() => setOffset(offset - 1)}><Arrow left /></button>
          <button className="iconbtn" aria-label="Siguiente" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} style={{ opacity: offset >= 0 ? 0.3 : 1 }}><Arrow left={false} /></button>
        </div>
      </div>
      {error && <p className="msg error" role="alert">{error}</p>}

      <div className="stats3">
        <div className="stat"><small>Sesiones hechas</small><b>{doneN}</b></div>
        <div className="stat"><small>Series</small><b>{totals ? all.reduce((x, t) => x + t.sets, 0) : '…'}</b></div>
        <div className="stat"><small>Kilos movidos</small><b>{totals ? formatKg(all.reduce((x, t) => x + t.kg, 0)) : '…'}</b></div>
      </div>

      <p className="sec-title">SESIONES</p>
      {inPeriod.length === 0 && <p className="hint">No hay sesiones en este periodo.</p>}
      {inPeriod.map(s => {
        const t = totals?.[s.log_id as string]
        const day = sessionDay(s)
        return (
          <div className="srow" key={s.log_id}>
            <div>
              <button className="srow-title" onClick={() => onOpen(s)}>{s.title}</button>
              <div className="srow-meta">
                {day ? formatDay(day) + ' · ' : ''}{sessionStatusLabel(s)}
                {t ? ' · ' + t.sets + ' series · ' + formatKg(t.kg) + ' kg' : ''}{t && t.changed.length > 0 ? ' · Cambiado: ' + t.changed.join('; ') : ''}
              </div>
            </div>
            <button className="btn" onClick={() => onOpen(s)}>Ver series</button>
          </div>
        )
      })}

      <p className="sec-title" style={{ marginTop: 20 }}>POR GRUPO MUSCULAR</p>
      <VolumeBars rows={vol} error={null} note="Series por músculo: cada serie suma 1 al principal y 0,5 a los secundarios." />
      {vol && vol.length > 0 && <p className="hint">Series con reparto: {formatSets(vol.reduce((x, r) => x + r.sets_done, 0))}</p>}
    </>
  )
}
