import { describe, it, expect } from 'vitest'
import { LIBRARY, planSync } from './library'
import { MUSCLE_GROUPS } from '../lib/helpers'

describe('biblioteca básica', () => {
  it('usa solo grupos válidos', () => {
    for (const [name, g, s] of LIBRARY) {
      expect(MUSCLE_GROUPS[g], name).toBeDefined()
      for (const x of s) expect(MUSCLE_GROUPS[x], name + ' → ' + x).toBeDefined()
    }
  })
  it('no repite nombres ni pone el principal como secundario', () => {
    const names = LIBRARY.map(l => l[0].toLowerCase())
    expect(new Set(names).size).toBe(names.length)
    for (const [name, g, s] of LIBRARY) {
      expect(s.includes(g), name).toBe(false)
      expect(new Set(s).size, name).toBe(s.length)
    }
  })
  it('los ejercicios de dorsales llevan codos pegados y los de espalda alta, codos a 45°', () => {
    for (const [name, g] of LIBRARY) {
      if (name.includes('(codos pegados)') || name.includes('(codo pegado)')) expect(g, name).toBe('dorsales')
      if (name.includes('(codos a 45°)')) expect(g, name).toBe('espalda_alta')
    }
  })
})

describe('planSync', () => {
  it('renombra los antiguos, actualiza grupos y añade los que faltan', () => {
    const list = [
      { id: '1', name: 'Remo con barra', muscle_group: 'espalda', secondary_groups: ['biceps'] },
      { id: '2', name: 'Curl con barra', muscle_group: 'biceps', secondary_groups: ['antebrazo'] }
    ]
    const { add, update } = planSync(list)
    expect(update).toHaveLength(1)
    expect(update[0].id).toBe('1')
    expect(update[0].patch.name).toBe('Remo con barra (codos a 45°)')
    expect(update[0].patch.muscle_group).toBe('espalda_alta')
    expect(add.length).toBe(LIBRARY.length - 2)
  })
})
