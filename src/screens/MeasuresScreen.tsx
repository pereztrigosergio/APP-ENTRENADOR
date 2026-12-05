import { useCallback, useEffect, useState } from 'react'
import { getShareMeasures, myMeasures, saveMeasure, setShareMeasures } from '../lib/api'
import { formatDay, MEASURES, todayIso, type Measure } from '../lib/helpers'
import { LineChart } from '../components/Charts'

export default function MeasuresScreen({ userId }: { userId: string }) {
  const [entries, setEntries] = useState<Measure[] | null>(null)
  const [date, setDate] = useState(todayIso())
  const [vals, setVals] = useState<Record<string, string>>({})
  const [share, setShare] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [e, s] = await Promise.all([myMeasures(), getShareMeasures(userId)])
      setEntries(e); setShare(s)
    } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) }
  }, [userId])
  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (!entries) return
    const e = entries.find(x => x.measured_on === date)
    setVals(Object.fromEntries(MEASURES.map(m => [m.key, e && e[m.key] !== null ? String(e[m.key]) : ''])))
  }, [entries, date])

  const previous = (entries ?? []).find(x => x.measured_on < date) ?? null

  async function save() {
    setMsg(null)
    const payload: Partial<Measure> & { measured_on: string } = { measured_on: date }
    let any = false
    for (const m of MEASURES) {
      const raw = (vals[m.key] ?? '').trim().replace(',', '.')
      if (raw === '') { payload[m.key] = null; continue }
      const n = Number(raw)
      if (Number.isNaN(n) || n < m.min || n > m.max) return setMsg({ kind: 'error', text: m.label + ': escribe un valor entre ' + m.min + ' y ' + m.max + ' ' + m.unit })
      payload[m.key] = n
      any = true
    }
    if (!any) return setMsg({ kind: 'error', text: 'Rellena al menos una medida' })
    setBusy(true)
    try { await saveMeasure(payload); setMsg({ kind: 'info', text: 'Guardado' }); await load() } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) } finally { setBusy(false) }
  }

  async function toggleShare(v: boolean) {
    setShare(v)
    try { await setShareMeasures(userId, v) } catch (e) { setShare(!v); setMsg({ kind: 'error', text: (e as Error).message }) }
  }

  const weightPts = (entries ?? []).filter(e => e.weight_kg !== null).reverse().map(e => ({ x: e.measured_on + 'T12:00:00', y: e.weight_kg as number }))

  return (
    <>
      <h1 className="brand">Medidas corporales</h1>
      <label className="share" style={{ margin: '4px 0 12px' }}>
        <input type="checkbox" checked={share} onChange={e => toggleShare(e.target.checked)} />
        Compartir mis medidas con mi entrenador
      </label>
      <label className="datefield">Fecha
        <input type="date" value={date} max={todayIso()} onChange={e => e.target.value && setDate(e.target.value)} />
      </label>
      <div className="mlist">
        {MEASURES.map(m => (
          <label className="mfield" key={m.key}>
            <span><b>{m.label}</b><small>{m.help}</small></span>
            <span className="mbox">
              <input inputMode="decimal" value={vals[m.key] ?? ''} placeholder={previous && previous[m.key] !== null ? String(previous[m.key]) : ''}
                onChange={e => setVals({ ...vals, [m.key]: e.target.value })} aria-label={m.label} />
              <i>{m.unit}</i>
            </span>
          </label>
        ))}
      </div>
      {msg && <p className={'msg ' + msg.kind} role={msg.kind === 'error' ? 'alert' : undefined}>{msg.text}</p>}
      <button className="btn btn-main" style={{ width: '100%', height: 52, marginTop: 8 }} disabled={busy} onClick={save}>Guardar medidas</button>

      {weightPts.length > 1 && (
        <>
          <p className="sec-title">EVOLUCIÓN DEL PESO</p>
          <LineChart points={weightPts} format={y => String(y).replace('.', ',') + ' kg'} />
        </>
      )}
      {entries && entries.length > 0 && (
        <>
          <p className="sec-title">REGISTROS ANTERIORES</p>
          {entries.slice(0, 10).map(e => (
            <button className="srow listbtn" key={e.measured_on} onClick={() => { setDate(e.measured_on); window.scrollTo(0, 0) }}>
              <span>
                <span className="srow-title" style={{ display: 'block' }}>{formatDay(e.measured_on)}</span>
                <span className="srow-meta">{[e.weight_kg !== null && e.weight_kg + ' kg', e.waist_cm !== null && 'cintura ' + e.waist_cm + ' cm'].filter(Boolean).join(' · ') || 'Otras medidas'}</span>
              </span>
              <span className="srow-meta">Editar</span>
            </button>
          ))}
        </>
      )}
    </>
  )
}
