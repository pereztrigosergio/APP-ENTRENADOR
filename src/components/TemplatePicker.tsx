import { useEffect, useState } from 'react'
import { deleteTemplate, listTemplates, type Template } from '../lib/api'
import { useBackNav } from '../lib/useBackNav'

export default function TemplatePicker({ onPick, onCancel }: { onPick: (t: Template) => void; onCancel: () => void }) {
  const [list, setList] = useState<Template[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sure, setSure] = useState<string | null>(null)
  useBackNav(onCancel)
  useEffect(() => { listTemplates().then(setList).catch(e => setError((e as Error).message)) }, [])

  async function remove(t: Template) {
    if (sure !== t.id) return setSure(t.id)
    try { await deleteTemplate(t.id); setList(l => l && l.filter(x => x.id !== t.id)); setSure(null) } catch (e) { setError((e as Error).message) }
  }

  return (
    <div className="overlay" onClick={onCancel}>
      <div className="dialog tall" role="dialog" aria-modal="true" aria-label="Plantillas" onClick={e => e.stopPropagation()}>
        <h2>Añadir desde plantilla</h2>
        {error && <p className="msg error" role="alert">{error}</p>}
        {list === null && !error && <p className="muted">Cargando…</p>}
        {list && list.length === 0 && <p className="hint">Aún no tienes plantillas. En cualquier sesión pulsa «Guardar como plantilla».</p>}
        {list && list.map(t => (
          <div className="tplrow" key={t.id}>
            <button className="tplmain" onClick={() => onPick(t)}>
              <b>{t.name}</b><small>{t.session_template_items.length} ejercicios</small>
            </button>
            <button className={'small ' + (sure === t.id ? 'danger' : '')} onClick={() => void remove(t)}>{sure === t.id ? '¿Seguro?' : 'Borrar'}</button>
          </div>
        ))}
        <div className="actions end"><button className="small" onClick={onCancel}>Cerrar</button></div>
      </div>
    </div>
  )
}
