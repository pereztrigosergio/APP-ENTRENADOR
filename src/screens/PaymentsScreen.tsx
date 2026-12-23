import { useCallback, useEffect, useState } from 'react'
import { addPayment, deletePayGroup, deletePayment, loadPayGroups, loadPayments, myClients, savePayGroup } from '../lib/api'
import { friendlyError, todayIso, type ClientRow } from '../lib/helpers'
import { buildUnits, formatEuro, monthStart, monthTitle, parseAmount, paymentsOf, shiftMonth, sumAmount, type PayGroup, type Payment, type PayUnit } from '../lib/payments'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import Loading from '../components/Loading'

type Filter = 'todos' | 'sin' | 'pagados'
type Form = { date: string; amount: string; month: string; note: string }
type GroupEd = { id: string | null; name: string; ids: string[] }

const dayLabel = (iso: string) => { const [, m, d] = iso.split('-').map(Number); return d + ' ' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][m - 1] }

/** Quién ha pagado cada mes, con fecha y cantidad; las parejas o tríos con oferta se apuntan juntos. */
export default function PaymentsScreen() {
  const [clients, setClients] = useState<ClientRow[] | null>(null)
  const [groups, setGroups] = useState<PayGroup[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [period, setPeriod] = useState(() => monthStart(todayIso()))
  const [filter, setFilter] = useState<Filter>('todos')
  const [adding, setAdding] = useState<string | null>(null)
  const [form, setForm] = useState<Form>({ date: todayIso(), amount: '', month: monthStart(todayIso()).slice(0, 7), note: '' })
  const [groupEd, setGroupEd] = useState<GroupEd | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [c, g, p] = await Promise.all([myClients(), loadPayGroups(), loadPayments()])
      setClients(c.filter(x => x.status === 'accepted')); setGroups(g); setPayments(p); setError(null)
    } catch (e) { setError(friendlyError((e as Error).message) + ' Si dice que no existe la tabla, falta ejecutar b52.sql en Supabase.') }
  }, [])
  useEffect(() => { void load() }, [load])

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(null)
    try { await fn(); await load() } catch (e) { setError(friendlyError((e as Error).message)) }
    setBusy(false)
  }

  if (clients === null) return error ? <p className="msg error" role="alert">{error}</p> : <Loading />

  const units = buildUnits(clients, groups)
  const status = units.map(u => { const ps = paymentsOf(u, payments, period); return { u, ps, paid: ps.length > 0, total: sumAmount(ps) } })
  const shown = status.filter(s => filter === 'todos' || (filter === 'pagados' ? s.paid : !s.paid))
  const paidCount = status.filter(s => s.paid).length
  const collected = sumAmount(status.flatMap(s => s.ps))

  function openForm(u: PayUnit) {
    setAdding(u.key)
    setForm({ date: todayIso(), amount: '', month: period.slice(0, 7), note: '' })
  }
  function savePayment(u: PayUnit) {
    const amount = parseAmount(form.amount)
    if (amount === null) return setError('Pon la cantidad con números, por ejemplo 80 o 45,50.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || !/^\d{4}-\d{2}$/.test(form.month)) return setError('Revisa la fecha y el mes.')
    void run(async () => {
      await addPayment({ client_id: u.clientId, group_id: u.groupId, paid_on: form.date, amount, period: form.month + '-01', note: form.note.trim() })
      setAdding(null)
    })
  }
  function removePayment(p: Payment) {
    setAsk({ title: '¿Borrar este pago?', text: formatEuro(p.amount) + ' del ' + dayLabel(p.paid_on) + '.', confirmLabel: 'Borrar pago', danger: true, run: () => deletePayment(p.id) })
  }
  async function confirm() {
    if (!ask) return
    const current = ask; setAsk(null)
    await run(current.run)
  }

  const takenByOther = (id: string) => groups.some(g => g.id !== groupEd?.id && g.members.includes(id))
  function saveGroup() {
    if (!groupEd) return
    if (groupEd.ids.length < 2) return setError('Una pareja o trío necesita al menos 2 personas.')
    void run(async () => { await savePayGroup(groupEd.id, groupEd.name.trim(), groupEd.ids); setGroupEd(null) })
  }
  function removeGroup(g: PayGroup) {
    if (payments.some(p => p.group_id === g.id)) return setError('Este grupo tiene pagos apuntados, así que no se puede deshacer. Si cambia la pareja, edítalo y cambia las personas.')
    setAsk({ title: '¿Deshacer el grupo?', text: 'Sus personas volverán a pagar por separado.', confirmLabel: 'Deshacer grupo', danger: true, run: () => deletePayGroup(g.id) })
  }

  return (
    <>
      <p className="eyebrow">CONTROL DE PAGOS</p>
      <h1 className="brand">Pagos</h1>
      <p className="muted small-text" style={{ marginTop: 0 }}>Solo para apuntar quién te ha pagado. No se cobra nada desde la app.</p>

      <div className="wk" style={{ marginBottom: 8 }}>
        <button onClick={() => setPeriod(shiftMonth(period, -1))} aria-label="Mes anterior">‹</button>
        <button aria-current="true">{monthTitle(period)}</button>
        <button onClick={() => setPeriod(shiftMonth(period, 1))} aria-label="Mes siguiente">›</button>
      </div>
      <p className="lastinfo" style={{ marginTop: 0 }}><b>{paidCount} de {units.length}</b> han pagado · cobrado: <b>{formatEuro(collected)}</b></p>
      <div className="chipset" style={{ marginBottom: 8 }}>
        {([['todos', 'Todos'], ['sin', 'Sin pagar'], ['pagados', 'Pagados']] as [Filter, string][]).map(([k, l]) => <button type="button" key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      {error && <p className="msg error" role="alert">{error}</p>}

      {units.length === 0 && <p className="muted">Todavía no tienes clientes aceptados.</p>}
      {shown.map(({ u, ps, paid, total }) => (
        <section className="fcard" key={u.key}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <div>
              <b>{u.label}</b>
              {u.kind === 'group' && <small className="muted" style={{ display: 'block' }}>{u.names.length === 2 ? 'Pareja' : u.names.length === 3 ? 'Trío' : 'Grupo'} · {u.names.join(', ')}</small>}
            </div>
            <span className={paid ? 'lasttag' : 'muted small-text'} style={paid ? { margin: 0 } : undefined}>{paid ? 'Pagado · ' + formatEuro(total) : 'Sin pagar'}</span>
          </div>
          {ps.map(p => (
            <p key={p.id} className="muted small-text" style={{ margin: '6px 0 0', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>{dayLabel(p.paid_on)} · {formatEuro(p.amount)}{p.note ? ' · ' + p.note : ''}</span>
              <button className="small danger" disabled={busy} onClick={() => removePayment(p)}>Borrar</button>
            </p>
          ))}
          {adding === u.key ? (
            <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
              <label>Cantidad (€)<input className="otherreps" inputMode="decimal" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder={u.kind === 'group' ? 'Total de la pareja o trío' : 'Ej. 80'} /></label>
              <label>Fecha en que pagó<input className="otherreps" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></label>
              <label>Mes que cubre<input className="otherreps" type="month" value={form.month} onChange={e => setForm({ ...form, month: e.target.value })} /></label>
              <label>Nota (opcional)<input className="otherreps" value={form.note} maxLength={80} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Bizum, efectivo, oferta…" /></label>
              <div className="actions end">
                <button className="small" onClick={() => setAdding(null)}>Cancelar</button>
                <button className="small primary" disabled={busy} onClick={() => savePayment(u)}>Guardar pago</button>
              </div>
            </div>
          ) : (
            <button className="small" style={{ marginTop: 10 }} onClick={() => openForm(u)}>+ Apuntar pago</button>
          )}
        </section>
      ))}

      <h2 className="sec-title" style={{ marginTop: 24 }}>PAREJAS Y TRÍOS</h2>
      {groups.length === 0 && !groupEd && <p className="muted small-text">Si dos o tres clientes pagan juntos (por una oferta, por ejemplo), júntalos para apuntar un solo pago.</p>}
      {groups.map(g => (
        <section className="fcard" key={g.id}>
          <b>{g.name.trim() || g.members.map(id => clients.find(c => c.client_id === id)?.name).filter(Boolean).join(' + ')}</b>
          <small className="muted" style={{ display: 'block' }}>{g.members.map(id => clients.find(c => c.client_id === id)?.name).filter(Boolean).join(', ')}</small>
          <div className="actions" style={{ marginTop: 8 }}>
            <button className="small" onClick={() => setGroupEd({ id: g.id, name: g.name, ids: g.members })}>Editar</button>
            <button className="small danger" onClick={() => removeGroup(g)}>Deshacer</button>
          </div>
        </section>
      ))}
      {groupEd ? (
        <section className="fcard" style={{ display: 'grid', gap: 8 }}>
          <label>Nombre (opcional)<input className="otherreps" value={groupEd.name} maxLength={40} onChange={e => setGroupEd({ ...groupEd, name: e.target.value })} placeholder="Ej. Pareja oferta Navidad" /></label>
          <p className="label" style={{ margin: 0 }}>Quién paga junto</p>
          {clients.filter(c => !takenByOther(c.client_id)).map(c => (
            <label key={c.client_id} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={groupEd.ids.includes(c.client_id)} onChange={() => setGroupEd({ ...groupEd, ids: groupEd.ids.includes(c.client_id) ? groupEd.ids.filter(x => x !== c.client_id) : [...groupEd.ids, c.client_id] })} />
              {c.name}
            </label>
          ))}
          <div className="actions end">
            <button className="small" onClick={() => setGroupEd(null)}>Cancelar</button>
            <button className="small primary" disabled={busy} onClick={saveGroup}>Guardar grupo</button>
          </div>
        </section>
      ) : (
        <button className="btn" style={{ width: '100%' }} onClick={() => setGroupEd({ id: null, name: '', ids: [] })}>+ Nueva pareja o trío</button>
      )}
      {ask && <ConfirmDialog ask={ask} onConfirm={() => void confirm()} onCancel={() => setAsk(null)} />}
    </>
  )
}
