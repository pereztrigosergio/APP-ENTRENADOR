import { describe, expect, it } from 'vitest'
import { REFLIB, REF_ALIASES } from './reflib'
import { LIBRARY } from './library'
import { fold, MUSCLE_GROUPS } from '../lib/helpers'

describe('biblioteca con fotos', () => {
  it('no repite nombres y usa grupos válidos', () => {
    const names = REFLIB.map(e => fold(e[1]))
    expect(new Set(names).size).toBe(names.length)
    for (const [, , g, sec, n] of REFLIB) {
      expect(Object.keys(MUSCLE_GROUPS)).toContain(g)
      sec.forEach(x => expect(Object.keys(MUSCLE_GROUPS)).toContain(x))
      expect(n).toBeGreaterThan(0)
    }
  })
  it('casi toda la biblioteca básica tiene foto', () => {
    const have = new Set([...REFLIB.map(e => fold(e[1])), ...REF_ALIASES.map(a => fold(a[0]))])
    const withPhoto = LIBRARY.filter(l => have.has(fold(l[0]))).length
    expect(withPhoto / LIBRARY.length).toBeGreaterThan(0.9)
  })
})
