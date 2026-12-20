import { describeReps, repsKind } from './methods'
export type ClientRow = {
  link_id: string
  client_id: string
  name: string
  public_id: string
  status: 'pending' | 'accepted'
  birth_date: string | null
  height_cm: number | null
  goals: string[] | null
  experience: string | null
  injuries: string | null
}

export type RequestRow = { link_id: string; trainer_name: string; trainer_public_id: string }

export type Details = {
  user_id: string
  birth_date: string | null
  height_cm: number | null
  goals: string[]
  experience: string | null
  injuries: string | null
  share_birth_date: boolean
  share_height: boolean
  share_goal: boolean
  share_experience: boolean
  share_injuries: boolean
}

export const GOALS: Record<string, string> = {
  musculo: 'Ganar músculo',
  grasa: 'Perder grasa',
  fuerza: 'Ganar fuerza',
  salud: 'Salud y bienestar',
  rendimiento: 'Rendimiento deportivo'
}

export const EXPERIENCE: Record<string, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado'
}

/** Convierte lo que escribe la persona en un ID válido (#A7K29) o null si no lo es. */
export function normalizePublicId(input: string): string | null {
  const t = input.replace(/\s+/g, '').toUpperCase()
  const id = t.startsWith('#') ? t : '#' + t
  return /^#[A-HJKMNP-Z2-9]{5}$/.test(id) ? id : null
}

export type Exercise = { id: string; name: string; muscle_group: string | null; secondary_groups: string[]; default_variants: string[]; default_sets: number | null; default_reps: string | null }
export type Variant = { id: string; exercise_id: string }
export type Item = {
  id: string
  position: number
  exercise_id: string
  sets: number
  reps: string
  weight_kg: number | null
  note: string | null
  item_variants: Variant[]
}
export type Session = { id: string; position: number; title: string; duplicated_from?: string | null; dup_title?: string | null; dup_sig?: string | null; program_items: Item[] }
export type Week = { id: string; week_number: number; starts_on: string; visible: boolean; copied_from?: string | null; copy_label?: string | null; copy_sig?: string | null; program_sessions: Session[] }

/** Huella del contenido (para saber si una copia se ha modificado después de copiarla). */
export const sessionSig = (s: Session) => s.title + '|' + s.program_items.map(i => [i.exercise_id, i.sets, i.reps, i.weight_kg ?? '', i.note ?? '', i.item_variants.map(v => v.exercise_id).sort().join('+')].join(':')).join(',')
export const weekSig = (w: Week) => w.program_sessions.map(sessionSig).join(';')

export const MUSCLE_GROUPS: Record<string, string> = {
  pecho: 'Pecho', dorsales: 'Dorsales', espalda_alta: 'Espalda alta', trapecio: 'Trapecios', lumbares: 'Lumbares',
  hombros: 'Hombros', biceps: 'Bíceps', triceps: 'Tríceps', antebrazo: 'Antebrazo',
  cuadriceps: 'Cuádriceps', isquios: 'Isquiotibiales', gluteos: 'Glúteos', aductores: 'Aductores', gemelos: 'Gemelos',
  core: 'Core', cardio: 'Cardio', cuerpo: 'Cuerpo completo'
}

/** Repeticiones: «8» o un rango «8-10». Devuelve el texto limpio o null si no es válido. */
export function parseReps(input: string): string | null {
  const t = input.toLowerCase().replace(/\s+/g, '').replace(/[–—]/g, '-').replace(/(segundos|seg|sg)/g, 's')
  let m = t.match(/^(\d{1,3})(?:-(\d{1,3}))?$/)
  if (m) { const a = Number(m[1]), b = m[2] === undefined ? undefined : Number(m[2]); return a >= 1 && (b === undefined || b >= a) ? t : null }
  m = t.match(/^(\d{1,3})(?:-(\d{1,3}))?s$/)   // tiempo: 30s o 30-45s
  if (m) { const a = Number(m[1]), b = m[2] === undefined ? undefined : Number(m[2]); return a >= 1 && (b === undefined || b >= a) ? t : null }
  m = t.match(/^(\d{1,3})s\/(\d{1,3})s$/)     // intervalos: trabajo/descanso
  if (m) return Number(m[1]) >= 1 ? t : null
  return null
}

