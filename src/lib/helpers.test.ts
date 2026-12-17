import { describe, it, expect } from 'vitest'
import { toCsv } from './csv'
import { normalizePublicId, friendlyError, ageFromBirthDate, parseReps, describeItem, firstNumber, buildSetRows, toUi, fromUi, pickLast, describeLast, diffLabels, monthGrid, weekRange, sessionDay, dateKey, groupLabel, formatSets, fold, groupByWeek, sessionStatusLabel, currentWeekIndex, weekSummary, adherence, volumeDelta, avgFeeling, periodStart, seriesFor, stepValue, deltaText, MEASURES, initialPrescription, plannedVolume, shiftWeek, weekEnd, monthWeeks, weekLabel, bucketByMonthWeek, weekPace, setsTotals, formatDoneSets, formatSetDone, changedItemsCount, changedPairs, type HistPoint, type HistoryRow, type SessionRow } from './helpers'

describe('normalizePublicId', () => {
  it('acepta con o sin # y en minúsculas', () => {
    expect(normalizePublicId(' #k4m92 ')).toBe('#K4M92')
    expect(normalizePublicId('k4m92')).toBe('#K4M92')
  })
  it('rechaza longitud incorrecta o caracteres ambiguos', () => {
    expect(normalizePublicId('#K4M9')).toBeNull()
    expect(normalizePublicId('#K4M0O')).toBeNull()
    expect(normalizePublicId('')).toBeNull()
  })
})

describe('friendlyError', () => {
  it('traduce códigos conocidos', () => {
    expect(friendlyError('P0001: cliente_no_existe')).toBe('No hay ningún cliente con ese ID')
  })
  it('da un mensaje genérico para errores desconocidos', () => {
    expect(friendlyError('boom')).toBe('Algo salió mal. Comprueba tu conexión e inténtalo de nuevo.')
  })
})

describe('ageFromBirthDate', () => {
  const today = new Date(2026, 10, 24)
  it('resta un año si aún no cumplió', () => {
    expect(ageFromBirthDate('2000-12-01', today)).toBe(25)
  })
  it('cuenta el año si ya cumplió', () => {
    expect(ageFromBirthDate('2000-06-15', today)).toBe(26)
  })
})

describe('parseReps', () => {
  it('acepta número fijo y rango', () => {
    expect(parseReps('8')).toBe('8')
    expect(parseReps(' 8 - 10 ')).toBe('8-10')
    expect(parseReps('8–10')).toBe('8-10')
  })
  it('rechaza valores inválidos', () => {
    expect(parseReps('')).toBeNull()
    expect(parseReps('10-8')).toBeNull()
    expect(parseReps('0')).toBeNull()
    expect(parseReps('ocho')).toBeNull()
    expect(parseReps('8-')).toBeNull()
  })
})

describe('describeItem', () => {
  it('muestra series, reps y kilos', () => {
    expect(describeItem({ sets: 4, reps: '8-10', weight_kg: 60 })).toBe('4 × 8-10 · 60 kg')
    expect(describeItem({ sets: 3, reps: '12', weight_kg: null })).toBe('3 × 12')
  })
})

describe('friendlyError extra', () => {
  it('traduce ejercicio en uso y duplicados', () => {
    expect(friendlyError('violates foreign key constraint')).toContain('en uso')
    expect(friendlyError('duplicate key value')).toBe('Eso ya existe')
  })
})

describe('serie a serie', () => {
  const item = { id: 'i1', position: 1, exercise_id: 'e1', exercise_name: 'Sentadilla', sets: 3, reps: '8-10', weight_kg: 60, note: null, variants: [] }
  it('firstNumber toma el primer número', () => {
    expect(firstNumber('8-10')).toBe(8)
    expect(firstNumber('12')).toBe(12)
  })
  it('buildSetRows crea una fila por serie con lo prescrito', () => {
    const rows = buildSetRows([item])
    expect(rows).toHaveLength(3)
    expect(rows[2]).toMatchObject({ set_number: 3, prescribed_reps: '8-10', prescribed_weight: 60, reps_done: 8, weight_done: 60, done: false })
  })
  it('fromUi acepta coma decimal y vacíos', () => {
    const ui = toUi(buildSetRows([item])[0])
    expect(fromUi({ ...ui, weightStr: '62,5', repsStr: '9' })).toMatchObject({ reps_done: 9, weight_done: 62.5 })
    expect(fromUi({ ...ui, weightStr: '', repsStr: '' })).toMatchObject({ reps_done: null, weight_done: null })
    expect('repsStr' in fromUi(ui)).toBe(false)
  })
})

