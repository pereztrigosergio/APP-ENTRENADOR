import { useState } from 'react'
import { removeLink } from '../lib/api'
import { memory } from '../lib/memory'
import TopBar from '../components/TopBar'
import type { ClientRow } from '../lib/helpers'
import { useBackNav } from '../lib/useBackNav'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import ProgramScreen from './ProgramScreen'
import ProgressScreen from './ProgressScreen'
import SharedData from './SharedData'
import MeasuresView from './MeasuresView'
import TrainingScreen from './TrainingScreen'
import SubScreen from '../components/SubScreen'

type Tab = 'programa' | 'progreso' | 'datos'

export default function ClientScreen({ row, onBack, self = false }: { row: ClientRow; onBack: () => void; self?: boolean }) {
  const [tab, setTabState] = useState<Tab>(() => (memory.get('tab:' + row.client_id) as Tab) ?? 'programa')
  const setTab = (t: Tab) => { memory.set('tab:' + row.client_id, t); setTabState(t) }
  const [ask, setAsk] = useState<Ask | null>(null)
  const [deep, setDeep] = useState(false)
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useBackNav(onBack)
  const client = { id: row.client_id, name: row.name }

  async function confirm() {
    if (!ask) return
    const current = ask
    setAsk(null)
    try { await current.run(); onBack() } catch (e) { setError((e as Error).message) }
  }

  const tabs: [Tab, string][] = self ? [['programa', 'Programa'], ['progreso', 'Progreso']] : [['programa', 'Programa'], ['progreso', 'Progreso'], ['datos', 'Datos']]
  const shown: Tab = self && tab === 'datos' ? 'programa' : tab

  if (preview) return <SubScreen back="Cliente" onBack={() => setPreview(false)}><TrainingScreen preview={{ clientId: client.id, name: client.name, onExit: () => setPreview(false) }} /></SubScreen>

  return (
    <>
      {!deep && (
        <>
          <TopBar back={self ? 'Entrenar' : 'Clientes'} onBack={onBack} />
          <p className="eyebrow">{self ? 'MI PROGRAMACIÓN' : 'CLIENTE'}</p>
          <h1 className="brand">{row.name}</h1>
          {!self && <button className="small" style={{ marginBottom: 8 }} onClick={() => setPreview(true)}>Ver como cliente</button>}
          <div className="wk">
            {tabs.map(([k, l]) => (
              <button key={k} aria-current={shown === k ? 'true' : undefined} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          <div style={{ height: 16 }} />
        </>
      )}
      {shown === 'programa' && <ProgramScreen client={client} onBack={onBack} embedded onDeep={setDeep} />}
      {shown === 'progreso' && <ProgressScreen client={client} onDeep={setDeep} />}
      {shown === 'datos' && (
        <>
          <div className="ficha-head">
            <span className="avatar" aria-hidden="true">{row.name.trim().charAt(0).toUpperCase()}</span>
            <span><b>{row.name}</b><small>{row.public_id}</small></span>
          </div>
          <section className="fcard">
            <p className="sec-title" style={{ margin: '0 0 8px' }}>DATOS PERSONALES</p>
            <SharedData r={row} />
          </section>
          <section className="fcard">
            <p className="sec-title" style={{ margin: '0 0 8px' }}>MEDIDAS CORPORALES</p>
            <MeasuresView clientId={row.client_id} />
          </section>
          {error && <p className="msg error" role="alert">{error}</p>}
          <button className="small danger" style={{ marginTop: 8 }} onClick={() => setAsk({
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
