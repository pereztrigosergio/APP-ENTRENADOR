import { describe, it, expect } from 'vitest'
import { LIBRARY } from './library'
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
  it('tiene una cantidad razonable de ejercicios', () => {
    expect(LIBRARY.length).toBeGreaterThan(100)
  })
})