describe('última vez', () => {
  const h = (log: string, at: string | null, set: number, reps: number, w: number, done = true): HistoryRow =>
    ({ exercise_id: 'e1', set_number: set, reps_done: reps, weight_done: w, done, session_log_id: log, completed_at: at })
  const rows = [
    h('A', '2026-11-10T10:00:00+00:00', 1, 8, 55), h('A', '2026-11-10T10:00:00+00:00', 2, 8, 55),
    h('B', '2026-11-17T10:00:00+00:00', 1, 8, 60), h('B', '2026-11-17T10:00:00+00:00', 2, 7, 60),
    h('B', '2026-11-17T10:00:00+00:00', 3, 6, 60, false)
  ]
  it('usa la sesión terminada más reciente y solo series hechas', () => {
    const last = pickLast(rows)
    expect(last.e1[1]).toEqual({ reps: 8, weight: 60 })
    expect(last.e1[2]).toEqual({ reps: 7, weight: 60 })
    expect(last.e1[3]).toBeUndefined()
  })
  it('ignora la sesión actual', () => {
    expect(pickLast(rows, 'B').e1[1]).toEqual({ reps: 8, weight: 55 })
  })
  it('buildSetRows rellena con la pauta y deja los kilos vacíos si no hay', () => {
    const item = { id: 'i1', position: 1, exercise_id: 'e1', exercise_name: 'X', sets: 3, reps: '8-10', weight_kg: 40, note: null, variants: [] }
    const r = buildSetRows([item])
    expect(r[1]).toMatchObject({ reps_done: 8, weight_done: 40 })
    expect(buildSetRows([{ ...item, weight_kg: null }])[0].weight_done).toBeNull()
  })
  it('describeLast', () => {
    expect(describeLast({ reps: 8, weight: 60 })).toBe('8 × 60 kg')
    expect(describeLast(undefined)).toBe('—')
  })
})

describe('progreso del cliente', () => {
  const base = { done: true, prescribed_reps: '8-10', prescribed_weight: 60, reps_done: 9, weight_done: 60 }
  it('sin diferencias dentro de la pauta', () => {
    expect(diffLabels(base)).toEqual([])
  })
  it('detecta más kilos y menos repeticiones', () => {
    expect(diffLabels({ ...base, weight_done: 62.5 })).toEqual([{ text: '+2,5 kg', kind: 'more' }])
    expect(diffLabels({ ...base, reps_done: 7 })).toEqual([{ text: '−1 rep', kind: 'less' }])
    expect(diffLabels({ ...base, reps_done: 12 })).toEqual([{ text: '+2 reps', kind: 'more' }])
  })
  it('ignora series no hechas y extras', () => {
    expect(diffLabels({ ...base, done: false })).toEqual([])
    expect(diffLabels({ ...base, prescribed_reps: null })).toEqual([])
  })
  it('monthGrid empieza en lunes (noviembre 2026 empieza en domingo)', () => {
    const g = monthGrid(2026, 10)
    expect(g.slice(0, 6)).toEqual([null, null, null, null, null, null])
    expect(g[6]).toBe(1)
    expect(g).toHaveLength(36)
  })
  it('weekRange va de lunes a lunes', () => {
    const [a, b] = weekRange(new Date(2026, 10, 25))
    expect(dateKey(a)).toBe('2026-11-23')
    expect(dateKey(b)).toBe('2026-11-30')
  })
  it('sessionDay usa la fecha de terminada y, si no, la elegida', () => {
    expect(sessionDay({ completed_at: null, scheduled_date: '2026-11-27' })).toBe('2026-11-27')
    expect(sessionDay({ completed_at: new Date(2026, 10, 23, 18, 0).toISOString(), scheduled_date: '2026-11-22' })).toBe('2026-11-23')
  })
  it('groupLabel', () => {
    expect(groupLabel('triceps')).toBe('Tríceps')
    expect(groupLabel('sin_grupo')).toBe('Sin grupo')
  })
})

