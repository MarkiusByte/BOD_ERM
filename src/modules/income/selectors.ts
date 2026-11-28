import type { DB, PaymentMethod } from '@/core/domain'
import { methodLabel } from '@/core/format'

export type IncomeKind = 'venta' | 'cobro' | 'otro'
export interface IncomeEntry { id: string; date: string; kind: IncomeKind; label: string; amount: number; method: Exclude<PaymentMethod, 'credito'>; refId: string }

/**
 * Todo el dinero que efectivamente entró a caja:
 * ventas de contado + cobros de cuentas corrientes + otros ingresos.
 * Las ventas a cuenta no son ingreso hasta que se cobran.
 */
export function incomeEntries(db: DB): IncomeEntry[] {
  const cname = (id?: string) => db.customers.find(c => c.id === id)?.name
  return [
    ...db.sales.filter(s => !s.voided && s.method !== 'credito').map(s => ({ id: 's' + s.id, date: s.date, kind: 'venta' as const, label: `Venta #${s.number}${cname(s.customerId) ? ` · ${cname(s.customerId)}` : ''}`, amount: s.total, method: s.method as IncomeEntry['method'], refId: s.id })),
    ...db.payments.map(p => ({ id: 'p' + p.id, date: p.date, kind: 'cobro' as const, label: `Cobro · ${cname(p.customerId) ?? 'Cliente eliminado'}${p.note ? ` · ${p.note}` : ''}`, amount: p.amount, method: p.method, refId: p.id })),
    ...db.incomes.map(i => ({ id: 'i' + i.id, date: i.date, kind: 'otro' as const, label: i.concept, amount: i.amount, method: i.method, refId: i.id })),
  ]
}
export const kindLabel: Record<IncomeKind, string> = { venta: 'Venta contado', cobro: 'Cobro de cuenta', otro: 'Otro ingreso' }
export { methodLabel }
