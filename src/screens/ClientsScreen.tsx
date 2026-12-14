import { useCallback, useEffect, useState } from 'react'
import { clientSessions, myClients, removeLink, requestClient } from '../lib/api'
import { normalizePublicId, weekSummary, type ClientRow } from '../lib/helpers'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import Loading from '../components/Loading'
import TodayCard from '../components/TodayCard'

export default function ClientsScreen({ onOpen }: { onOpen: (c: ClientRow) => void }) {
  const [rows, setRows] = useState<ClientRow[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [idInput, setIdInput] = useState('')
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [summaries, setSummaries] = useState<Record<string, string>>({})

  const load = useCallback(async () => {
    try {
      const r = await myClients()
      setRows(r)
      r.filter(x => x.status === 'accepted').forEach(x =>
        clientSessions(x.client_id).then(s => setSummaries(prev => ({ ...prev, [x.client_id]: weekSummary(s) }))).catch(() => undefined))
    } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) }
  }, [])
  useEffect(() => { void load() }, [load])

  function send(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    const id = normalizePublicId(idInput)
    if (!id) return setMsg({ kind: 'error', text: 'ID no válido. Tiene este formato: #A7K29' })
    setAsk({
      title: '¿Enviar solicitud?',
      text: 'Se la enviarás al cliente con el ID ' + id + '. Tendrá que aceptarla para que sea tu cliente.',
      confirmLabel: 'Enviar solicitud',
      run: async () => {
        await requestClient(id)
        setIdInput(''); setAdding(false)
        setMsg({ kind: 'info', text: 'Solicitud enviada. El cliente tiene que aceptarla.' })
      }
    })
  }

  async function confirm() {
    if (!ask) return
    const current = ask
    setAsk(null)
    try { await current.run(); await load() } catch (err) { setMsg({ kind: 'error', text: (err as Error).message }) }
  }

  const accepted = (rows ?? []).filter(r => r.status === 'accepted')
  const pending = (rows ?? []).filter(r => r.status === 'pending')

  return (
    <>
      <h1 className="brand">Clientes</h1>
      <button className="btn btn-main" style={{ width: '100%' }} onClick={() => setAdding(a => !a)}>{adding ? 'Cerrar' : '+ Añadir cliente'}</button>
      {adding && (
        <form onSubmit={send} className="addform" style={{ marginTop: 12 }}>
          <label>ID del cliente
            <input value={idInput} onChange={e => setIdInput(e.target.value)} placeholder="#A7K29" autoCapitalize="characters" autoComplete="off" />
          </label>
          <button className="primary">Enviar solicitud</button>
        </form>
      )}
      {msg && <p className={'msg ' + msg.kind} role={msg.kind === 'error' ? 'alert' : undefined} style={{ marginTop: 12 }}>{msg.text}</p>}

      {accepted.length > 0 && <TodayCard rows={accepted} onOpen={onOpen} />}

      <section className="block cgrid">
        {rows === null && !msg && <Loading />}
        {rows && rows.length === 0 && <p className="hint">Aún no tienes clientes. Pídele a uno su ID y envíale una solicitud.</p>}
        {accepted.map(r => (
          <button className="clientcard" key={r.link_id} onClick={() => onOpen(r)}>
            <span>
              <span className="card-main" style={{ display: 'block' }}>{r.name}</span>
              <span className="muted small-text">{summaries[r.client_id] ?? '…'}</span>
            </span>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
          </button>
        ))}
      </section>

      {pending.length > 0 && (
        <>
          <p className="sec-title">SOLICITUDES PENDIENTES</p>
          <section className="block" style={{ marginTop: 0 }}>
            {pending.map(r => (
              <div className="card row" key={r.link_id}>
                <div>
                  <p className="card-main" style={{ margin: 0 }}>{r.name}</p>
                  <p className="muted small-text" style={{ margin: 0 }}>{r.public_id} · esperando respuesta</p>
                </div>
                <button className="small danger" onClick={() => setAsk({
                  title: '¿Cancelar la solicitud?',
                  text: 'Se cancelará la solicitud enviada a ' + r.name + '.',
                  confirmLabel: 'Cancelar solicitud',
                  danger: true,
                  run: () => removeLink(r.link_id)
                })}>Cancelar</button>
              </div>
            ))}
          </section>
        </>
      )}
      {ask && <ConfirmDialog ask={ask} onConfirm={confirm} onCancel={() => setAsk(null)} />}
    </>
  )
}
