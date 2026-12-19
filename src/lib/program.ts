import type { ProgWeek } from './helpers'

/** Deja el programa del cliente siempre con la forma esperada, aunque venga algún dato vacío o raro (evita pantallas en blanco). */
export function normalizeProgram(raw: unknown): ProgWeek[] {
  if (!Array.isArray(raw)) return []
  const out = (raw as Record<string, unknown>[])
    .filter(w => w && typeof w.starts_on === 'string')
    .map(w => ({
      id: String(w.id ?? ''),
      week_number: Number(w.week_number) || 0,
      starts_on: w.starts_on as string,
      sessions: (Array.isArray(w.sessions) ? (w.sessions as Record<string, unknown>[]) : []).filter(Boolean).map((s, si) => ({
        id: String(s.id),
        position: Number(s.position) || si + 1,
        title: String(s.title ?? 'Sesión'),
        items: (Array.isArray(s.items) ? (s.items as Record<string, unknown>[]) : []).filter(Boolean).map((i, ii) => ({
          ...i,
          position: Number(i.position) || ii + 1,
          exercise_name: String(i.exercise_name ?? 'Ejercicio'),
          sets: Math.max(1, Number(i.sets) || 1),
          reps: i.reps == null ? '10' : String(i.reps),
          weight_kg: i.weight_kg == null ? null : Number(i.weight_kg),
          note: i.note == null ? null : String(i.note),
          variants: Array.isArray(i.variants) ? i.variants : []
        }))
      }))
    }))
  return out as unknown as ProgWeek[]
}
