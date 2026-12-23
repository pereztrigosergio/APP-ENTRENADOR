import { describe, expect, it } from 'vitest'
import { blockLetters, buildNote, cleanBlockTitle, describePauta, describeReps, nextBlockId, parseNote, repsKind, restSeconds, supersetLabels, workSeconds } from './methods'
import { parseReps } from './helpers'

describe('notas con etiquetas', () => {
  it('lee y vuelve a escribir las etiquetas', () => {
    const m = parseNote('[ss:B][load:bw+][m:drop] Con control')
    expect(m).toEqual({ ss: 'B', load: 'bwplus', method: 'drop', text: 'Con control' })
    expect(buildNote(m)).toBe('[ss:B][load:bw+][m:drop]Con control')
    expect(parseNote(buildNote(m)).text).toBe('Con control')
  })
  it('una nota normal no cambia', () => {
    expect(parseNote('Sube despacio')).toEqual({ ss: null, load: 'kg', method: '', text: 'Sube despacio' })
    expect(buildNote({ ss: null, load: 'kg', method: '', text: 'Sube despacio' })).toBe('Sube despacio')
    expect(buildNote({ ss: null, load: 'kg', method: '', text: '' })).toBeNull()
    expect(parseNote(null).text).toBe('')
  })
})

describe('tiempo e intervalos', () => {
  it('reconoce el tipo y los segundos', () => {
    expect(repsKind('10')).toBe('reps'); expect(repsKind('8-10')).toBe('reps')
    expect(repsKind('30s')).toBe('time'); expect(repsKind('30-45s')).toBe('time'); expect(repsKind('30s/15s')).toBe('interval')
    expect(workSeconds('45s')).toBe(45); expect(workSeconds('30s/15s')).toBe(30); expect(workSeconds('10')).toBeNull()
    expect(restSeconds('30s/15s')).toBe(15); expect(restSeconds('30s')).toBe(0)
  })
  it('se escribe de forma legible', () => {
    expect(describeReps('8-10')).toBe('8-10'); expect(describeReps('30s')).toBe('30 s'); expect(describeReps('90s')).toBe('1 min 30 s')
    expect(describeReps('30-45s')).toBe('30-45 s'); expect(describeReps('30s/15s')).toBe('30 s / 15 s')
    expect(describePauta({ sets: 3, reps: '30s', weight_kg: null, note: '[load:bw]' })).toBe('3 × 30 s · peso corporal')
    expect(describePauta({ sets: 3, reps: '10', weight_kg: 5, note: '[load:bw+]' })).toBe('3 × 10 · peso corporal + 5 kg')
  })
  it('parseReps acepta repeticiones, tiempo e intervalos', () => {
    expect(parseReps('8-10')).toBe('8-10'); expect(parseReps('30s')).toBe('30s'); expect(parseReps('30 seg')).toBe('30s')
    expect(parseReps('30-45s')).toBe('30-45s'); expect(parseReps('30s/15s')).toBe('30s/15s')
    expect(parseReps('s')).toBeNull(); expect(parseReps('45-30s')).toBeNull(); expect(parseReps('0s')).toBeNull(); expect(parseReps('abc')).toBeNull()
  })
})

describe('superseries', () => {
  it('numera A1, A2, B1', () => {
    const m = supersetLabels([{ id: 'a', note: '[ss:A]' }, { id: 'b', note: null }, { id: 'c', note: '[ss:A]x' }, { id: 'd', note: '[ss:B]' }])
    expect([...m.entries()]).toEqual([['a', 'A1'], ['c', 'A2'], ['d', 'B1']])
  })
})

describe('bloques', () => {
  it('guarda y recupera el bloque junto al resto de marcas', () => {
    const note = buildNote({ ss: null, load: 'bw', method: '', text: 'ojo con la espalda', block: 'b2', blockTitle: 'Circuito de core' })
    expect(note).toBe('[load:bw][b:b2][bt:Circuito de core]ojo con la espalda')
    const m = parseNote(note)
    expect(m).toMatchObject({ block: 'b2', blockTitle: 'Circuito de core', load: 'bw', text: 'ojo con la espalda' })
  })
  it('las notas antiguas siguen igual', () => {
    expect(parseNote('[ss:A][m:drop] texto')).toMatchObject({ ss: 'A', method: 'drop', text: 'texto' })
    expect(parseNote('[ss:A][m:drop] texto').block ?? null).toBeNull()
    expect(buildNote({ ss: 'A', load: 'kg', method: 'drop', text: 'texto' })).toBe('[ss:A][m:drop]texto')
  })
  it('quita los corchetes del nombre', () => {
    expect(cleanBlockTitle('  A [x]\nB ')).toBe('A x B')
  })
  it('elige el siguiente código libre y la letra por orden', () => {
    const items = [{ note: '[b:b1]' }, { note: null }, { note: '[b:b3][bt:X]' }, { note: '[b:b1]' }]
    expect(nextBlockId(items)).toBe('b2')
    const l = blockLetters(items)
    expect(l.get('b1')).toBe('A')
    expect(l.get('b3')).toBe('B')
  })
})
