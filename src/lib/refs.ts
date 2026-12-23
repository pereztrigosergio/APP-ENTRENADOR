import { fold } from './helpers'
import { EXTRA_IMGS, EXTRA_ALIASES, REFLIB_EXTRA } from '../data/reflibExtra'

export const refImgUrl = (id: string, n: number) =>
  EXTRA_IMGS[id]?.[n] ?? 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/' + encodeURIComponent(id) + '/' + n + '.jpg'
export const youtubeUrl = (name: string) =>
  'https://www.youtube.com/results?search_query=' + encodeURIComponent(name + ' técnica ejercicio')

export type RefEntry = { id: string; name: string; group: string; secondary: string[]; n: number }
type Refs = { list: RefEntry[]; byName: Map<string, RefEntry> }

let cache: Promise<Refs> | null = null
/** Carga (una sola vez) la biblioteca con fotos. Va aparte para no hacer pesada la app al abrirla. */
export function loadRefs(): Promise<Refs> {
  if (!cache) {
    cache = import('../data/reflib').then(m => {
      const list: RefEntry[] = [...m.REFLIB, ...REFLIB_EXTRA].map(([id, name, group, secondary, n]) => ({ id, name, group, secondary, n }))
      list.sort((a, b) => a.name.localeCompare(b.name, 'es'))
      const byName = new Map(list.map(e => [fold(e.name), e]))
      const byId = new Map(list.map(e => [e.id, e]))
      for (const [name, id] of [...m.REF_ALIASES, ...EXTRA_ALIASES]) { const e = byId.get(id); if (e) byName.set(fold(name), e) }
      return { list, byName }
    })
    cache.catch(() => { cache = null })
  }
  return cache
}