export function describeItem(i: { sets: number; reps: string; weight_kg: number | null }): string {
  return i.sets + ' × ' + describeReps(i.reps) + (i.weight_kg !== null ? ' · ' + i.weight_kg + ' kg' : '')
}

// ---------- Vista del cliente ----------
export type ProgItem = {
  id: string
  position: number
  exercise_id: string
  exercise_name: string
  sets: number
  reps: string
  weight_kg: number | null
  note: string | null
  variants: { exercise_id: string; name: string }[]
}
export type ProgSession = { id: string; position: number; title: string; items: ProgItem[] }
export type ProgWeek = { id: string; week_number: number; starts_on: string; sessions: ProgSession[] }
export type SessionLog = {
  id: string
  session_id: string
  scheduled_date: string | null
  status: 'planned' | 'done'
  feeling: number | null
  feeling_note: string | null
}

export type SetRow = {
  item_id: string
  exercise_id: string
  set_number: number
  prescribed_reps: string | null
  prescribed_weight: number | null
  reps_done: number | null
  weight_done: number | null
  done: boolean
}
export type UiRow = SetRow & { repsStr: string; weightStr: string }

export const FEELINGS: [number, string, string][] = [
  [1, '😣', 'Mal'], [2, '😕', 'Regular'], [3, '😐', 'Normal'], [4, '🙂', 'Bien'], [5, '😄', 'Genial']
]

/** Primer número de «8» o «8-10»; sirve para rellenar la serie con lo prescrito. */
export function firstNumber(reps: string): number {
  return parseInt(reps.split('-')[0], 10)
}

export type HistoryRow = {
  exercise_id: string
  set_number: number
  reps_done: number | null
  weight_done: number | null
  done: boolean
  session_log_id: string
  completed_at: string | null
}
export type LastSet = { reps: number | null; weight: number | null }
export type LastMap = Record<string, Record<number, LastSet>>

/** De todo el historial, se queda con la última sesión terminada de cada ejercicio (sin contar la actual). */
export function pickLast(rows: HistoryRow[], excludeLogId?: string): LastMap {
  const newest: Record<string, { log: string; at: string }> = {}
  for (const r of rows) {
    if (!r.done || r.completed_at === null || r.session_log_id === excludeLogId) continue
    const cur = newest[r.exercise_id]
    if (!cur || r.completed_at > cur.at) newest[r.exercise_id] = { log: r.session_log_id, at: r.completed_at }
  }
  const out: LastMap = {}
  for (const r of rows) {
    const n = newest[r.exercise_id]
    if (!r.done || !n || r.session_log_id !== n.log) continue
    ;(out[r.exercise_id] ??= {})[r.set_number] = { reps: r.reps_done, weight: r.weight_done }
  }
  return out
}

export function describeLast(l: LastSet | undefined, timed = false): string {
  if (!l || l.reps === null) return '—'
  if (timed) return l.reps + ' s' + (l.weight !== null ? ' · +' + l.weight + ' kg' : '')
  return l.weight !== null ? l.reps + 'x' + l.weight + 'kg' : l.reps + ' reps'
}

/** Una fila por serie, rellenada con lo que programó el entrenador (los kilos quedan vacíos si no programó ninguno). */
export function buildSetRows(items: ProgItem[]): SetRow[] {
  const rows: SetRow[] = []
  for (const i of items) {
    for (let n = 1; n <= i.sets; n++) {
      rows.push({
        item_id: i.id, exercise_id: i.exercise_id, set_number: n,
        prescribed_reps: i.reps, prescribed_weight: i.weight_kg,
        reps_done: firstNumber(i.reps), weight_done: i.weight_kg, done: false
      })
    }
  }
  return rows
}

export const todayIso = (): string => {
  const t = new Date()
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0')
}

export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/[.,]/g, '')
}

export function toUi(r: SetRow): UiRow {
  return { ...r, repsStr: r.reps_done === null ? '' : String(r.reps_done), weightStr: r.weight_done === null ? '' : String(r.weight_done) }
}

export function fromUi(r: UiRow): SetRow {
  const reps = parseInt(r.repsStr, 10)
  const weight = parseFloat(r.weightStr.replace(',', '.'))
  const { repsStr: _a, weightStr: _b, ...rest } = r
  return {
    ...rest,
    reps_done: Number.isNaN(reps) || reps < 0 ? null : reps,
    weight_done: Number.isNaN(weight) || weight < 0 ? null : weight
  }
}

