import { parseNote } from '../lib/methods'
import { useEffect, useState } from 'react'
import { clientSessionSets } from '../lib/api'
import { useBackNav } from '../lib/useBackNav'
import TopBar from '../components/TopBar'
import Loading from '../components/Loading'
import { diffLabels, FEELINGS, formatDay, formatKg, sessionDay, setLogged, setsTotals, formatSetDone, type DetailSet, type SessionRow } from '../lib/helpers'

const Chevron = ({ up }: { up: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
)

export default function SessionDetail({ row, client, onBack }: { row: SessionRow; client: { name: string }; onBack: () => void }) {
  const [sets, setSets] = useState<DetailSet[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState<string[]>([])
  useBackNav(onBack)

  useEffect(() => {
    clientSessionSets(row.log_id as string)
      .then(r => { setSets(r); setOpen(Array.from(new Set(r.map(x => x.item_id)))) })
      .catch(e => setError((e as Error).message))
  }, [row.log_id])

  const k = sessionDay(row)
  const feeling = FEELINGS.find(f => f[0] === row.feeling)
  const items = sets ? Array.from(new Set(sets.map(s => s.item_id))) : []

  return (
    <div className="slide">
      <TopBar back="Progreso" onBack={onBack} />
      <p className="eyebrow">{client.name.toUpperCase()} · PROGRESO</p>
      <h1 className="brand" style={{ fontSize: '1.4rem' }}>{row.title}</h1>
      <p className="lead">{client.name}{k ? ' · ' + formatDay(k) : ''}</p>
      {error && <p className="msg error" role="alert">{error}</p>}

      {row.status === 'done' && feeling && (
        <div className="feelcard">
          <small>SENSACIÓN DEL CLIENTE</small>
          <div className="feelrow"><b>{feeling[2]}</b><span className="dots">{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= feeling[0] ? 'on' : ''} />)}</span></div>
          {row.feeling_note && <p>{row.feeling_note}</p>}
        </div>
      )}
      {row.status !== 'done' && <p className="hint">Esta sesión aún no está terminada.</p>}
      {sets === null && !error && <Loading />}
      {sets && sets.length === 0 && <p className="hint">El cliente todavía no ha empezado esta sesión.</p>}

      {sets && sets.length > 0 && (
        <div className="stats3">
          <div className="stat"><small>Series</small><b>{sets.filter(setLogged).length}/{sets.length}</b></div>
          <div className="stat"><small>Volumen</small><b>{formatKg(setsTotals(sets).kg)} kg</b></div>
          <div className="stat"><small>Marcas</small><b>{new Set(sets.filter(x => x.is_pr).map(x => x.item_id)).size}</b></div>
        </div>
      )}
      {items.map(id => {
        const rows = sets!.filter(s => s.item_id === id)
        const head = rows[0]
        const isOpen = open.includes(id)
        const done = rows.filter(setLogged).length
        const pr = rows.filter(r => r.is_pr && r.weight_done !== null).reduce((a, r) => Math.max(a, r.weight_done ?? 0), 0)
        return (
          <section className="ex" style={{ margin: '0 -20px' }} key={id}>
            <button className="ex-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? open.filter(x => x !== id) : [...open, id])}>
              <span>
                <span className="ex-name">{head.exercise_name}</span>
                <span className="ex-meta">
                  {head.is_variant ? 'Variante de ' + head.prescribed_exercise + ' · ' : ''}{done}/{rows.length} series
                  {pr > 0 && <> · <span className="pr">Marca nueva: {formatKg(pr)} kg</span></>}
                </span>
              </span>
              <Chevron up={isOpen} />
            </button>
            {isOpen && (
              <div className="ex-body">
                {parseNote(head.note).text && <div className="ex-info"><div className="nota"><b>Tu nota · </b>{parseNote(head.note).text}</div></div>}
                <div className="dset dhead"><span>SERIE</span><span>PAUTA</span><span>HECHO</span></div>
                {rows.map(r => (
                  <div className="dset" key={r.set_number}>
                    <span className="setn">{r.set_number}</span>
                    <span className="last">{r.prescribed_reps === null ? 'Extra' : r.prescribed_reps + (r.prescribed_weight !== null ? ' × ' + formatKg(r.prescribed_weight) + ' kg' : '')}</span>
                    {setLogged(r) ? (
                      <span className="doneval">
                        {formatSetDone(r)}{' '}
                        {!r.done && <small className="muted">(sin marcar ✓)</small>}{' '}
                        {diffLabels(r).map(d => <small key={d.text} className={'diff-' + d.kind}>{d.text} </small>)}
                      </span>
                    ) : <span className="last">No hecha</span>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}
