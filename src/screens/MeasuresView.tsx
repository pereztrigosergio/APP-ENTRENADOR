import { useEffect, useState } from 'react'
import { clientMeasures } from '../lib/api'
import { deltaText, formatDay, MEASURES, type Measure } from '../lib/helpers'
import { LineChart } from '../components/Charts'

export default function MeasuresView({ clientId }: { clientId: string }) {
  const [rows, setRows] = useState<Measure[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { clientMeasures(clientId).then(setRows).catch(e => setError((e as Error).message)) }, [clientId])

  if (error) return <p className="msg error" role="alert">{error}</p>
  if (!rows) return null
  if (rows.length === 0) return <p className="hint">Este cliente no comparte medidas o todavía no ha registrado ninguna.</p>

  const cur = rows[0]
  const prev = rows[1] ?? null
  const weightPts = rows.filter(r => r.weight_kg !== null).reverse().map(r => ({ x: r.measured_on + 'T12:00:00', y: r.weight_kg as number }))

  return (
    <>
      <p className="muted small-text" style={{ margin: '0 0 8px' }}>Última medición: {formatDay(cur.measured_on)}{prev ? ' · cambios frente al ' + formatDay(prev.measured_on) : ''}</p>
      {MEASURES.filter(m => cur[m.key] !== null).map(m => {
        const d = prev ? deltaText(cur[m.key], prev[m.key]) : ''
        return (
          <details className="mrow" key={m.key}>
            <summary>
              <span>{m.label}</span>
              <span><b>{String(cur[m.key]).replace('.', ',')} {m.unit}</b>{d && <small className="mdelta"> {d}</small>}</span>
            </summary>
            <p className="muted small-text">Cómo se mide: {m.help}</p>
          </details>
        )
      })}
      {weightPts.length > 1 && (
        <>
          <p className="sec-title">EVOLUCIÓN DEL PESO</p>
          <LineChart points={weightPts} format={y => String(y).replace('.', ',') + ' kg'} />
        </>
      )}
    </>
  )
}