const ERRORS: Record<string, string> = {
  cliente_no_existe: 'No hay ningún cliente con ese ID',
  ya_tiene_entrenador: 'Ese cliente ya tiene entrenador',
  ya_solicitado: 'Ya enviaste una solicitud a este cliente',
  solo_entrenadores: 'Solo los entrenadores pueden añadir clientes',
  solicitud_no_existe: 'Esa solicitud ya no existe',
  ya_tienes_entrenador: 'Ya tienes un entrenador. Déjalo antes de aceptar otro'
}

export function friendlyError(message: string): string {
  for (const key of Object.keys(ERRORS)) if (message.includes(key)) return ERRORS[key]
  if (message.includes('foreign key')) return 'Ese ejercicio está en uso en algún programa. Quítalo de los programas antes de borrarlo'
  if (message.includes('duplicate key')) return 'Eso ya existe'
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'Sin conexión. Inténtalo de nuevo cuando vuelva la señal.'
  if (/failed to fetch|networkerror|load failed|timeout/i.test(message)) return 'No se puede contactar con el servidor. Inténtalo en unos minutos.'
  return 'Algo salió mal (' + message.slice(0, 140) + '). Si sigue pasando, avísalo.'
}

export function ageFromBirthDate(birth: string, today: Date): number {
  const [y, m, d] = birth.split('-').map(Number)
  let age = today.getFullYear() - y
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--
  return age
}

// ---------- Progreso del cliente (vista del entrenador) ----------
export type SessionRow = {
  log_id: string | null
  session_id: string
  week_id: string
  week_number: number
  session_position: number
  title: string
  scheduled_date: string | null
  status: 'new' | 'planned' | 'done'
  feeling: number | null
  feeling_note: string | null
  completed_at: string | null
  sets_total: number
  sets_done: number
}

export type WeekGroup = { week_id: string; week_number: number; sessions: SessionRow[] }

/** Agrupa las sesiones por semana del programa (de la 1 en adelante), con sus sesiones en orden. */
export function groupByWeek(rows: SessionRow[]): WeekGroup[] {
  const map = new Map<string, WeekGroup>()
  for (const r of rows) {
    const g = map.get(r.week_id) ?? { week_id: r.week_id, week_number: r.week_number, sessions: [] }
    g.sessions.push(r)
    map.set(r.week_id, g)
  }
  return [...map.values()]
    .sort((a, b) => a.week_number - b.week_number)
    .map(g => ({ ...g, sessions: [...g.sessions].sort((a, b) => a.session_position - b.session_position) }))
}

export function sessionStatusLabel(s: Pick<SessionRow, 'status' | 'sets_done'>): string {
  if (s.status === 'done') return 'Hecha'
  if (s.status === 'planned') return s.sets_done > 0 ? 'Empezada' : 'Planificada'
  return 'Sin empezar'
}

export type DetailSet = {
  item_id: string
  item_position: number
  prescribed_exercise: string
  note: string | null
  exercise_id: string
  exercise_name: string
  is_variant: boolean
  muscle_group: string | null
  set_number: number
  prescribed_reps: string | null
  prescribed_weight: number | null
  reps_done: number | null
  weight_done: number | null
  done: boolean
  is_pr: boolean
}

export type VolumeRow = { muscle_group: string; sets_done: number; tonnage: number }

export const groupLabel = (g: string): string => (g === 'sin_grupo' ? 'Sin grupo' : (MUSCLE_GROUPS[g] ?? g))

/** Series con coma decimal solo si hace falta (los secundarios suman 0,5). */
export const formatSets = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ','))

/** Texto sin tildes ni mayúsculas, para buscar. */
export const fold = (t: string): string => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const formatKg = (n: number): string => String(Math.round(n * 100) / 100).replace('.', ',')

export function dateKey(d: Date): string {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

/** Día (YYYY-MM-DD, hora local) en el que cuenta una sesión: cuándo se terminó o, si no, el día elegido. */
export function sessionDay(s: { completed_at: string | null; scheduled_date: string | null }): string | null {
  return s.completed_at ? dateKey(new Date(s.completed_at)) : s.scheduled_date
}

/** Semana de lunes a domingo que contiene la fecha: [lunes, lunes siguiente). */
export function weekRange(d: Date): [Date, Date] {
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
  return [start, new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)]
}

