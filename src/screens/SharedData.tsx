import { ageFromBirthDate, EXPERIENCE, GOALS, type ClientRow } from '../lib/helpers'

export default function SharedData({ r }: { r: ClientRow }) {
  const lines: [string, string][] = []
  if (r.birth_date) lines.push(['Edad', ageFromBirthDate(r.birth_date, new Date()) + ' años'])
  if (r.height_cm) lines.push(['Altura', r.height_cm + ' cm'])
  if (r.goals && r.goals.length > 0) lines.push(['Objetivos', r.goals.map(g => GOALS[g] ?? g).join(', ')])
  if (r.experience) lines.push(['Experiencia', EXPERIENCE[r.experience] ?? r.experience])
  if (r.injuries) lines.push(['Lesiones', r.injuries])
  if (lines.length === 0) return <p className="hint">Este cliente no comparte datos personales todavía.</p>
  return (
    <dl className="data">
      {lines.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
    </dl>
  )
}
