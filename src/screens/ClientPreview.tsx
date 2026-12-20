import { useEffect, useState } from 'react'
import { clientProgramPreview } from '../lib/api'
import { normalizeProgram } from '../lib/program'
import { weekEnd, weekLabel, type ProgWeek } from '../lib/helpers'
import { APP_VERSION } from '../version'
import SubScreen from '../components/SubScreen'
import Loading from '../components/Loading'

/** Lo que recibe el cliente: semanas mostradas, sesiones y ejercicios. Solo lectura. */
export default function ClientPreview({ client, onBack }: { client: { id: string; name: string }; onBack: () => void }) {
  const [weeks, setWeeks] = useState<ProgWeek[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    clientProgramPreview(client.id).then(w => setWeeks(normalizeProgram(w)), e => setError((e as Error).message))
  }, [client.id])
  const nSessions = weeks ? weeks.reduce((n, w) => n + w.sessions.length, 0) : 0
  return (
    <SubScreen back="Cliente" onBack={onBack}>
      <p className="eyebrow">VISTA DE {client.name.toUpperCase()}</p>
      <h1 className="brand">Así lo ve tu cliente</h1>
      {error && <p className="msg error" role="alert">{error}. Si dice que no existe la función, falta ejecutar b43.sql en Supabase.</p>}
      {!weeks && !error && <Loading />}
      {weeks && (
        <>
          <p className="muted small-text" style={{ marginTop: 0 }}>Versión {APP_VERSION} · {weeks.length} {weeks.length === 1 ? 'semana' : 'semanas'}, {nSessions} {nSessions === 1 ? 'sesión' : 'sesiones'} recibidas</p>
          {weeks.length === 0 && <p className="muted">No tiene ninguna semana visible. Activa «Mostrar al cliente» en la semana.</p>}
          {weeks.map(w => (
            <section className="fcard" key={w.id}>
              <p className="sec-title" style={{ margin: '0 0 8px' }}>SEMANA {w.week_number} · {weekLabel(w.starts_on, weekEnd(w.starts_on))}</p>
              {w.sessions.length === 0 && <p className="muted small-text">Sin sesiones.</p>}
              {w.sessions.map(s => (
                <div key={s.id} style={{ marginBottom: 10 }}>
                  <b>{s.title}</b>
                  {s.items.length === 0 ? <p className="muted small-text" style={{ margin: '2px 0' }}>Sin ejercicios (el cliente verá la sesión vacía).</p>
                    : s.items.map(i => <p key={i.id} className="muted small-text" style={{ margin: '2px 0' }}>{i.exercise_name} · {i.sets}×{i.reps}</p>)}
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </SubScreen>
  )
}