export function monthRange(d: Date): [Date, Date] {
  return [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 1)]
}

/** Casillas de un mes empezando en lunes: null = hueco, número = día. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  return [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
}

export type Diff = { text: string; kind: 'more' | 'less' }

/** Diferencias de una serie respecto a la pauta (kilos y repeticiones fuera de rango). */
export function diffLabels(s: Pick<DetailSet, 'done' | 'prescribed_reps' | 'prescribed_weight' | 'reps_done' | 'weight_done'>): Diff[] {
  if (!s.done || s.prescribed_reps === null) return []
  const out: Diff[] = []
  if (s.prescribed_weight !== null && s.weight_done !== null && s.weight_done !== s.prescribed_weight) {
    const d = s.weight_done - s.prescribed_weight
    out.push({ text: (d > 0 ? '+' : '−') + formatKg(Math.abs(d)) + ' kg', kind: d > 0 ? 'more' : 'less' })
  }
  if (s.reps_done !== null) {
    const [a, b] = s.prescribed_reps.split('-').map(Number)
    const max = b ?? a
    const word = (n: number) => (n === 1 ? ' rep' : ' reps')
    if (s.reps_done < a) out.push({ text: '−' + (a - s.reps_done) + word(a - s.reps_done), kind: 'less' })
    else if (s.reps_done > max) out.push({ text: '+' + (s.reps_done - max) + word(s.reps_done - max), kind: 'more' })
  }
  return out
}

// ---------- Resumen del cliente ----------
export type ProgressRow = {
  exercise_id: string
  exercise_name: string
  muscle_group: string | null
  first_weight: number
  best_weight: number
  best_date: string
  sessions: number
}

/** Semana con actividad más reciente (o la última si aún no hay ninguna). */
export function currentWeekIndex(weeks: WeekGroup[]): number {
  for (let i = weeks.length - 1; i >= 0; i--) if (weeks[i].sessions.some(s => s.status !== 'new')) return i
  return Math.max(0, weeks.length - 1)
}

export function weekSummary(rows: SessionRow[]): string {
  const weeks = groupByWeek(rows)
  if (weeks.length === 0) return 'Sin semana publicada'
  const w = weeks[currentWeekIndex(weeks)]
  return 'Semana ' + w.week_number + ' · ' + w.sessions.filter(s => s.status === 'done').length + ' de ' + w.sessions.length + ' sesiones'
}

/** Sesiones hechas frente a las publicadas en las últimas semanas hasta la actual. */
export function adherence(weeks: WeekGroup[], count = 4): { done: number; total: number; pct: number } {
  const upto = weeks.slice(0, currentWeekIndex(weeks) + 1).slice(-count)
  const all = upto.flatMap(w => w.sessions)
  const done = all.filter(s => s.status === 'done').length
  return { done, total: all.length, pct: all.length ? Math.round((done / all.length) * 100) : 0 }
}

export type VolumeDelta = { muscle_group: string; now: number; before: number; delta: number }

export function volumeDelta(now: VolumeRow[], before: VolumeRow[]): VolumeDelta[] {
  const keys = new Set([...now.map(r => r.muscle_group), ...before.map(r => r.muscle_group)])
  const get = (rows: VolumeRow[], k: string) => rows.find(r => r.muscle_group === k)?.sets_done ?? 0
  return [...keys]
    .map(k => ({ muscle_group: k, now: get(now, k), before: get(before, k), delta: get(now, k) - get(before, k) }))
    .sort((a, b) => b.now - a.now || b.before - a.before)
}

/** Sensación media de las últimas sesiones hechas (1-5) o null. */
export function avgFeeling(rows: SessionRow[], last = 5): number | null {
  const felt = rows
    .filter(s => s.status === 'done' && s.feeling !== null && s.completed_at)
    .sort((a, b) => (b.completed_at as string).localeCompare(a.completed_at as string))
    .slice(0, last)
  return felt.length ? Math.round(felt.reduce((a, s) => a + (s.feeling as number), 0) / felt.length) : null
}

// ---------- Gráficas ----------
export type HistPoint = { session_date: string; top_weight: number | null; top_reps: number | null; est_1rm: number | null; volume: number; sets: number }
export type ExerciseSummary = { exercise_id: string; exercise_name: string; muscle_group: string | null; sessions: number; last_date: string | null }
export type WeekPoint = { week_number: number; sets_done: number }
export type Metric = 'weight' | 'e1rm' | 'volume'
export type Period = '1m' | '3m' | '1y' | 'all'
export type ChartPoint = { x: string; y: number }

