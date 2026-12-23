// Formas de programar un ejercicio que se guardan sin cambiar la base de datos:
//  · tiempo e intervalos van en «reps»: «30s», «30-45s», «30s/15s» (trabajo/descanso; las series son rondas)
//  · superserie, tipo de carga y método van al principio de la nota: «[ss:A][load:bw+][m:drop] texto»
//  · bloque (ejercicios agrupados con la misma pauta): «[b:b1][bt:Circuito A]»

export type RepsKind = 'reps' | 'time' | 'interval'
export type Load = 'kg' | 'bw' | 'bwplus' | 'band'
export type Method = '' | 'drop' | 'rp' | 'fallo'
export type NoteMeta = { ss: string | null; load: Load; method: Method; text: string; block?: string | null; blockTitle?: string }

const LOAD_CODE: Record<string, Load> = { bw: 'bw', 'bw+': 'bwplus', band: 'band' }
const LOAD_TAG: Record<Load, string> = { kg: '', bw: 'bw', bwplus: 'bw+', band: 'band' }
const METHODS: Method[] = ['drop', 'rp', 'fallo']

export const cleanBlockTitle = (t: string): string => t.replace(/[\[\]\n\r]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 30)

export function parseNote(raw: string | null): NoteMeta {
  const meta: NoteMeta = { ss: null, load: 'kg', method: '', text: '' }
  let rest = raw ?? ''
  for (;;) {
    const m = rest.match(/^\[(ss|load|m|b|bt):([^\]]*)\]/)
    if (!m) break
    rest = rest.slice(m[0].length)
    if (m[1] === 'b') { if (/^[a-z0-9]{1,6}$/.test(m[2])) meta.block = m[2]; continue }
    if (m[1] === 'bt') { meta.blockTitle = cleanBlockTitle(m[2]); continue }
    if (m[1] === 'ss' && /^[A-D]$/.test(m[2])) meta.ss = m[2]
    else if (m[1] === 'load' && LOAD_CODE[m[2]]) meta.load = LOAD_CODE[m[2]]
    else if (m[1] === 'm' && METHODS.includes(m[2] as Method)) meta.method = m[2] as Method
  }
  meta.text = rest.trim()
  return meta
}

export function buildNote(meta: NoteMeta): string | null {
  const tags = (meta.ss ? '[ss:' + meta.ss + ']' : '') + (meta.load !== 'kg' ? '[load:' + LOAD_TAG[meta.load] + ']' : '') + (meta.method ? '[m:' + meta.method + ']' : '')
  const blockTags = meta.block ? '[b:' + meta.block + ']' + (meta.blockTitle ? '[bt:' + cleanBlockTitle(meta.blockTitle) + ']' : '') : ''
  const out = tags + blockTags + meta.text.trim()
  return out === '' ? null : out
}

export function repsKind(reps: string): RepsKind {
  if (/^\d+s\/\d+s$/.test(reps)) return 'interval'
  if (/^\d+(-\d+)?s$/.test(reps)) return 'time'
  return 'reps'
}
export const workSeconds = (reps: string): number | null => (repsKind(reps) === 'reps' ? null : parseInt(reps, 10))
export const restSeconds = (reps: string): number => (repsKind(reps) === 'interval' ? parseInt(reps.split('/')[1], 10) : 0)
export const repsLabel = (reps: string): string => ({ reps: 'Reps', time: 'Tiempo', interval: 'Intervalo' })[repsKind(reps)]

export function fmtSecs(n: number): string {
  if (n < 60) return n + ' s'
  const m = Math.floor(n / 60), s = n % 60
  return s === 0 ? m + ' min' : m + ' min ' + s + ' s'
}
/** «8-10», «30 s», «30-45 s» o «30 s / 15 s». */
export function describeReps(reps: string): string {
  const k = repsKind(reps)
  if (k === 'reps') return reps
  if (k === 'interval') return fmtSecs(parseInt(reps, 10)) + ' / ' + fmtSecs(restSeconds(reps))
  const [a, b] = reps.replace('s', '').split('-')
  return b ? a + '-' + b + ' s' : fmtSecs(parseInt(a, 10))
}

export const LOAD_NAME: Record<Load, string> = { kg: 'Kilos', bw: 'Peso corporal', bwplus: 'Peso corporal + kilos', band: 'Goma' }
export const METHOD_NAME: Record<Method, string> = { '': '', drop: 'Serie descendente', rp: 'Rest-pause', fallo: 'Hasta el fallo' }
export const METHOD_HELP: Record<Method, string> = {
  '': '',
  drop: 'Al acabar la serie, baja el peso un 20 % y sigue sin descanso hasta casi el fallo.',
  rp: 'Llega casi al fallo, descansa 15 segundos y haz unas repeticiones más. Repite dos veces.',
  fallo: 'Haz repeticiones hasta que no puedas mantener la técnica.'
}

/** «3 × 8-10 · 20 kg», «3 × 30 s · peso corporal», «6 × 30 s / 15 s · goma». */
export function describePauta(i: { sets: number; reps: string; weight_kg: number | null; note: string | null }): string {
  const load = parseNote(i.note).load
  const tail = load === 'kg' ? (i.weight_kg !== null ? ' · ' + i.weight_kg + ' kg' : '')
    : load === 'bw' ? ' · peso corporal'
    : load === 'band' ? ' · goma'
    : ' · peso corporal' + (i.weight_kg !== null ? ' + ' + i.weight_kg + ' kg' : '')
  return i.sets + ' × ' + describeReps(i.reps) + tail
}

/** Etiqueta de superserie de cada ejercicio de una sesión: A1, A2, B1… */
export function supersetLabels(items: { id: string; note: string | null }[]): Map<string, string> {
  const out = new Map<string, string>()
  const count: Record<string, number> = {}
  for (const i of items) {
    const ss = parseNote(i.note).ss
    if (!ss) continue
    count[ss] = (count[ss] ?? 0) + 1
    out.set(i.id, ss + count[ss])
  }
  return out
}

/** Siguiente código de bloque libre en una sesión: b1, b2… */
export function nextBlockId(items: { note: string | null }[]): string {
  const used = new Set(items.map(i => parseNote(i.note).block))
  let n = 1
  while (used.has('b' + n)) n++
  return 'b' + n
}

/** Letra del bloque según su orden de aparición en la sesión: «Bloque A», «Bloque B»… */
export function blockLetters(items: { note: string | null }[]): Map<string, string> {
  const out = new Map<string, string>()
  for (const i of items) { const b = parseNote(i.note).block; if (b && !out.has(b)) out.set(b, String.fromCharCode(65 + out.size)) }
  return out
}
