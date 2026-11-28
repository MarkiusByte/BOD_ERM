import type { Mutation } from '@/core/db'
import type { MovementType } from '@/core/domain'
import { uid } from '@/core/format'
import { stockOf, wouldGoNegative } from './selectors'

export interface MovementInput { productId: string; type: MovementType; qty: number; unitCost?: number; reason: string; date: string; saleId?: string; restockId?: string }

/**
 * qty: para entrada/salida se toma el valor absoluto; para ajuste es la diferencia con signo.
 * Regla del negocio: el stock nunca queda negativo. Si el movimiento lo dejaría negativo, se ignora
 * (las pantallas ya lo impiden antes; esto es la red de seguridad).
 */
export const addMovement = (m: MovementInput): Mutation => d => {
  const qty = m.type === 'entrada' ? Math.abs(m.qty) : m.type === 'salida' ? -Math.abs(m.qty) : m.qty
  if (stockOf(d, m.productId) + qty < 0) return d
  const products = m.type === 'entrada' && m.unitCost ? d.products.map(p => p.id === m.productId ? { ...p, cost: m.unitCost! } : p) : d.products
  return { ...d, products, movements: [...d.movements, { id: uid(), date: m.date, productId: m.productId, type: m.type, qty, unitCost: m.unitCost, reason: m.reason, saleId: m.saleId, restockId: m.restockId }] }
}

export const deleteMovement = (id: string): Mutation => d => {
  const removed = d.movements.filter(m => m.id === id)
  return wouldGoNegative(d, removed) ? d : { ...d, movements: d.movements.filter(m => m.id !== id) }
}
