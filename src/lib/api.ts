import { supabase } from './supabase'
import { buildNote, parseNote, type Load } from './methods'
import type { Payment, PayGroup } from './payments'
import { friendlyError, sessionSig, weekSig, type ClientRow, type Details, type RequestRow } from './helpers'

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(friendlyError(error.message))
  return data as T
}

export const requestClient = (publicId: string) => rpc<void>('request_client', { p_public_id: publicId })
// Tu zona personal («Yo») usa un vínculo contigo mismo; no cuenta como cliente en ninguna lista
export const myClients = async () => {
  const [rows, me] = await Promise.all([rpc<ClientRow[]>('my_clients'), supabase.auth.getSession()])
  const id = me.data.session?.user.id
  return rows.filter(r => r.client_id !== id)
}
export const ensureSelfClient = () => rpc<void>('ensure_self_client')
export const myPendingRequests = () => rpc<RequestRow[]>('my_pending_requests')
export const myTrainer = async () => (await rpc<RequestRow[]>('my_trainer'))[0] ?? null
export const respondRequest = (linkId: string, accept: boolean) =>
  rpc<void>('respond_request', { p_link: linkId, p_accept: accept })
export const removeLink = (linkId: string) => rpc<void>('remove_link', { p_link: linkId })

export async function loadDetails(userId: string): Promise<Details | null> {
  const { data, error } = await supabase.from('client_details').select('*').eq('user_id', userId).maybeSingle()
  if (error) throw new Error(friendlyError(error.message))
  return data as Details | null
}

