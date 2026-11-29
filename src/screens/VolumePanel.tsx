import { useEffect, useState } from 'react'
import { clientVolume } from '../lib/api'
import { formatKg, formatSets, groupLabel, monthRange, weekRange, type VolumeRow } from '../lib/helpers'

const short = (d: Date) => d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '')

export default function VolumePanel({ clientId }: { clientId: string }) {
  const [mode, setMode] = useState<'week' | 'month'>('week')
  const [offset, setOffset] = useState(0)
  const [rows, setRows] = useState<VolumeRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const now = new Date()
  const base = mode === 'week'
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset * 7)
    : new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const [from, to] = mode === 'week' ? weekRange(base) : monthRange(base)
  const label = mode === 'week'
    ? short(from) + ' – ' + short(new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1))
    : base.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())

  useEffect(() => {
    setRows(null)
    setError(null)
    clientVolume(clientId, from, to).then(setRows).catch(e => setError((e as Error).message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, mode, offset])

  const max = Math.max(1, ...(rows ?? []).map(r => r.sets_done))
  const total = (rows ?? []).reduce((a, r) => a + r.sets_done, 0)
  const tonnage = (rows ?? []).reduce((a, r) => a + r.tonnage, 0)
  const sorted = [...(rows ?? [])].sort((a, b) => (a.muscle_group === 'sin_grupo' ? 1 : b.muscle_group === 'sin_grupo' ? -1 : b.sets_done - a.sets_done))

  return (
    <section>
      <p className="sec-title">VOLUMEN POR GRUPO MUSCULAR</p>
      <div className="seg" role="group" aria-label="Periodo">
        <button aria-pressed={mode === 'week'} onClick={() => { setMode('week'); setOffset(0) }}>Semana</button>
        <button aria-pressed={mode === 'month'} onClick={() => { setMode('month'); setOffset(0) }}>Mes</button>
      </div>
      <div className="calhead">
        <h2>{label}</h2>
        <div>
          <button className="iconbtn" aria-label="Periodo anterior" onClick={() => setOffset(offset - 1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          </button>
          <button className="iconbtn" aria-label="Periodo siguiente" disabled={offset >= 0} onClick={() => setOffset(offset + 1)} style={{ opacity: offset >= 0 ? 0.3 : 1 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        </div>
      </div>
      {error && <p className="msg error" role="alert">{error}</p>}
      {rows && rows.length === 0 && <p className="hint">Sin series hechas en este periodo.</p>}
      {sorted.map(r => (
        <div className="volrow" key={r.muscle_group}>
          <span className="vollabel">{groupLabel(r.muscle_group)}</span>
          <span className="bartrack"><span className="bar" style={{ width: Math.max(4, (r.sets_done / max) * 100) + '%' }} /></span>
          <span className="volnum">{formatSets(r.sets_done)}</span>
        </div>
      ))}
      {rows && rows.length > 0 && (
        <p className="hint">Total: {formatSets(total)} series · {formatKg(tonnage)} kg movidos. Una serie cuenta cuando el cliente la marca como hecha: 1 para el grupo principal del ejercicio y 0,5 para cada secundario.</p>
      )}
      {sorted.some(r => r.muscle_group === 'sin_grupo') && (
        <p className="hint">«Sin grupo»: asigna el grupo muscular de esos ejercicios en la pestaña Ejercicios.</p>
      )}
    </section>
  )
}
