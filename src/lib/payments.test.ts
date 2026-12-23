import { describe, expect, it } from 'vitest'
import { buildUnits, formatEuro, monthStart, monthTitle, parseAmount, paymentsOf, shiftMonth, sumAmount, type PayGroup, type Payment } from './payments'

const clients = [{ client_id: 'a', name: 'Ana' }, { client_id: 'b', name: 'Luis' }, { client_id: 'c', name: 'Carlos' }]
const pay = (o: Partial<Payment>): Payment => ({ id: Math.random().toString(), client_id: null, group_id: null, paid_on: '2026-12-05', amount: 50, period: '2026-12-01', note: '', ...o })

describe('pagos', () => {
  it('agrupa parejas y deja sueltos al resto', () => {
    const groups: PayGroup[] = [{ id: 'g1', name: '', members: ['a', 'b'] }]
    const u = buildUnits(clients, groups)
    expect(u.map(x => x.label)).toEqual(['Ana + Luis', 'Carlos'])
    expect(u[0].kind).toBe('group')
    expect(u[1].kind).toBe('client')
  })
  it('un grupo con nombre usa ese nombre', () => {
    expect(buildUnits(clients, [{ id: 'g1', name: 'Pareja oferta', members: ['a', 'b'] }]).some(x => x.label === 'Pareja oferta' && x.kind === 'group')).toBe(true)
  })
  it('ignora miembros que ya no son clientes', () => {
    const u = buildUnits(clients, [{ id: 'g1', name: '', members: ['a', 'zzz'] }])
    expect(u.find(x => x.kind === 'group')?.names).toEqual(['Ana'])
  })
  it('el pago de un grupo cuenta para el grupo, no para sus miembros sueltos', () => {
    const u = buildUnits(clients, [{ id: 'g1', name: '', members: ['a', 'b'] }])
    const ps = [pay({ group_id: 'g1', amount: 90 }), pay({ client_id: 'c', amount: 50 }), pay({ client_id: 'c', period: '2026-11-01' })]
    expect(sumAmount(paymentsOf(u[0], ps, '2026-12-01'))).toBe(90)
    expect(sumAmount(paymentsOf(u[1], ps, '2026-12-01'))).toBe(50)
    expect(paymentsOf(u[1], ps, '2026-10-01')).toEqual([])
  })
  it('meses y dinero', () => {
    expect(monthStart('2026-12-17')).toBe('2026-12-01')
    expect(shiftMonth('2026-12-01', 1)).toBe('2027-01-01')
    expect(shiftMonth('2026-01-01', -1)).toBe('2025-12-01')
    expect(monthTitle('2026-12-01')).toBe('diciembre 2026')
    expect(parseAmount('80')).toBe(80)
    expect(parseAmount('80,5 €')).toBe(80.5)
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('-5')).toBeNull()
    expect(sumAmount([pay({ amount: 0.1 }), pay({ amount: 0.2 })])).toBe(0.3)
    expect(formatEuro(80)).toContain('80')
  })
})
