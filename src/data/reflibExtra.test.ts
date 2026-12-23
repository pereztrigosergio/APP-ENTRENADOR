import { describe, expect, it } from 'vitest'
import { REFLIB } from './reflib'
import { REFLIB_EXTRA, EXTRA_IMGS, EXTRA_ALIASES } from './reflibExtra'
import { fold, MUSCLE_GROUPS } from '../lib/helpers'

describe('ejercicios de core añadidos', () => {
  it('no repiten nombres y usan grupos válidos', () => {
    const names = [...REFLIB, ...REFLIB_EXTRA].map(e => fold(e[1]))
    expect(new Set(names).size).toBe(names.length)
    for (const [, , g, sec] of REFLIB_EXTRA) { expect(Object.keys(MUSCLE_GROUPS)).toContain(g); sec.forEach(x => expect(Object.keys(MUSCLE_GROUPS)).toContain(x)) }
  })
  it('el nº de fotos coincide con las direcciones', () => {
    for (const [id, , , , n] of REFLIB_EXTRA) expect(EXTRA_IMGS[id]?.length ?? 0).toBe(n)
  })
  it('los alias apuntan a ejercicios existentes', () => {
    for (const [, id] of EXTRA_ALIASES) expect(REFLIB.some(e => e[0] === id)).toBe(true)
  })
})
