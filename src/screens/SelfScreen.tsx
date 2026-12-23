import { useEffect, useState } from 'react'
import { ensureSelfClient } from '../lib/api'
import { memory } from '../lib/memory'
import type { ClientRow } from '../lib/helpers'
import type { Profile } from '../lib/supabase'
import Loading from '../components/Loading'
import ClientScreen from './ClientScreen'
import TrainingScreen from './TrainingScreen'

type Mode = 'entrenar' | 'programar'

/** Zona personal del entrenador: se programa y entrena a sí mismo, sin contar como cliente. */
export default function SelfScreen({ profile }: { profile: Profile }) {
  const [mode, setModeState] = useState<Mode>(() => (memory.get('selfmode') === 'programar' ? 'programar' : 'entrenar'))
  const setMode = (m: Mode) => { memory.set('selfmode', m); setModeState(m) }
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    ensureSelfClient().then(() => setReady(true), e => setError((e as Error).message))
  }, [])

  const row: ClientRow = { link_id: '', client_id: profile.id, name: 'Yo', public_id: profile.public_id, status: 'accepted', birth_date: null, height_cm: null, goals: null, experience: null, injuries: null }

  if (error) {
    return (
      <>
        <h1 className="brand">Yo</h1>
        <p className="msg error" role="alert">{error}. Si dice que no existe la función, falta ejecutar b51.sql en Supabase.</p>
      </>
    )
  }
  if (!ready) return <Loading />
  if (mode === 'programar') return <ClientScreen row={row} self onBack={() => setMode('entrenar')} />
  return (
    <>
      <div className="wk" style={{ marginBottom: 8 }}>
        <button aria-current="true">Entrenar</button>
        <button onClick={() => setMode('programar')}>Programar</button>
      </div>
      <TrainingScreen self />
    </>
  )
}
