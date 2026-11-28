import type { DB } from '@/core/domain'

/** Saldo de cuenta corriente = ventas a crédito + cargos (deuda existente, ajustes) - pagos. Positivo = el cliente debe. */
export function balanceMap(db: DB) {
  const m = new Map<string, number>()
  for (const s of db.sales) if (s.method === 'credito' && s.customerId && !s.voided) m.set(s.customerId, (m.get(s.customerId) ?? 0) + s.total)
  for (const c of db.charges) m.set(c.customerId, (m.get(c.customerId) ?? 0) + c.amount)
  for (const p of db.payments) m.set(p.customerId, (m.get(p.customerId) ?? 0) - p.amount)
  return m
}
