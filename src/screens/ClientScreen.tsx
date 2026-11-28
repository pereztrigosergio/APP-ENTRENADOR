import { useState } from 'react'
import ProgramScreen from './ProgramScreen'
import ProgressScreen from './ProgressScreen'

export default function ClientScreen({ client, onBack }: { client: { id: string; name: string }; onBack: () => void }) {
  const [tab, setTab] = useState<'programa' | 'progreso'>('programa')
  return (
    <>
      <button className="link back" onClick={onBack}>← Clientes</button>
      <h1 className="brand">{client.name}</h1>
      <div className="wk">
        <button aria-current={tab === 'programa' ? 'true' : undefined} onClick={() => setTab('programa')}>Programa</button>
        <button aria-current={tab === 'progreso' ? 'true' : undefined} onClick={() => setTab('progreso')}>Progreso</button>
      </div>
      <div style={{ height: 16 }} />
      {tab === 'programa' ? <ProgramScreen client={client} onBack={onBack} embedded /> : <ProgressScreen client={client} />}
    </>
  )
}