export function periodStart(p: Period, now: Date): Date | null {
  if (p === 'all') return null
  const months = p === '1m' ? 1 : p === '3m' ? 3 : 12
  return new Date(now.getFullYear(), now.getMonth() - months, now.getDate())
}

/** Puntos de la gráfica de un ejercicio según la métrica y el periodo elegidos. */
export function seriesFor(points: HistPoint[], metric: Metric, since: Date | null): ChartPoint[] {
  const out: ChartPoint[] = []
  for (const p of points) {
    if (since && new Date(p.session_date) < since) continue
    const y = metric === 'weight' ? p.top_weight : metric === 'e1rm' ? p.est_1rm : p.volume
    if (y !== null && y > 0) out.push({ x: p.session_date, y: Math.round(y * 10) / 10 })
  }
  return out
}

// ---------- Botones − / + ----------
/** Suma o resta un paso a un valor escrito como texto. Con allowEmpty, bajar del mínimo lo deja vacío. */
export function stepValue(value: string, delta: number, step: number, o: { min: number; max?: number; start?: number; allowEmpty?: boolean }): string {
  const n = parseFloat(value.replace(',', '.'))
  if (Number.isNaN(n)) return delta > 0 ? String(o.start ?? o.min) : value
  const next = Math.round((n + delta * step) * 100) / 100
  if (next < o.min) return o.allowEmpty ? '' : String(o.min)
  if (o.max !== undefined && next > o.max) return String(o.max)
  return String(next)
}

// ---------- Medidas corporales ----------
export type MeasureKey = 'weight_kg' | 'neck_cm' | 'chest_cm' | 'waist_cm' | 'hips_cm' | 'arm_cm' | 'thigh_cm' | 'calf_cm'
export type Measure = { measured_on: string } & Record<MeasureKey, number | null>

export const MEASURES: { key: MeasureKey; label: string; unit: string; help: string; min: number; max: number }[] = [
  { key: 'weight_kg', label: 'Peso corporal', unit: 'kg', min: 20, max: 400, help: 'Por la mañana, en ayunas y después de ir al baño, con poca ropa.' },
  { key: 'neck_cm', label: 'Cuello', unit: 'cm', min: 10, max: 100, help: 'Justo debajo de la nuez, con la cinta recta y sin apretar.' },
  { key: 'chest_cm', label: 'Pecho', unit: 'cm', min: 40, max: 250, help: 'A la altura de los pezones, con los brazos relajados, tras soltar el aire.' },
  { key: 'waist_cm', label: 'Cintura', unit: 'cm', min: 30, max: 250, help: 'A la altura del ombligo, de pie y relajado, sin meter tripa.' },
  { key: 'hips_cm', label: 'Cadera', unit: 'cm', min: 40, max: 250, help: 'En la parte más ancha de los glúteos, con los pies juntos.' },
  { key: 'arm_cm', label: 'Brazo', unit: 'cm', min: 10, max: 100, help: 'Brazo derecho relajado, a mitad entre el hombro y el codo.' },
  { key: 'thigh_cm', label: 'Muslo', unit: 'cm', min: 20, max: 150, help: 'Pierna derecha, a mitad entre la ingle y la rodilla, de pie.' },
  { key: 'calf_cm', label: 'Gemelo', unit: 'cm', min: 15, max: 100, help: 'Pierna derecha, en la parte más ancha de la pantorrilla, de pie.' }
]

/** Diferencia con la medida anterior, p. ej. «−1,5». Vacío si falta alguna. */
export function deltaText(cur: number | null, prev: number | null): string {
  if (cur === null || prev === null || cur === prev) return ''
  const d = Math.round((cur - prev) * 10) / 10
  return (d > 0 ? '+' : '−') + String(Math.abs(d)).replace('.', ',')
}

