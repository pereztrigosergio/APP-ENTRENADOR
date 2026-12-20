import { useCallback, useEffect, useState } from 'react'
import { createWeek, listExercises, loadWeeks } from '../lib/api'
import { formatSets, groupLabel, monthWeeks, plannedVolume, todayIso, weekEnd, weekLabel, type Exercise, type Week } from '../lib/helpers'
import WeekDetail from './WeekDetail'
import Loading from '../components/Loading'
import { memory } from '../lib/memory'

const Arrow = ({ left }: { left: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={left ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} /></svg>
)

/** Programa del cliente por meses: cada mes lista sus semanas con fechas; al tocar una se abre la semana. */
export default function ProgramScreen({ client, onDeep }: { client: { id: string; name: string }; onBack?: () => void; embedded?: boolean; onDeep?: (open: boolean) => void }) {
  const [weeks, setWeeks] = useState<Week[] | null>(null)
  const [exercises, setExercises] = useState<Exercise[]>([])
  const [month, setMonthState] = useState(() => {
    const saved = memory.get('month:' + client.id)
    if (saved) { const [yy, mm] = saved.split('-').map(Number); return new Date(yy, mm - 1, 1) }
    const t = new Date()
    return new Date(t.getFullYear(), t.getMonth(), 1)
  })
  const setMonth = (d: Date) => { memory.set('month:' + client.id, d.getFullYear() + '-' + (d.getMonth() + 1)); setMonthState(d) }
  const [openId, setOpenId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(async () => {
    try {
      const [w, ex] = await Promise.all([loadWeeks(client.id), listExercises()])
      setWeeks(w)
      setExercises(ex)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [client.id])
  useEffect(() => { void reload() }, [reload])

  const isOpen = weeks?.some(w => w.id === openId) ?? false
  useEffect(() => { onDeep?.(isOpen); return () => onDeep?.(false) }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!weeks) return error ? <p className="msg error" role="alert">{error}</p> : <Loading />

  const y = month.getFullYear()
  const m = month.getMonth()
  const label = month.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }).replace(/^./, c => c.toUpperCase())
  const openWeek = weeks.find(w => w.id === openId) ?? null

  if (openWeek) {
    return <WeekDetail client={client} week={openWeek} weeks={weeks} exercises={exercises} setExercises={setExercises}
      monthLabel={label} reload={reload} onBack={() => setOpenId(null)} />
  }

  const byStart = new Map(weeks.map(w => [w.starts_on, w]))
  const cal = monthWeeks(y, m).map(c => ({ ...c, week: byStart.get(c.start) }))
  const programmed = cal.filter(c => c.week)
  const totalSets = programmed.reduce((a, c) => a + (c.week as Week).program_sessions.reduce((b, s) => b + s.program_items.reduce((d, i) => d + i.sets, 0), 0), 0)
  const today = todayIso()
  const nextNumber = Math.max(0, ...weeks.map(w => w.week_number)) + 1
  const last = weeks.length > 0 ? weeks.reduce((a, b) => (b.starts_on > a.starts_on ? b : a)) : null
  const lastInMonth = last ? cal.some(c => c.week?.id === last.id) : true

  async function program(start: string) {
    setError(null)
    try {
      const id = await createWeek(client.id, nextNumber, start)
      await reload()
      setOpenId(id)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <>
      <div className="calhead">
        <div>
          <h2 style={{ fontSize: '1.3rem' }}>{label}</h2>
          <span className="muted small-text">{programmed.length} {programmed.length === 1 ? 'semana programada' : 'semanas programadas'} · {formatSets(totalSets)} series</span>
        </div>
        <div>
          <button className="iconbtn" aria-label="Mes anterior" onClick={() => setMonth(new Date(y, m - 1, 1))}><Arrow left /></button>
          <button className="iconbtn" aria-label="Mes siguiente" onClick={() => setMonth(new Date(y, m + 1, 1))}><Arrow left={false} /></button>
        </div>
      </div>
      {last && (
        <p className="muted lastinfo">Última semana programada: <b>semana {last.week_number}</b> ({weekLabel(last.starts_on, weekEnd(last.starts_on))}) · {last.visible ? 'visible para el cliente' : 'en borrador'}
          {!lastInMonth && <> · <button className="small" onClick={() => { const [yy, mm] = last.starts_on.split('-').map(Number); setMonth(new Date(yy, mm - 1, 1)) }}>Ir a ella</button></>}
        </p>
      )}
      {error && <p className="msg error" role="alert">{error}</p>}

      <div className="block" style={{ marginTop: 12 }}>
        {cal.map(c => {
          const now = today >= c.start && today <= c.end
          if (!c.week) {
            return (
              <div className="wkempty" key={c.start}>
                <div><b>{weekLabel(c.start, c.end)}</b><small>Sin programar{now ? ' · esta semana' : ''}</small></div>
                <button className="btn btn-main" onClick={() => program(c.start)}>+ Programar</button>
              </div>
            )
          }
          const w = c.week
          const sets = w.program_sessions.reduce((a, s) => a + s.program_items.reduce((b, i) => b + i.sets, 0), 0)
          const top = plannedVolume(w.program_sessions, exercises).slice(0, 2).map(r => groupLabel(r.muscle_group) + ' ' + formatSets(r.sets_done)).join(' · ')
          return (
            <button className={'wkcard' + (now ? ' now' : '')} key={w.id} onClick={() => setOpenId(w.id)}>
              <span>
                <b>{weekLabel(c.start, c.end)}{now && <span className="today" style={{ marginLeft: 8 }}>Esta semana</span>}{last && w.id === last.id && <span className="lasttag">Última</span>}</b>
                <small>{w.program_sessions.length} {w.program_sessions.length === 1 ? 'sesión' : 'sesiones'} · {formatSets(sets)} series</small>
                {top && <small>{top}</small>}
              </span>
              <span className={'state ' + (w.visible ? 'state-done' : 'state-draft')}>{w.visible ? 'Visible ✓' : 'Borrador'}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}
