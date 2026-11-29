import { useState } from 'react'
import { removeLink } from '../lib/api'
import type { ClientRow } from '../lib/helpers'
import { useBackNav } from '../lib/useBackNav'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import ProgramScreen from './ProgramScreen'
import ProgressScreen from './ProgressScreen'
import SharedData from './SharedData'

type Tab = 'programa' | 'progreso' | 'datos'

export default function ClientScreen({ row, onBack }: { row: ClientRow; onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('programa')
  const [ask, setAsk] = useState<Ask | null>(null)
  const [error, setError] = useState<string | null>(null)
  useBackNav(onBack)
  const client = { id: row.client_id, name: row.name }

  async function confirm() {
    if (!ask) return
    const current = ask
    setAsk(null)
    try { await current.run(); onBack() } catch (e) { setError((e as Error).message) }
  }

  const tabs: [Tab, string][] = [['programa', 'Programa'], ['progreso', 'Progreso'], ['datos', 'Datos']]

  return (
    <>
      <button className="link back" onClick={onBack}>← Clientes</button>
      <h1 className="brand">{row.name}</h1>
      <div className="wk">
        {tabs.map(([k, l]) => (
          <button key={k} aria-current={tab === k ? 'true' : undefined} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      <div style={{ height: 16 }} />
      {tab === 'programa' && <ProgramScreen client={client} onBack={onBack} embedded />}
      {tab === 'progreso' && <ProgressScreen client={client} />}
      {tab === 'datos' && (
        <>
          <p className="muted small-text">ID: {row.public_id}</p>
          <SharedData r={row} />
          {error && <p className="msg error" role="alert">{error}</p>}
          <button className="small danger" style={{ marginTop: 24 }} onClick={() => setAsk({
            title: '¿Quitar cliente?',
            text: 'Dejarás de entrenar a ' + row.name + ' y no verás sus datos.',
            confirmLabel: 'Quitar cliente',
            danger: true,
            run: () => removeLink(row.link_id)
          })}>Quitar cliente</button>
        </>
      )}
      {ask && <ConfirmDialog ask={ask} onConfirm={confirm} onCancel={() => setAsk(null)} />}
    </>
  )
}
