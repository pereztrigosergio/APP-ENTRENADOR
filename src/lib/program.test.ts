import { describe, expect, it } from 'vitest'
import { normalizeProgram } from './program'

describe('normalizeProgram', () => {
  it('rellena lo que falte y descarta lo roto', () => {
    const w = normalizeProgram([
      { id: 'w1', week_number: 3, starts_on: '2026-12-14', sessions: [{ id: 's1', title: null, items: [{ id: 'i1', exercise_id: 'e1', sets: '3', reps: null, variants: null }, null] }] },
      { id: 'w2' },
      null
    ])
    expect(w).toHaveLength(1)
    const i = w[0].sessions[0].items[0]
    expect(w[0].sessions[0].title).toBe('Sesión')
    expect(i.sets).toBe(3); expect(i.reps).toBe('10'); expect(i.variants).toEqual([]); expect(i.note).toBeNull(); expect(i.weight_kg).toBeNull()
    expect(w[0].sessions[0].items).toHaveLength(1)
  })
  it('no falla con datos que no son una lista', () => { expect(normalizeProgram(null)).toEqual([]); expect(normalizeProgram({})).toEqual([]) })
})