// ---------- Meses y semanas con fechas ----------
const parseKey = (k: string): Date => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d) }
const addDays = (d: Date, n: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

/** Semanas (lunes a domingo) que tocan un mes. start y end son fechas YYYY-MM-DD incluidas. */
export function monthWeeks(year: number, month: number): { start: string; end: string }[] {
  const last = new Date(year, month + 1, 0)
  let mon = new Date(year, month, 1 - ((new Date(year, month, 1).getDay() + 6) % 7))
  const out: { start: string; end: string }[] = []
  while (mon <= last) {
    out.push({ start: dateKey(mon), end: dateKey(addDays(mon, 6)) })
    mon = addDays(mon, 7)
  }
  return out
}

export function weekLabel(start: string, end: string): string {
  const f = (k: string) => parseKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '')
  return f(start) + ' – ' + f(end)
}

/** Reparte elementos con fecha en las semanas de un mes; solo entran los que caen dentro del mes. */
export function bucketByMonthWeek<T>(items: T[], dayOf: (t: T) => string | null, year: number, month: number): { start: string; end: string; items: T[] }[] {
  const weeks = monthWeeks(year, month).map(w => ({ ...w, items: [] as T[] }))
  const prefix = year + '-' + String(month + 1).padStart(2, '0')
  for (const it of items) {
    const d = dayOf(it)
    if (!d || !d.startsWith(prefix)) continue
    weeks.find(w => d >= w.start && d <= w.end)?.items.push(it)
  }
  return weeks
}

export const dayRange = (start: string, end: string): [Date, Date] => [parseKey(start), addDays(parseKey(end), 1)]

// ---------- Exportar ----------
export type ExportRow = {
  session_day: string | null; session_title: string; exercise_name: string; muscle_group: string | null; set_number: number
  prescribed_reps: string | null; prescribed_weight: number | null; reps_done: number | null; weight_done: number | null; done: boolean
}

export const EXPORT_HEADER = ['Fecha', 'Sesión', 'Ejercicio', 'Grupo', 'Serie', 'Reps pauta', 'Kg pauta', 'Reps hechas', 'Kg hechos', 'Hecha']

export function exportRow(r: ExportRow): (string | number | boolean | null)[] {
  return [r.session_day, r.session_title, r.exercise_name, r.muscle_group ? groupLabel(r.muscle_group) : '', r.set_number,
    r.prescribed_reps, r.prescribed_weight, r.reps_done, r.weight_done, r.done]
}

// ---------- Programar: valores iniciales y volumen programado ----------
/** Series, repeticiones y kilos con los que entra un ejercicio: lo último que se le puso a ese cliente, o las series y repeticiones habituales. */
export function initialPrescription(
  exerciseId: string, weeks: Week[], ex?: { default_sets: number | null; default_reps: string | null }
): { sets: number; reps: string; weight_kg: number | null } {
  const ordered = [...weeks].sort((a, b) => b.week_number - a.week_number)
  for (const w of ordered) {
    for (const s of [...w.program_sessions].sort((a, b) => b.position - a.position)) {
      for (const i of [...s.program_items].sort((a, b) => b.position - a.position)) {
        if (i.exercise_id === exerciseId) return { sets: i.sets, reps: i.reps, weight_kg: i.weight_kg }
      }
    }
  }
  if (ex && ex.default_sets && ex.default_reps) return { sets: ex.default_sets, reps: ex.default_reps, weight_kg: null }
  return { sets: 3, reps: '10', weight_kg: null }
}

/** Volumen programado: series por grupo (principal 1, secundario 0,5) y kilos totales (series × reps × peso). */
export function plannedVolume(sessions: Session[], exercises: Exercise[]): VolumeRow[] {
  const by = new Map<string, { sets: number; tonnage: number }>()
  const add = (g: string, sets: number, ton: number) => {
    const cur = by.get(g) ?? { sets: 0, tonnage: 0 }
    by.set(g, { sets: cur.sets + sets, tonnage: cur.tonnage + ton })
  }
  for (const s of sessions) {
    for (const i of s.program_items) {
      const ex = exercises.find(x => x.id === i.exercise_id)
      if (!ex) continue
      add(ex.muscle_group ?? 'sin_grupo', i.sets, i.sets * firstNumber(i.reps) * (i.weight_kg ?? 0))
      for (const g of ex.secondary_groups) add(g, i.sets * 0.5, 0)
    }
  }
  return [...by].map(([muscle_group, v]) => ({ muscle_group, sets_done: v.sets, tonnage: v.tonnage })).sort((a, b) => b.sets_done - a.sets_done)
}

// ---------- Semanas con fecha ----------
export function weekEnd(start: string): string { return dateKey(addDays(parseKey(start), 6)) }

