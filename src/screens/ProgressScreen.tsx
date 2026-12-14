import { useEffect, useState } from 'react'
import { clientSessions } from '../lib/api'
import { groupByWeek, type SessionRow } from '../lib/helpers'
import SessionDetail from './SessionDetail'
import OverviewPanel from './OverviewPanel'
import Loading from '../components/Loading'
import { memory } from '../lib/memory'
import MonthsView from './MonthsView'
import ChartsPanel from './ChartsPanel'

export default function ProgressScreen({ client, onDeep }: { client: { id: string; name: string }; onDeep?: (open: boolean) => void }) {
  const [sessions, setSessions] = useState<SessionRow[] | null>(null)
  const [view, setView] = useState<'resumen' | 'semanas' | 'graficas'>(() => (['resumen', 'semanas', 'graficas'].includes(memory.get('pv:' + client.id) ?? '') ? memory.get('pv:' + client.id) as 'resumen' : 'resumen'))
  const [detail, setDetail] = useState<SessionRow | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    clientSessions(client.id)
      .then(rows => {
        setSessions(rows)
      })
      .catch(e => setError((e as Error).message))
  }, [client.id])

  useEffect(() => { onDeep?.(!!detail); return () => onDeep?.(false) }, [!!detail]) // eslint-disable-line react-hooks/exhaustive-deps

  if (detail) return <SessionDetail row={detail} client={client} onBack={() => setDetail(null)} />
  if (error) return <p className="msg error" role="alert">{error}</p>
  if (!sessions) return <Loading />

  const weeks = groupByWeek(sessions)
  if (weeks.length === 0) {
    return <p className="hint">Aquí verás el progreso cuando publiques una semana al cliente (botón «Mostrar al cliente» en la pestaña Programa).</p>
  }

  return (
    <>
      <div className="seg wide3" role="group" aria-label="Vista">
        <button aria-pressed={view === 'resumen'} onClick={() => { memory.set('pv:' + client.id, 'resumen'); setView('resumen') }}>Resumen</button>
        <button aria-pressed={view === 'semanas'} onClick={() => { memory.set('pv:' + client.id, 'semanas'); setView('semanas') }}>Meses</button>
        <button aria-pressed={view === 'graficas'} onClick={() => { memory.set('pv:' + client.id, 'graficas'); setView('graficas') }}>Gráficas</button>
      </div>

      {view === 'graficas' && <ChartsPanel clientId={client.id} />}
      {view === 'resumen' && <OverviewPanel clientId={client.id} sessions={sessions} />}

      {view === 'semanas' && <MonthsView sessions={sessions} clientId={client.id} onOpen={setDetail} />}
    </>
  )
}