export async function saveDetails(d: Details): Promise<void> {
  const { error } = await supabase
    .from('client_details')
    .upsert({ ...d, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) throw new Error(friendlyError(error.message))
}

// ---------- Ejercicios y programación (entrenador) ----------
import type { Exercise, Item, Session, Week, ProgWeek, SessionLog, SetRow, HistoryRow, SessionRow, DetailSet, VolumeRow, ProgressRow, HistPoint, ExerciseSummary, WeekPoint, LastMap, Measure, ExportRow } from './helpers'

type Res<T> = { data: T | null; error: { message: string } | null }

async function ok<T>(p: PromiseLike<Res<T>>): Promise<T> {
  const { data, error } = await p
  if (error) throw new Error(friendlyError(error.message))
  return data as T
}

async function done(p: PromiseLike<{ error: { message: string } | null }>): Promise<void> {
  const { error } = await p
  if (error) throw new Error(friendlyError(error.message))
}

export const listExercises = () =>
  ok<Exercise[]>(supabase.from('exercises').select('id, name, muscle_group, secondary_groups, default_variants, default_sets, default_reps').order('name'))

export async function createExercise(name: string, muscleGroup: string | null, secondary: string[] = []): Promise<Exercise> {
  return ok<Exercise>(
    supabase.from('exercises').insert({ name: name.trim(), muscle_group: muscleGroup, secondary_groups: secondary })
      .select('id, name, muscle_group, secondary_groups, default_variants, default_sets, default_reps').single()
  )
}

export const addExercises = (rows: { name: string; muscle_group: string; secondary_groups: string[] }[]) =>
  done(supabase.from('exercises').insert(rows))

export const updateExercise = (id: string, patch: { name?: string; muscle_group?: string | null; secondary_groups?: string[]; default_variants?: string[]; default_sets?: number | null; default_reps?: string | null }) =>
  done(supabase.from('exercises').update(patch).eq('id', id))

export const deleteExercise = (id: string) => done(supabase.from('exercises').delete().eq('id', id))

const WEEK_SEL = (wk: string, extra: string) =>
  'id, week_number, starts_on, visible, ' + wk + 'program_sessions(id, position, title, ' + extra + 'program_items(id, position, exercise_id, sets, reps, weight_kg, note, item_variants(id, exercise_id)))'

export async function loadWeeks(clientId: string): Promise<Week[]> {
  const q = (wk: string, extra: string) => ok<Week[]>(supabase.from('program_weeks').select(WEEK_SEL(wk, extra)).eq('client_id', clientId).order('week_number') as never)
  let data: Week[]
  // Con las marcas de copia/duplicada; si aún no están las columnas en la base de datos, se prueba con menos
  try { data = await q('copied_from, copy_label, copy_sig, ', 'duplicated_from, dup_title, dup_sig, ') } catch {
    try { data = await q('', 'duplicated_from, dup_title, ') } catch { data = await q('', '') }
  }
  return data.map(w => ({
    ...w,
    program_sessions: [...w.program_sessions]
      .sort((a, b) => a.position - b.position)
      .map(s => ({ ...s, program_items: [...s.program_items].sort((a, b) => a.position - b.position) }))
  }))
}

export async function createWeek(clientId: string, weekNumber: number, startsOn: string): Promise<string> {
  const row = await ok<{ id: string }>(
    supabase.from('program_weeks').insert({ client_id: clientId, week_number: weekNumber, starts_on: startsOn }).select('id').single()
  )
  return row.id
}

/** Repite una semana en las próximas N; devuelve cuántas se crearon. */
const copyWeek = (weekId: string, times: number) => rpc<number>('copy_week', { p_week: weekId, p_times: times })

/** Repite la semana y deja marcadas las nuevas como copia de esta (con su contenido inicial, para saber si luego se modifican). */
export async function copyWeekMarked(clientId: string, source: Week, label: string, times: number): Promise<number> {
  const before = new Set((await loadWeeks(clientId)).map(w => w.id))
  const n = await copyWeek(source.id, times)
  try {
    const created = (await loadWeeks(clientId)).filter(w => !before.has(w.id))
    for (const w of created) await done(supabase.from('program_weeks').update({ copied_from: source.id, copy_label: label, copy_sig: weekSig(w) }).eq('id', w.id))
  } catch { /* sin marca */ }
  return n
}
export async function duplicateSession(sessionId: string, title: string): Promise<void> {
  const newId = await rpc<string>('duplicate_session', { p_session: sessionId })
  // Marca de «duplicada de…»; si aún no existen las columnas, la duplicación sigue valiendo
  if (typeof newId === 'string') {
    try {
      // La huella se toma de la sesión nueva tal como quedó (por si la duplicación cambia el nombre)
      const row = await ok<Session>(supabase.from('program_sessions').select('id, position, title, program_items(id, position, exercise_id, sets, reps, weight_kg, note, item_variants(id, exercise_id))').eq('id', newId).single() as never)
      const sig = sessionSig({ ...row, program_items: [...row.program_items].sort((a, b) => a.position - b.position) })
      await done(supabase.from('program_sessions').update({ duplicated_from: sessionId, dup_title: title, dup_sig: sig }).eq('id', newId))
    } catch { /* sin marca */ }
  }
}export const deleteWeek = (id: string) => done(supabase.from('program_weeks').delete().eq('id', id))

export const addSession = (weekId: string, position: number, title: string) =>
  done(supabase.from('program_sessions').insert({ week_id: weekId, position, title }))
export const renameSession = (id: string, title: string) =>
  done(supabase.from('program_sessions').update({ title }).eq('id', id))
export const deleteSession = (id: string) => done(supabase.from('program_sessions').delete().eq('id', id))

export type ItemInput = {
  exercise_id: string
  sets: number
  reps: string
  weight_kg: number | null
  note: string | null
  variant_ids: string[]
}

export async function saveItem(sessionId: string, position: number, input: ItemInput, existing: Item | null): Promise<string> {
  const { variant_ids, ...fields } = input
  let itemId: string
  if (existing) {
    await done(supabase.from('program_items').update(fields).eq('id', existing.id))
    await done(supabase.from('item_variants').delete().eq('item_id', existing.id))
    itemId = existing.id
  } else {
    const row = await ok<{ id: string }>(
      supabase.from('program_items').insert({ ...fields, session_id: sessionId, position }).select('id').single()
    )
    itemId = row.id
  }
  if (variant_ids.length > 0) {
    await done(supabase.from('item_variants').insert(variant_ids.map(exercise_id => ({ item_id: itemId, exercise_id }))))
  }
  return itemId
}

export const deleteItem = (id: string) => done(supabase.from('program_items').delete().eq('id', id))

export const setWeekVisible = (id: string, visible: boolean) =>
  done(supabase.from('program_weeks').update({ visible }).eq('id', id))

// ---------- Cliente: programa y entrenos ----------
const LOG_COLS = 'id, session_id, scheduled_date, status, feeling, feeling_note'

// Primero la versión sin filtros; si aún no está instalada en la base de datos, la de siempre
export const myProgram = async (): Promise<ProgWeek[]> => {
  try { return await rpc<ProgWeek[]>('my_program_all') } catch { return rpc<ProgWeek[]>('my_program') }
}
export const myLogs = () => ok<SessionLog[]>(supabase.from('session_logs').select(LOG_COLS))

export type LogPatch = { scheduled_date?: string | null; status?: 'planned' | 'done'; feeling?: number | null; feeling_note?: string | null; completed_at?: string | null }

export const upsertLog = (sessionId: string, patch: LogPatch) =>
  ok<SessionLog>(
    supabase.from('session_logs').upsert({ session_id: sessionId, ...patch }, { onConflict: 'client_id,session_id' }).select(LOG_COLS).single()
  )

export const loadSetLogs = (logId: string) =>
  ok<(SetRow & { id: string })[]>(
    supabase.from('set_logs').select('id, item_id, exercise_id, set_number, prescribed_reps, prescribed_weight, reps_done, weight_done, done').eq('session_log_id', logId).order('set_number')
  )

export const saveSetLogs = (logId: string, rows: SetRow[]) =>
  done(supabase.from('set_logs').upsert(rows.map(r => ({ ...r, session_log_id: logId })), { onConflict: 'session_log_id,item_id,set_number' }))

export const deleteSetLog = (id: string) => done(supabase.from('set_logs').delete().eq('id', id))

type RawHistory = {
  exercise_id: string; set_number: number; reps_done: number | null; weight_done: number | null
  done: boolean; session_log_id: string
  session_logs: { completed_at: string | null } | { completed_at: string | null }[] | null
}

export async function loadHistory(exerciseIds: string[]): Promise<HistoryRow[]> {
  if (exerciseIds.length === 0) return []
  const data = await ok<RawHistory[]>(
    supabase
      .from('set_logs')
      .select('exercise_id, set_number, reps_done, weight_done, done, session_log_id, session_logs!inner(status, completed_at)')
      .in('exercise_id', exerciseIds)
      .eq('session_logs.status', 'done')
      .limit(1000)
  )
  return data.map(r => {
    const l = Array.isArray(r.session_logs) ? r.session_logs[0] : r.session_logs
    return {
      exercise_id: r.exercise_id, set_number: r.set_number, reps_done: r.reps_done, weight_done: r.weight_done,
      done: r.done, session_log_id: r.session_log_id, completed_at: l?.completed_at ?? null
    }
  })
}

// ---------- Entrenador: progreso del cliente ----------
export const clientSessions = (clientId: string) => rpc<SessionRow[]>('client_sessions', { p_client: clientId })
export const clientSessionSets = (logId: string) => rpc<DetailSet[]>('client_session_sets', { p_log: logId })
export const clientVolume = (clientId: string, from: Date, to: Date) =>
  rpc<VolumeRow[]>('client_volume', { p_client: clientId, p_from: from.toISOString(), p_to: to.toISOString() })

export const clientWeekVolume = (clientId: string, weekId: string) =>
  rpc<VolumeRow[]>('client_week_volume', { p_client: clientId, p_week: weekId })

export const clientProgress = (clientId: string) => rpc<ProgressRow[]>('client_progress', { p_client: clientId })

// ---------- Gráficas (clientId null = mis propios datos como cliente) ----------
export const exerciseList = (clientId: string | null) =>
  rpc<ExerciseSummary[]>('exercise_list', clientId ? { p_client: clientId } : {})
export const exerciseHistory = (exerciseId: string, clientId: string | null) =>
  rpc<HistPoint[]>('exercise_history', { p_exercise: exerciseId, ...(clientId ? { p_client: clientId } : {}) })
export const weeklyVolume = (clientId: string | null, group: string | null) =>
  rpc<WeekPoint[]>('weekly_volume', { ...(clientId ? { p_client: clientId } : {}), ...(group ? { p_group: group } : {}) })

/** Última sesión terminada de cada ejercicio (sin límite de historial). */
export async function loadLast(exerciseIds: string[], excludeLogId?: string): Promise<LastMap> {
  if (exerciseIds.length === 0) return {}
  const rows = await rpc<{ exercise_id: string; set_number: number; reps_done: number | null; weight_done: number | null }[]>(
    'my_last_sets', { p_exercises: exerciseIds, p_exclude: excludeLogId ?? null })
  const map: LastMap = {}
  for (const r of rows) (map[r.exercise_id] ??= {})[r.set_number] = { reps: r.reps_done, weight: r.weight_done }
  return map
}

export const reorderItems = async (orderedIds: string[]): Promise<void> => {
  await Promise.all(orderedIds.map((id, i) => done(supabase.from('program_items').update({ position: i + 1 }).eq('id', id))))
}

// ---------- Medidas corporales ----------
const MEASURE_COLS = 'measured_on, weight_kg, neck_cm, chest_cm, waist_cm, hips_cm, arm_cm, thigh_cm, calf_cm'
export const myMeasures = () => ok<Measure[]>(supabase.from('body_measures').select(MEASURE_COLS).order('measured_on', { ascending: false }))
export const saveMeasure = (m: Partial<Measure> & { measured_on: string }) =>
  done(supabase.from('body_measures').upsert(m, { onConflict: 'client_id,measured_on' }))
export async function getShareMeasures(userId: string): Promise<boolean> {
  const { data } = await supabase.from('client_details').select('share_measures').eq('user_id', userId).maybeSingle()
  return !!(data as { share_measures?: boolean } | null)?.share_measures
}
export const setShareMeasures = (userId: string, value: boolean) =>
  done(supabase.from('client_details').upsert({ user_id: userId, share_measures: value }, { onConflict: 'user_id' }))
export const clientMeasures = (clientId: string) => rpc<Measure[]>('client_measures', { p_client: clientId })

/** Todas las series (sin límite): se piden por páginas de 1000. clientId null = las mías. */
export async function exportSets(clientId: string | null): Promise<ExportRow[]> {
  const all: ExportRow[] = []
  for (let offset = 0; ; offset += 1000) {
    const page = await rpc<ExportRow[]>('export_sets', { ...(clientId ? { p_client: clientId } : {}), p_offset: offset, p_limit: 1000 })
    all.push(...page)
    if (page.length < 1000) break
  }
  return all
}

export const updateItemFields = (id: string, patch: { sets?: number; reps?: string; weight_kg?: number | null; note?: string | null }) =>
  done(supabase.from('program_items').update(patch).eq('id', id))

export type Overview = { client_id: string; name: string; week_total: number; week_done: number; done_today: boolean; last_done: string | null }
export const trainerOverview = () => rpc<Overview[]>('trainer_overview')

export type Template = { id: string; name: string; session_template_items: { id: string }[] }
export const listTemplates = () => ok<Template[]>(supabase.from('session_templates').select('id, name, session_template_items(id)').order('name'))
export const saveTemplate = (sessionId: string) => rpc<string>('save_session_template', { p_session: sessionId })
export const applyTemplate = (templateId: string, weekId: string) => rpc<string>('apply_session_template', { p_template: templateId, p_week: weekId })
export const deleteTemplate = (id: string) => done(supabase.from('session_templates').delete().eq('id', id))

export const reorderSessions = async (orderedIds: string[]): Promise<void> => {
  // primero posiciones temporales, para no chocar si la base de datos exige posiciones únicas
  await Promise.all(orderedIds.map((id, i) => done(supabase.from('program_sessions').update({ position: 1000 + i }).eq('id', id))))
  await Promise.all(orderedIds.map((id, i) => done(supabase.from('program_sessions').update({ position: i + 1 }).eq('id', id))))
}

export type CatalogEx = { id: string; name: string; muscle_group: string | null }
export const myCatalog = () => rpc<CatalogEx[]>('my_exercise_catalog')

export const deleteUnusedExercises = (ids: string[]) => rpc<{ deleted: number; kept: number }[]>('delete_unused_exercises', { p_ids: ids })

export type SetEdit = { item_id: string; set_number: number; reps_done: string; weight_done: string }
export const trainerEditSets = (logId: string, sets: SetEdit[]) => rpc<null>('trainer_edit_sets', { p_log: logId, p_sets: sets })

export const trainerSetExercise = (logId: string, itemId: string, exerciseId: string | null) =>
  rpc<null>('trainer_set_exercise', { p_log: logId, p_item: itemId, p_exercise: exerciseId })

export const trainerSetSessionDate = (logId: string, date: string) => rpc<null>('trainer_set_session_date', { p_log: logId, p_date: date })

// Lo que le llega a un cliente (solo lectura, para el entrenador)
export const clientProgramPreview = (clientId: string) => rpc<ProgWeek[]>('trainer_client_program', { p_client: clientId })

// ---------- Bloques: ejercicios agrupados con la misma pauta (se guardan en la nota de cada ejercicio) ----------
export type BlockParams = { title: string; sets: number; reps: string; load: Load; weight_kg: number | null }

/** Crea o actualiza un bloque: aplica la pauta a todos sus ejercicios y añade los nuevos justo detrás del último. */
export async function saveBlock(sessionItems: Item[], sessionId: string, blockId: string, p: BlockParams, newExerciseIds: string[]): Promise<void> {
  const members = sessionItems.filter(i => parseNote(i.note).block === blockId)
  for (const i of members) {
    const m = parseNote(i.note)
    await done(supabase.from('program_items').update({
      sets: p.sets, reps: p.reps, weight_kg: p.weight_kg,
      note: buildNote({ ...m, load: p.load, block: blockId, blockTitle: p.title })
    }).eq('id', i.id))
  }
  if (newExerciseIds.length === 0) return
  let pos = sessionItems.reduce((a, i) => Math.max(a, i.position), 0)
  const newIds: string[] = []
  for (const ex of newExerciseIds) {
    pos += 1
    newIds.push(await saveItem(sessionId, pos, {
      exercise_id: ex, sets: p.sets, reps: p.reps, weight_kg: p.weight_kg, variant_ids: [],
      note: buildNote({ ss: null, load: p.load, method: '', text: '', block: blockId, blockTitle: p.title })
    }, null))
  }
  // Los nuevos van justo después del último ejercicio del bloque
  const order = [...sessionItems].sort((a, b) => a.position - b.position).map(i => i.id)
  const lastMember = members.length > 0 ? order.indexOf(members[members.length - 1].id) : order.length - 1
  order.splice(lastMember + 1, 0, ...newIds)
  await reorderItems(order)
}

/** Deshace el bloque: los ejercicios se quedan con su pauta pero sin agrupar. */
export async function ungroupBlock(sessionItems: Item[], blockId: string): Promise<void> {
  for (const i of sessionItems.filter(x => parseNote(x.note).block === blockId)) {
    await done(supabase.from('program_items').update({ note: buildNote({ ...parseNote(i.note), block: null, blockTitle: '' }) }).eq('id', i.id))
  }
}

// ---------- Pagos (solo para apuntar quién ha pagado) ----------
export async function loadPayments(): Promise<Payment[]> {
  const rows = await ok<(Omit<Payment, 'amount'> & { amount: number | string })[]>(
    supabase.from('payments').select('id, client_id, group_id, paid_on, amount, period, note').order('paid_on', { ascending: false }).limit(1000))
  return rows.map(r => ({ ...r, amount: Number(r.amount) }))
}
export const addPayment = (p: { client_id: string | null; group_id: string | null; paid_on: string; amount: number; period: string; note: string }) =>
  done(supabase.from('payments').insert(p))
export const deletePayment = (id: string) => done(supabase.from('payments').delete().eq('id', id))

export async function loadPayGroups(): Promise<PayGroup[]> {
  const rows = await ok<{ id: string; name: string; payment_group_members: { client_id: string }[] }[]>(
    supabase.from('payment_groups').select('id, name, payment_group_members(client_id)').order('created_at'))
  return rows.map(r => ({ id: r.id, name: r.name, members: r.payment_group_members.map(m => m.client_id) }))
}
export async function savePayGroup(id: string | null, name: string, clientIds: string[]): Promise<void> {
  let gid = id
  if (gid) await done(supabase.from('payment_groups').update({ name }).eq('id', gid))
  else gid = (await ok<{ id: string }>(supabase.from('payment_groups').insert({ name }).select('id').single())).id
  await done(supabase.from('payment_group_members').delete().eq('group_id', gid))
  if (clientIds.length > 0) await done(supabase.from('payment_group_members').insert(clientIds.map(client_id => ({ group_id: gid, client_id }))))
}
export const deletePayGroup = (id: string) => done(supabase.from('payment_groups').delete().eq('id', id))
