// Control de pagos del entrenador (solo apuntar quién ha pagado; no se cobra por la app).

export type Payment = { id: string; client_id: string | null; group_id: string | null; paid_on: string; amount: number; period: string; note: string }
export type PayGroup = { id: string; name: string; members: string[] }
/** Lo que paga junto: un cliente suelto, o una pareja/trío (grupo). */
export type PayUnit = { key: string; kind: 'client' | 'group'; clientId: string | null; groupId: string | null; label: string; names: string[] }

type ClientLite = { client_id: string; name: string }

export function buildUnits(clients: ClientLite[], groups: PayGroup[]): PayUnit[] {
  const nameOf = new Map(clients.map(c => [c.client_id, c.name]))
  const grouped = new Set<string>()
  const units: PayUnit[] = []
  for (const g of groups) {
    const names = g.members.map(id => nameOf.get(id)).filter((n): n is string => !!n)
    if (names.length === 0) continue
    g.members.forEach(id => grouped.add(id))
    units.push({ key: 'g:' + g.id, kind: 'group', clientId: null, groupId: g.id, label: g.name.trim() || names.join(' + '), names })
  }
  for (const c of clients) if (!grouped.has(c.client_id)) units.push({ key: 'c:' + c.client_id, kind: 'client', clientId: c.client_id, groupId: null, label: c.name, names: [c.name] })
  return units.sort((a, b) => a.label.localeCompare(b.label, 'es'))
}

export const paymentsOf = (u: PayUnit, payments: Payment[], period: string): Payment[] =>
  payments.filter(p => p.period === period && (u.kind === 'group' ? p.group_id === u.groupId : p.client_id === u.clientId))
    .sort((a, b) => a.paid_on.localeCompare(b.paid_on))

export const sumAmount = (ps: Payment[]): number => Math.round(ps.reduce((a, p) => a + p.amount, 0) * 100) / 100

/** «2026-12-17» → «2026-12-01» */
export const monthStart = (date: string): string => date.slice(0, 7) + '-01'

export function shiftMonth(period: string, n: number): string {
  const [y, m] = period.split('-').map(Number)
  const t = y * 12 + (m - 1) + n
  return Math.floor(t / 12) + '-' + String((t % 12) + 1).padStart(2, '0') + '-01'
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const monthTitle = (period: string): string => MONTHS[Number(period.slice(5, 7)) - 1] + ' ' + period.slice(0, 4)

export const formatEuro = (n: number): string => n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 === 0 ? 0 : 2 })

/** «80», «80,5» o «80.50» → número; null si no es válido. */
export function parseAmount(input: string): number | null {
  const t = input.trim().replace(/\s|€/g, '').replace(',', '.')
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null
  return Number(t)
}