describe('formato de series y búsqueda', () => {
  it('formatSets', () => {
    expect(formatSets(12)).toBe('12')
    expect(formatSets(10.5)).toBe('10,5')
  })
  it('fold quita tildes y mayúsculas', () => {
    expect(fold('Sentadilla Búlgara')).toBe('sentadilla bulgara')
  })
})

describe('registro por semanas', () => {
  const r = (week: number, pos: number, status: SessionRow['status'], done = 0): SessionRow => ({
    log_id: null, session_id: 's' + week + pos, week_id: 'w' + week, week_number: week, session_position: pos, title: 'S' + pos,
    scheduled_date: null, status, feeling: null, feeling_note: null, completed_at: null, sets_total: 10, sets_done: done
  })
  it('agrupa por semana ordenando semanas y sesiones', () => {
    const g = groupByWeek([r(2, 2, 'new'), r(1, 1, 'done'), r(2, 1, 'planned', 3)])
    expect(g.map(x => x.week_number)).toEqual([1, 2])
    expect(g[1].sessions.map(x => x.session_position)).toEqual([1, 2])
  })
  it('etiquetas de estado', () => {
    expect(sessionStatusLabel(r(1, 1, 'done'))).toBe('Hecha')
    expect(sessionStatusLabel(r(1, 1, 'planned', 3))).toBe('Empezada')
    expect(sessionStatusLabel(r(1, 1, 'planned', 0))).toBe('Planificada')
    expect(sessionStatusLabel(r(1, 1, 'new'))).toBe('Sin empezar')
  })
})

describe('resumen del cliente', () => {
  const r = (week: number, pos: number, status: SessionRow['status'], feeling: number | null = null, at: string | null = null): SessionRow => ({
    log_id: status === 'new' ? null : 'l', session_id: 's' + week + pos, week_id: 'w' + week, week_number: week, session_position: pos, title: 'S',
    scheduled_date: null, status, feeling, feeling_note: null, completed_at: at, sets_total: 10, sets_done: 0
  })
  const rows = [r(1, 1, 'done', 4, '2026-11-02T10:00:00Z'), r(1, 2, 'done', 2, '2026-11-04T10:00:00Z'), r(2, 1, 'done', 5, '2026-11-09T10:00:00Z'), r(2, 2, 'new'), r(3, 1, 'new')]
  it('semana actual y resumen', () => {
    expect(currentWeekIndex(groupByWeek(rows))).toBe(1)
    expect(weekSummary(rows)).toBe('Semana 2 · 1 de 2 sesiones')
    expect(weekSummary([])).toBe('Sin semana publicada')
  })
  it('cumplimiento', () => {
    expect(adherence(groupByWeek(rows))).toEqual({ done: 3, total: 4, pct: 75 })
  })
  it('diferencia de volumen entre semanas', () => {
    const d = volumeDelta([{ muscle_group: 'pecho', sets_done: 10, tonnage: 0 }], [{ muscle_group: 'pecho', sets_done: 8, tonnage: 0 }, { muscle_group: 'core', sets_done: 4, tonnage: 0 }])
    expect(d[0]).toEqual({ muscle_group: 'pecho', now: 10, before: 8, delta: 2 })
    expect(d[1].delta).toBe(-4)
  })
  it('sensación media', () => {
    expect(avgFeeling(rows)).toBe(4)
    expect(avgFeeling([])).toBeNull()
  })
})

