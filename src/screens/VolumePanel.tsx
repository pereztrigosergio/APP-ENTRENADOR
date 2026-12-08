import { useEffect, useState } from 'react'
import { clientVolume, clientWeekVolume } from '../lib/api'
import { formatKg, formatSets, groupLabel, monthRange, type VolumeRow } from '../lib/helpers'

export function VolumeBars({ rows, error, note }: { rows: VolumeRow[] | null; error: string | null; note?: string }) {
  const max = Math.max(1, ...(rows ?? []).map(r => r.sets_done))
  const total = (rows ?? []).reduce((a, r) => a + r.sets_done, 0)
  const tonnage = (rows ?? []).reduce((a, r) => a + r.tonnage, 0)
  const sorted = [...(rows ?? [])].sort((a, b) => (a.muscle_group === 'sin_grupo' ? 1 : b.muscle_group === 'sin_grupo' ? -1 : b.sets_done - a.sets_done))
  return (
    <>
      {error && <p className="msg error" role="alert">{error}</p>}
      {rows && rows.length === 0 && <p className="hint">Todavía no hay series hechas.</p>}
      {sorted.map(r => (
        <div className="volrow" key={r.muscle_group}>
          <span className="vollabel">{groupLabel(r.muscle_group)}</span>
          <span className="bartrack"><span className="bar" style={{ width: Math.max(4, (r.sets_done / max) * 100) + '%' }} /></span>
          <span className="volnum">{formatSets(r.sets_done)}</span>
        </div>
      ))}
      {rows && rows.length > 0 && (
        <p className="hint">Total: {formatSets(total)} series · {formatKg(tonnage)} kg movidos. {note ?? 'Cada serie hecha suma 1 al grupo principal y 0,5 a cada secundario.'}</p>
      )}
      {sorted.some(r => r.muscle_group === 'sin_grupo') && (
        <p className="hint">«Sin grupo»: asigna el grupo de esos ejercicios en la pestaña Ejercicios.</p>
      )}
    </>
  )
}

/** Volumen de una semana del programa. */
export function WeekVolume({ clientId, weekId }: { clientId: string; weekId: string }) {
  const [rows, setRows] = useState<VolumeRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setRows(null); setError(null)
    clientWeekVolume(clientId, weekId).then(setRows).catch(e => setError((e as Error).message))
  }, [clientId, weekId])
  return (
    <section>
      <p className="sec-title">VOLUMEN DE LA SEMANA</p>
      <VolumeBars rows={rows} error={error} />
    </section>
  )
}

/** Volumen de un mes natural, con flechas para cambiar de mes. */
export default function MonthVolume({ clientId }: { clientId: string }) {
  const [offset, setOffset] = useState(0)
  const [rows, setRows] = useState<VolumeRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const now = new Date()
  const base = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const label = base.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())

  useEffect(() => {
    setRows(null); setError(null)
    const [from, to] = monthRange(base)
    clientVolume(clientId, from, to).then(setRows).catch(e => setError((e as Error).message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, offset])

  return (
    <section>
      <p className="sec-title">VOLUMEN DEL MES</p>
      <div className="calhead">
        <h2>{label}</h2>
        <div>
          <button className="iconbtn" aria-label="Mes anterior" onClick={() => setOffset(offset - 1)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button className="iconbtn" aria-label="Mes siguiente" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} style={{ opacity: offset >= 0 ? 0.3 : 1 }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
      <VolumeBars rows={rows} error={error} />
    </section>
  )
}

/** Volumen entre dos fechas (semana o mes), con título opcional. */
export function RangeVolume({ clientId, from, to, title }: { clientId: string; from: Date; to: Date; title?: string }) {
  const [rows, setRows] = useState<VolumeRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setRows(null); setError(null)
    clientVolume(clientId, from, to).then(setRows).catch(e => setError((e as Error).message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, from.getTime(), to.getTime()])
  return (
    <section>
      {title && <p className="sec-title">{title}</p>}
      <VolumeBars rows={rows} error={error} />
    </section>
  )
}
