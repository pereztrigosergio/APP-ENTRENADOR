import { useCallback, useEffect, useState } from 'react'
import { addExercises, createExercise, deleteExercise, deleteUnusedExercises, listExercises, updateExercise } from '../lib/api'
import { fold, groupLabel, MUSCLE_GROUPS, type Exercise } from '../lib/helpers'
import ConfirmDialog, { type Ask } from '../components/ConfirmDialog'
import HowTo from '../components/HowTo'
import ExThumb from '../components/ExThumb'
import LibraryBrowser from '../components/LibraryBrowser'
import { loadRefs } from '../lib/refs'

const ORDER = [...Object.keys(MUSCLE_GROUPS), 'sin_grupo']

function GroupPicker({ primary, secondary, onChange }: { primary: string | null; secondary: string[]; onChange: (p: string | null, s: string[]) => void }) {
  return (
    <div className="pickers">
      <div>
        <p className="label">Grupo principal</p>
        <div className="chipset">
          {Object.entries(MUSCLE_GROUPS).map(([k, l]) => (
            <button type="button" key={k} aria-pressed={primary === k}
              onClick={() => onChange(primary === k ? null : k, secondary.filter(x => x !== k))}>{l}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">También trabaja</p>
        <div className="chipset">
          {Object.entries(MUSCLE_GROUPS).filter(([k]) => k !== primary).map(([k, l]) => (
            <button type="button" key={k} aria-pressed={secondary.includes(k)}
              onClick={() => onChange(primary, secondary.includes(k) ? secondary.filter(x => x !== k) : [...secondary, k])}>{l}</button>
          ))}
        </div>
      </div>
    </div>
  )
}

const Chevron = ({ up }: { up: boolean }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} /></svg>
)

export default function ExercisesScreen() {
  const [list, setList] = useState<Exercise[] | null>(null)
  const [name, setName] = useState('')
  const [primary, setPrimary] = useState<string | null>(null)
  const [secondary, setSecondary] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string[]>([])
  const [editing, setEditing] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'error' | 'info'; text: string } | null>(null)
  const [ask, setAsk] = useState<Ask | null>(null)
  const [browser, setBrowser] = useState(false)
  const [how, setHow] = useState<string | null>(null)
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<string[]>([])

  const load = useCallback(async () => {
    try { setList(await listExercises()) } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) }
  }, [])
  useEffect(() => { void load() }, [load])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setMsg(null)
    if (name.trim() === '') return setMsg({ kind: 'error', text: 'Escribe el nombre del ejercicio' })
    try {
      await createExercise(name, primary, secondary)
      setName(''); setPrimary(null); setSecondary([]); setCreating(false)
      await load()
    } catch (err) {
      setMsg({ kind: 'error', text: (err as Error).message === 'Eso ya existe' ? 'Ya tienes un ejercicio con ese nombre' : (err as Error).message })
    }
  }

  async function change(x: Exercise, p: string | null, s: string[]) {
    setMsg(null)
    setList(prev => prev && prev.map(y => (y.id === x.id ? { ...y, muscle_group: p, secondary_groups: s } : y)))
    try { await updateExercise(x.id, { muscle_group: p, secondary_groups: s }) } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }); await load() }
  }

  async function pickNoPhoto() {
    const { byName } = await loadRefs()
    setPicked((list ?? []).filter(x => !byName.has(fold(x.name))).map(x => x.id))
  }

  function askDeleteMany() {
    const n = picked.length
    setAsk({
      title: '¿Borrar ' + n + (n === 1 ? ' ejercicio?' : ' ejercicios?'),
      text: 'Los que estén en algún programa, variante, plantilla o entrenamiento de un cliente NO se borrarán, para no perder datos. Los demás se quitan de tu lista.',
      confirmLabel: 'Borrar', danger: true,
      run: async () => {
        let deleted = 0, kept = 0
        for (let i = 0; i < picked.length; i += 100) {
          const r = await deleteUnusedExercises(picked.slice(i, i + 100))
          deleted += r[0]?.deleted ?? 0; kept += r[0]?.kept ?? 0
        }
        setPicked([]); setSelecting(false)
        setMsg({ kind: 'info', text: deleted + (deleted === 1 ? ' ejercicio borrado' : ' ejercicios borrados') + (kept > 0 ? '. ' + kept + ' se han conservado porque están en uso.' : '.') })
      }
    })
  }

  async function askAddAll() {
    const { list: refs } = await loadRefs()
    const have = new Set((list ?? []).map(x => fold(x.name)))
    const missing = refs.filter(e => !have.has(fold(e.name)))
    if (missing.length === 0) return setMsg({ kind: 'info', text: 'Ya tienes todos los ejercicios de la biblioteca con fotos.' })
    setAsk({
      title: '¿Añadir ' + missing.length + ' ejercicios?',
      text: 'Se añadirán a tu lista con su grupo muscular, y tendrán fotos en «Ver cómo se hace». Los que ya tienes no se tocan.',
      confirmLabel: 'Añadirlos',
      run: async () => {
        for (let i = 0; i < missing.length; i += 100) {
          await addExercises(missing.slice(i, i + 100).map(e => ({ name: e.name, muscle_group: e.group, secondary_groups: e.secondary })))
        }
        await load()
        setMsg({ kind: 'info', text: missing.length + ' ejercicios añadidos.' })
      }
    })
  }


  async function confirm() {
    if (!ask) return
    const current = ask
    setAsk(null)
    try { await current.run(); await load() } catch (e) { setMsg({ kind: 'error', text: (e as Error).message }) }
  }

  const searching = q.trim() !== ''
  const shown = (list ?? []).filter(x => !searching || fold(x.name).includes(fold(q)))
  const groups = ORDER.map(k => ({ key: k, items: shown.filter(x => (x.muscle_group ?? 'sin_grupo') === k) })).filter(g => g.items.length > 0)
  const toggle = (k: string) => setOpen(o => (o.includes(k) ? o.filter(x => x !== k) : [...o, k]))

  return (
    <>
      <h1 className="brand">Ejercicios</h1>
      <input className="search" type="search" placeholder="Buscar ejercicio" value={q} onChange={e => setQ(e.target.value)} aria-label="Buscar ejercicio" />
      <div className="actions wrap" style={{ marginTop: 12 }}>
        <button className="btn btn-main" onClick={() => setCreating(c => !c)}>{creating ? 'Cerrar' : '+ Ejercicio nuevo'}</button>
        <button className="btn" onClick={() => setBrowser(true)}>Biblioteca con fotos</button>
        <button className="btn" onClick={() => void askAddAll()}>Añadir toda la biblioteca con fotos</button>
        <button className="btn" onClick={() => { setSelecting(v => !v); setPicked([]) }}>{selecting ? 'Cancelar' : 'Borrar varios'}</button>
      </div>
      {selecting && (
        <div className="selbar">
          <b>{picked.length} seleccionados</b>
          <button className="small" onClick={() => setPicked(shown.map(x => x.id))}>Todos los que se ven</button>
          <button className="small" onClick={() => void pickNoPhoto()}>Los que no tienen foto</button>
          <button className="small" onClick={() => setPicked([])}>Ninguno</button>
          <button className="small danger" disabled={picked.length === 0} onClick={askDeleteMany}>Borrar</button>
        </div>
      )}

      {creating && (
        <form onSubmit={add} className="addform" style={{ marginTop: 12 }}>
          <label>Nombre
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Sentadilla con barra" autoComplete="off" />
          </label>
          <GroupPicker primary={primary} secondary={secondary} onChange={(p, s) => { setPrimary(p); setSecondary(s) }} />
          <button className="primary">Guardar ejercicio</button>
        </form>
      )}

      {msg && <p className={'msg ' + msg.kind} role={msg.kind === 'error' ? 'alert' : undefined} style={{ marginTop: 12 }}>{msg.text}</p>}
      {list && list.length === 0 && <p className="hint">Todavía no tienes ejercicios. Pulsa «Biblioteca básica» para empezar con los más habituales.</p>}
      {searching && groups.length === 0 && <p className="hint">No hay ejercicios con ese nombre.</p>}

      <div style={{ marginTop: 12 }}>
        {groups.map(g => {
          const isOpen = searching || selecting || open.includes(g.key)
          return (
            <section className="grp" key={g.key}>
              <button className="grp-head" aria-expanded={isOpen} onClick={() => toggle(g.key)}>
                <span><b>{groupLabel(g.key)}</b> <span className="muted">({g.items.length})</span></span>
                <Chevron up={isOpen} />
              </button>
              {isOpen && g.items.map(x => (
                <div className="exitem" key={x.id}>
                  {selecting ? (
                    <label className="exitem-main pick">
                      <input type="checkbox" checked={picked.includes(x.id)} onChange={() => setPicked(p => (p.includes(x.id) ? p.filter(i => i !== x.id) : [...p, x.id]))} />
                      <span className="withthumb"><ExThumb name={x.name} zoom /><span>{x.name}</span></span>
                    </label>
                  ) : (
                  <button className="exitem-main" aria-expanded={editing === x.id} onClick={() => setEditing(editing === x.id ? null : x.id)}>
                    <span className="withthumb"><ExThumb name={x.name} zoom /><span>{x.name}</span></span>
                    {x.secondary_groups.length > 0 && <small className="muted">también: {x.secondary_groups.map(groupLabel).join(', ')}</small>}
                  </button>
                  )}
                  {!selecting && editing === x.id && (
                    <div className="exitem-edit">
                      <GroupPicker primary={x.muscle_group} secondary={x.secondary_groups} onChange={(p, s) => change(x, p, s)} />
                      <button className="small" onClick={() => setHow(x.name)}>Ver cómo se hace</button>{' '}
                      <button className="small danger" onClick={() => setAsk({
                        title: '¿Borrar ejercicio?',
                        text: 'Se borrará «' + x.name + '» de tu biblioteca.',
                        confirmLabel: 'Borrar',
                        danger: true,
                        run: () => deleteExercise(x.id)
                      })}>Borrar ejercicio</button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          )
        })}
      </div>
      {browser && <LibraryBrowser have={new Set((list ?? []).map(x => fold(x.name)))} onClose={() => setBrowser(false)}
        onAdd={async rows => { await addExercises(rows); await load() }} />}
      {how && <HowTo name={how} onClose={() => setHow(null)} />}
      {ask && <ConfirmDialog ask={ask} onConfirm={confirm} onCancel={() => setAsk(null)} />}
    </>
  )
}