describe('gráficas', () => {
  const h = (d: string, w: number | null, e: number | null, v: number): HistPoint => ({ session_date: d, top_weight: w, top_reps: 8, est_1rm: e, volume: v, sets: 4 })
  const pts = [h('2026-01-10T10:00:00Z', 50, 63, 1600), h('2026-10-10T10:00:00Z', 60, 76, 1920), h('2026-11-10T10:00:00Z', null, null, 0)]
  it('periodStart', () => {
    expect(periodStart('all', new Date(2026, 10, 25))).toBeNull()
    expect(periodStart('3m', new Date(2026, 10, 25))).toEqual(new Date(2026, 7, 25))
  })
  it('seriesFor filtra por periodo y descarta valores vacíos', () => {
    expect(seriesFor(pts, 'weight', null).map(p => p.y)).toEqual([50, 60])
    expect(seriesFor(pts, 'weight', new Date(2026, 7, 25)).map(p => p.y)).toEqual([60])
    expect(seriesFor(pts, 'volume', null).map(p => p.y)).toEqual([1600, 1920])
  })
})

describe('stepValue', () => {
  it('series: sube, baja y respeta límites', () => {
    const o = { min: 1, max: 20 }
    expect(stepValue('4', 1, 1, o)).toBe('5')
    expect(stepValue('1', -1, 1, o)).toBe('1')
    expect(stepValue('20', 1, 1, o)).toBe('20')
  })
  it('kilos: pasos de 2,5, vacío por debajo de 0 y arranque en 20', () => {
    const o = { min: 0, allowEmpty: true, start: 20 }
    expect(stepValue('60', -1, 2.5, o)).toBe('57.5')
    expect(stepValue('0', -1, 2.5, o)).toBe('')
    expect(stepValue('', 1, 2.5, o)).toBe('20')
    expect(stepValue('62,5', 1, 2.5, o)).toBe('65')
  })
})

describe('medidas', () => {
  it('deltaText', () => {
    expect(deltaText(81, 82.5)).toBe('−1,5')
    expect(deltaText(83, 82)).toBe('+1')
    expect(deltaText(82, 82)).toBe('')
    expect(deltaText(null, 82)).toBe('')
  })
  it('cada medida tiene una descripción de cómo se mide', () => {
    for (const m of MEASURES) expect(m.help.length, m.key).toBeGreaterThan(20)
  })
})

describe('meses y semanas', () => {
  it('noviembre 2026 tiene 6 semanas que van de lunes a domingo', () => {
    const w = monthWeeks(2026, 10)
    expect(w).toHaveLength(6)
    expect(w[0]).toEqual({ start: '2026-10-26', end: '2026-11-01' })
    expect(w[5]).toEqual({ start: '2026-11-30', end: '2026-12-06' })
  })
  it('weekLabel', () => {
    expect(weekLabel('2026-11-23', '2026-11-29')).toBe('23 nov – 29 nov')
  })
  it('bucketByMonthWeek reparte por semana y descarta lo de otros meses', () => {
    const b = bucketByMonthWeek(['2026-11-01', '2026-11-25', '2026-12-02', null], d => d, 2026, 10)
    expect(b[0].items).toEqual(['2026-11-01'])
    expect(b[4].items).toEqual(['2026-11-25'])
    expect(b.flatMap(x => x.items)).toHaveLength(2)
  })
})

describe('csv', () => {
  it('usa ; y coma decimal, escapa comillas y saltos', () => {
    expect(toCsv([['a;b', 62.5, true, null, 'di "hola"']])).toBe('"a;b";62,5;Sí;;"di ""hola"""')
  })
})

