import { useEffect, useState } from 'react'
import { exerciseHistory, exerciseList, weeklyVolume } from '../lib/api'
import { formatKg, groupLabel, MUSCLE_GROUPS, periodStart, seriesFor, type ExerciseSummary, type HistPoint, type Metric, type Period, type WeekPoint } from '../lib/helpers'
import { BarChart, LineChart } from '../components/Charts'

const METRICS: [Metric, string][] = [['weight', 'Peso'], ['e1rm', '1RM est.'], ['volume', 'Volumen']]
const PERIODS: [Period, string][] = [['1m', '1 mes'], ['3m', '3 meses'], ['1y', '1 año'], ['all', 'Todo']]

/** Gráficas de evolución. clientId null = mis propios datos (cliente). */
export default function ChartsPanel({ clientId }: { clientId: string | null }) {
  const [list, setList] = useState<ExerciseSummary[] | null>(null)
  const [exId, setExId] = useState('')
  const [hist, setHist] = useState<HistPoint[] | null>(null)
  const [metric, setMetric] = useState<Metric>('weight')
  const [period, setPeriod] = useState<Period>('all')
  const [group, setGroup] = useState('')
  const [weeks, setWeeks] = useState<WeekPoint[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fail = (e: unknown) => setError((e as Error).message)

  useEffect(() => {
    exerciseList(clientId).then(l => { setList(l); setExId(l[0]?.exercise_id ?? '') }).catch(fail)
  }, [clientId])

  useEffect(() => {
    if (!exId) { setHist(null); return }
    setHist(null)
    exerciseHistory(exId, clientId).then(setHist).catch(fail)
  }, [exId, clientId])

  useEffect(() => {
    setWeeks(null)
    weeklyVolume(clientId, group || null).then(setWeeks).catch(fail)
  }, [clientId, group])

  const points = hist ? seriesFor(hist, metric, periodStart(period, new Date())) : []
  const unit = metric === 'weight' || metric === 'e1rm' ? ' kg' : ' kg totales'
  const first = points[0]?.y, last = points[points.length - 1]?.y

  return (
    <>
      {error && <p className="msg error" role="alert">{error}</p>}
      <p className="sec-title">EVOLUCIÓN POR EJERCICIO</p>
      {list && list.length === 0 && <p className="hint">Aún no hay ejercicios terminados para mostrar.</p>}
      {list && list.length > 0 && (
        <>
          <select className="big-select" value={exId} onChange={e => setExId(e.target.value)} aria-label="Ejercicio">
            {list.map(x => <option key={x.exercise_id} value={x.exercise_id}>{x.exercise_name} ({x.sessions})</option>)}
          </select>
          <div className="seg wide3" role="group" aria-label="Métrica">
            {METRICS.map(([k, l]) => <button key={k} aria-pressed={metric === k} onClick={() => setMetric(k)}>{l}</button>)}
          </div>
          <div className="seg wide4" role="group" aria-label="Periodo">
            {PERIODS.map(([k, l]) => <button key={k} aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>)}
          </div>
          <LineChart points={points} format={y => formatKg(y) + unit} />
          {points.length > 1 && (
            <p className="hint">Primero: {formatKg(first)} · Último: {formatKg(last)} · Cambio: {last - first >= 0 ? '+' : '−'}{formatKg(Math.abs(last - first))}{unit}</p>
          )}
          {metric === 'e1rm' && <p className="hint">1RM estimado: el máximo para una repetición, calculado con la fórmula de Epley.</p>}
        </>
      )}

      <p className="sec-title">SERIES POR SEMANA</p>
      <select className="big-select" value={group} onChange={e => setGroup(e.target.value)} aria-label="Grupo muscular">
        <option value="">Todos los grupos</option>
        {Object.keys(MUSCLE_GROUPS).map(k => <option key={k} value={k}>{groupLabel(k)}</option>)}
      </select>
      <BarChart bars={(weeks ?? []).map(w => ({ label: 'S' + w.week_number, value: w.sets_done }))} />
    </>
  )
}
