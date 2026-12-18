import { deleteSetLog, saveSetLogs, upsertLog, type LogPatch } from './api'
import type { SessionLog, SetRow } from './helpers'

// ---- caché de datos para poder abrir la app sin señal ----
export function cacheSet(k: string, v: unknown) { try { localStorage.setItem('entrenos:cache:' + k, JSON.stringify(v)) } catch { /* sin espacio */ } }
export function cacheGet<T>(k: string): T | null { try { const r = localStorage.getItem('entrenos:cache:' + k); return r ? (JSON.parse(r) as T) : null } catch { return null } }

// ---- borrador de las series de una sesión ----
const draftKey = (id: string) => 'entrenos:draft:' + id
export function readDraft<T>(id: string): T[] | null {
  try { const v = JSON.parse(localStorage.getItem(draftKey(id)) ?? 'null'); return Array.isArray(v) && v.length > 0 ? (v as T[]) : null } catch { return null }
}
export function writeDraft(id: string, rows: unknown[]) { try { localStorage.setItem(draftKey(id), JSON.stringify(rows)) } catch { /* sin espacio */ } }
export function clearDraft(id: string) { try { localStorage.removeItem(draftKey(id)) } catch { /* nada */ } }

// ---- cola de entrenamientos pendientes de enviar ----
export type Pending = {
  sessionId: string
  scheduled_date: string | null
  rows: (SetRow & { id?: string })[]
  deleted: string[]
  done: boolean
  wasDone?: boolean
  feeling: number | null
  feeling_note: string | null
  completed_at: string | null
  error?: string
}
const KEY = 'entrenos:pending'
const read = (): Pending[] => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? (v as Pending[]) : [] } catch { return [] } }
const write = (l: Pending[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)) } catch { /* sin espacio */ } window.dispatchEvent(new Event('entrenos:pending')) }

export const pendingList = read
export const getPending = (sessionId: string) => read().find(p => p.sessionId === sessionId) ?? null
export const enqueue = (p: Pending) => write([...read().filter(x => x.sessionId !== p.sessionId), p])

export const pendingAsLog = (p: Pending): SessionLog => ({
  id: 'local-' + p.sessionId, session_id: p.sessionId, scheduled_date: p.scheduled_date,
  status: p.done || p.wasDone ? 'done' : 'planned', feeling: p.feeling, feeling_note: p.feeling_note
})

/** Envía un entrenamiento al servidor. Es repetible: se puede reintentar sin duplicar nada. */
export async function syncSession(p: Pending): Promise<SessionLog> {
  const patch: LogPatch = {}
  if (p.scheduled_date) patch.scheduled_date = p.scheduled_date
  if (p.done) Object.assign(patch, { status: 'done', feeling: p.feeling, feeling_note: p.feeling_note }, p.completed_at ? { completed_at: p.completed_at } : {})
  const l = await upsertLog(p.sessionId, patch)
  for (const id of p.deleted) await deleteSetLog(id)
  if (p.rows.length > 0) await saveSetLogs(l.id, p.rows)
  return l
}

let flushing = false
/** Intenta enviar todo lo pendiente. Devuelve cuántos entrenamientos se han enviado. */
export async function flushPending(): Promise<number> {
  if (flushing) return 0
  flushing = true
  let n = 0
  try {
    for (const p of read()) {
      try {
        const l = await syncSession(p)
        clearDraft(l.id); clearDraft('local-' + p.sessionId)
        write(read().filter(x => x.sessionId !== p.sessionId))
        n++
      } catch (e) {
        write(read().map(x => (x.sessionId === p.sessionId ? { ...x, error: (e as Error).message } : x)))
        break
      }
    }
  } finally { flushing = false }
  return n
}