describe('programar', () => {
  const item = (id: string, ex: string, pos: number, sets: number, reps: string, kg: number | null) => ({ id, position: pos, exercise_id: ex, sets, reps, weight_kg: kg, note: null, item_variants: [] })
  const weeks = [
    { id: 'w1', week_number: 1, starts_on: '2026-12-07', visible: true, program_sessions: [{ id: 's1', position: 1, title: 'A', program_items: [item('i1', 'sq', 1, 4, '8', 50)] }] },
    { id: 'w2', week_number: 2, starts_on: '2026-12-14', visible: true, program_sessions: [{ id: 's2', position: 1, title: 'A', program_items: [item('i2', 'sq', 1, 5, '5', 60)] }] }
  ]
  it('usa lo último que se le puso al cliente', () => {
    expect(initialPrescription('sq', weeks)).toEqual({ sets: 5, reps: '5', weight_kg: 60 })
  })
  it('si no hay, las series y repeticiones habituales del ejercicio, sin kilos', () => {
    expect(initialPrescription('pb', weeks, { default_sets: 4, default_reps: '8-10' })).toEqual({ sets: 4, reps: '8-10', weight_kg: null })
    expect(initialPrescription('pb', weeks)).toEqual({ sets: 3, reps: '10', weight_kg: null })
  })
  it('volumen programado reparte principal y secundarios', () => {
    const ex = [{ id: 'sq', name: 'Sentadilla', muscle_group: 'cuadriceps', secondary_groups: ['gluteos'], default_variants: [], default_sets: null, default_reps: null }]
    const v = plannedVolume(weeks[1].program_sessions, ex)
    expect(v[0]).toEqual({ muscle_group: 'cuadriceps', sets_done: 5, tonnage: 1500 })
    expect(v[1]).toEqual({ muscle_group: 'gluteos', sets_done: 2.5, tonnage: 0 })
  })
})

describe('semanas con fecha', () => {
  it('weekEnd y shiftWeek', () => {
    expect(weekEnd('2026-12-07')).toBe('2026-12-13')
    expect(shiftWeek('2026-12-07', 1)).toEqual({ start: '2026-12-14', end: '2026-12-20' })
    expect(shiftWeek('2026-12-28', 1)).toEqual({ start: '2027-01-04', end: '2027-01-10' })
  })
})

describe('weekPace', () => {
  it('sin sesiones, completa, al día y retrasado', () => {
    expect(weekPace(0, 0, 3)).toBe('none')
    expect(weekPace(3, 3, 2)).toBe('complete')
    expect(weekPace(3, 0, 1)).toBe('ok')
    expect(weekPace(3, 1, 3)).toBe('ok')
    expect(weekPace(3, 0, 3)).toBe('late')
  })
})

describe('setsTotals', () => {
  it('cuenta las series marcadas y las que tienen kilos aunque falte el ✓', () => {
    const t = setsTotals([
      { done: true, reps_done: 10, weight_done: 20 },
      { done: false, reps_done: 8, weight_done: 20 },
      { done: false, reps_done: null, weight_done: null }
    ])
    expect(t).toEqual({ sets: 2, kg: 360 })
  })
})

describe('formatDoneSets', () => {
  it('mismo peso o pesos distintos', () => {
    expect(formatDoneSets([{ reps_done: 10, weight_done: 20 }, { reps_done: 10, weight_done: 20 }, { reps_done: 8, weight_done: 20 }])).toBe('20 kg × 10, 10, 8')
    expect(formatDoneSets([{ reps_done: 10, weight_done: 20 }, { reps_done: 8, weight_done: 22.5 }])).toBe('10×20 · 8×22,5 kg')
  })
})

describe('formatSetDone', () => {
  it('sin kilos anotados enseña la pauta', () => {
    expect(formatSetDone({ reps_done: 10, weight_done: null, prescribed_reps: '10', prescribed_weight: 20 })).toBe('10 reps · sin kilos anotados (pauta: 20 kg)')
    expect(formatSetDone({ reps_done: 10, weight_done: 20, prescribed_reps: '10', prescribed_weight: 20 })).toBe('10 × 20 kg')
  })
})

describe('changedItemsCount', () => {
  it('cuenta los ejercicios cambiados una sola vez', () => {
    expect(changedItemsCount([
      { item_id: 'a', exercise_name: 'Press de banca', prescribed_exercise: 'Press de banca' },
      { item_id: 'b', exercise_name: 'Remo en polea', prescribed_exercise: 'Remo con barra' },
      { item_id: 'b', exercise_name: 'Remo en polea', prescribed_exercise: 'Remo con barra' }
    ])).toBe(1)
  })
})

describe('changedPairs', () => {
  it('escribe original → hecho', () => {
    expect(changedPairs([{ item_id: 'b', exercise_name: 'Remo en polea', prescribed_exercise: 'Remo con barra' }, { item_id: 'b', exercise_name: 'Remo en polea', prescribed_exercise: 'Remo con barra' }]))
      .toEqual(['Remo con barra → Remo en polea'])
  })
})
