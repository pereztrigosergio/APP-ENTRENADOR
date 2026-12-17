import { clientSessionSets } from './api'
import type { DetailSet } from './helpers'

const cache = new Map<string, DetailSet[]>()
/** Series de una sesión ya hecha; se guardan para no pedirlas dos veces. */
export async function cachedSets(logId: string): Promise<DetailSet[]> {
  let s = cache.get(logId)
  if (!s) { s = await clientSessionSets(logId); cache.set(logId, s) }
  return s
}

/** Olvida las series guardadas de una sesión (tras corregirlas). */
export const clearSets = (logId: string) => { cache.delete(logId) }
