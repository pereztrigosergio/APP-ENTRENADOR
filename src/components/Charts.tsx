import { useEffect, useRef, useState } from 'react'
import { dateKey, formatDay, type ChartPoint } from '../lib/helpers'

const day = (iso: string) => formatDay(dateKey(new Date(iso)))

/** Línea sencilla: toca un punto para ver su valor y fecha. */
export function LineChart({ points, format }: { points: ChartPoint[]; format: (y: number) => string }) {
  const [sel, setSel] = useState<number | null>(null)
  if (points.length === 0) return <p className="hint">Sin datos en este periodo.</p>
  const W = 340, H = 180, L = 44, R = 12, T = 12, B = 28
  const ys = points.map(p => p.y)
  const min = Math.min(...ys), max = Math.max(...ys)
  const pad = (max - min) * 0.15 || max * 0.1 || 1
  const lo = Math.max(0, min - pad), hi = max + pad
  const t0 = new Date(points[0].x).getTime(), t1 = new Date(points[points.length - 1].x).getTime()
  const px = (i: number) => (points.length === 1 ? (L + W - R) / 2 : L + ((new Date(points[i].x).getTime() - t0) / Math.max(1, t1 - t0)) * (W - L - R))
  const py = (y: number) => T + (1 - (y - lo) / (hi - lo)) * (H - T - B)
  const cur = sel ?? points.length - 1
  return (
    <div>
      <p className="chart-read"><b>{format(points[cur].y)}</b> <span className="muted">· {day(points[cur].x)}</span></p>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Gráfica de evolución">
        {[lo, (lo + hi) / 2, hi].map((v, i) => (
          <g key={i}>
            <line x1={L} x2={W - R} y1={py(v)} y2={py(v)} className="grid" />
            <text x={L - 6} y={py(v) + 4} textAnchor="end" className="axis">{Math.round(v)}</text>
          </g>
        ))}
        <polyline points={points.map((p, i) => px(i) + ',' + py(p.y)).join(' ')} className="line" />
        {points.map((p, i) => (
          <g key={i} onClick={() => setSel(i)} style={{ cursor: 'pointer' }}>
            <circle cx={px(i)} cy={py(p.y)} r={16} fill="transparent" />
            <circle cx={px(i)} cy={py(p.y)} r={i === cur ? 6 : 4} className={i === cur ? 'dot on' : 'dot'} />
          </g>
        ))}
        <text x={L} y={H - 6} className="axis">{day(points[0].x)}</text>
        <text x={W - R} y={H - 6} textAnchor="end" className="axis">{points.length > 1 ? day(points[points.length - 1].x) : ''}</text>
      </svg>
    </div>
  )
}

/** Barras que se desplazan hacia los lados; empieza viendo lo más reciente. */
export function BarChart({ bars }: { bars: { label: string; value: number }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth }, [bars.length])
  if (bars.length === 0) return <p className="hint">Sin datos todavía.</p>
  const max = Math.max(1, ...bars.map(b => b.value))
  return (
    <div className="bars" ref={ref}>
      {bars.map(b => (
        <div className="barcol" key={b.label}>
          <small>{Number.isInteger(b.value) ? b.value : b.value.toFixed(1).replace('.', ',')}</small>
          <span className="barfill" style={{ height: Math.max(3, (b.value / max) * 100) + 'px' }} />
          <small className="muted">{b.label}</small>
        </div>
      ))}
    </div>
  )
}
