import { CHANGELOG } from '../version'
import type { Role } from '../lib/supabase'

export default function WhatsNew({ role, onClose }: { role: Role; onClose: () => void }) {
  const latest = CHANGELOG[0]
  const notes = latest.notes.filter(n => !n.for || n.for === role)
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="news-title">
      <div className="dialog tall">
        <h2 id="news-title">Novedades · versión {latest.version}</h2>
        <p className="muted small-text" style={{ margin: 0 }}>{latest.date}</p>
        <ul className="news">
          {notes.map(n => <li key={n.text}>{n.text}</li>)}
        </ul>
        <button className="btn btn-main" style={{ height: 52 }} autoFocus onClick={onClose}>Entendido</button>
      </div>
    </div>
  )
}