/** La semana que queda k semanas después de la que empieza en `start` (lunes). */
export function shiftWeek(start: string, k: number): { start: string; end: string } {
  const s = dateKey(addDays(parseKey(start), 7 * k))
  return { start: s, end: weekEnd(s) }
}

/** Ritmo de la semana: 'late' si, por el día (1=lunes … 7=domingo), debería llevar más sesiones hechas. */
export function weekPace(total: number, done: number, isoDow: number): 'none' | 'ok' | 'late' | 'complete' {
  if (total <= 0) return 'none'
  if (done >= total) return 'complete'
  return done < Math.floor((total * isoDow) / 7) ? 'late' : 'ok'
}

type SetLike = { done: boolean; reps_done: number | null; weight_done: number | null; prescribed_reps?: string | null }
/** Una serie cuenta si está marcada o si el cliente ha escrito repeticiones o kilos (aunque olvidara el ✓). */
export const setLogged = (r: SetLike): boolean => r.done || r.reps_done !== null || r.weight_done !== null
export const setKg = (r: SetLike): number => (setLogged(r) && repsKind(r.prescribed_reps ?? '') === 'reps' && r.reps_done && r.weight_done ? r.reps_done * r.weight_done : 0)
/** Series hechas y kilos movidos (repeticiones × kilos) de una lista de series. */
export function setsTotals(sets: SetLike[]): { sets: number; kg: number } {
  return { sets: sets.filter(setLogged).length, kg: sets.reduce((a, r) => a + setKg(r), 0) }
}

/** «20 kg × 10, 10, 8» si todas llevan el mismo peso; si no, «10×20 · 8×22,5 kg». */
export function formatDoneSets(sets: { reps_done: number | null; weight_done: number | null }[]): string {
  return sets.map(x => (x.reps_done ?? '–') + (x.weight_done !== null ? 'x' + formatKg(x.weight_done) + 'kg' : '')).join(' · ')
}

/** «10 × 20 kg», «30 s · +5 kg» o «12 reps», según el ejercicio. */
export function formatSetDone(r: { reps_done: number | null; weight_done: number | null; prescribed_reps: string | null; prescribed_weight?: number | null }): string {
  const timed = repsKind(r.prescribed_reps ?? '') !== 'reps'
  const reps = r.reps_done ?? '–'
  if (timed) return reps + ' s' + (r.weight_done !== null ? ' · +' + formatKg(r.weight_done) + ' kg' : '')
  if (r.weight_done === null && r.prescribed_weight != null) return reps + ' reps · sin kilos anotados (pauta: ' + formatKg(r.prescribed_weight) + ' kg)'
  return reps + (r.weight_done !== null ? ' × ' + formatKg(r.weight_done) + ' kg' : ' reps')
}

/** Cuántos ejercicios de la sesión se han hecho distintos a los programados. */
export function changedItemsCount(sets: { item_id: string; exercise_name: string; prescribed_exercise: string }[]): number {
  const f = (t: string) => t.trim().toLowerCase()
  return new Set(sets.filter(x => f(x.exercise_name) !== f(x.prescribed_exercise)).map(x => x.item_id)).size
}

/** «Remo con barra → Remo en polea» por cada ejercicio cambiado de la sesión. */
export function changedPairs(sets: { item_id: string; exercise_name: string; prescribed_exercise: string }[]): string[] {
  const f = (t: string) => t.trim().toLowerCase()
  const seen = new Set<string>()
  const out: string[] = []
  for (const x of sets) {
    if (f(x.exercise_name) === f(x.prescribed_exercise) || seen.has(x.item_id)) continue
    seen.add(x.item_id)
    out.push(x.prescribed_exercise + ' → ' + x.exercise_name)
  }
  return out
}

/** Si la semana es una copia marcada: de cuál y si se ha modificado desde que se copió. */
export function weekCopyInfo(w: Week, weeks: Week[]): { label: string; changed: boolean } | null {
  if (!w.copied_from && !w.copy_label) return null
  const o = weeks.find(x => x.id === w.copied_from)
  const label = o ? 'semana ' + o.week_number + ' (' + weekLabel(o.starts_on, weekEnd(o.starts_on)) + ')' : (w.copy_label ?? 'otra semana')
  return { label, changed: !!w.copy_sig && weekSig(w) !== w.copy_sig }
}
