import type { Mutation } from '@/core/db'
import type { MovementType } from '@/core/domain'
import { uid } from '@/core/format'

export interface MovementInput { productId: string; type: MovementType; qty: number; unitCost?: number; reason: string; date: string; saleId?: string }

/** qty: para entrada/salida se toma el valor absoluto; para ajuste es la diferencia con signo */
export const addMovement = (m: MovementInput): Mutation => d => {
  const qty = m.type === 'entrada' ? Math.abs(m.qty) : m.type === 'salida' ? -Math.abs(m.qty) : m.qty
  const products = m.type === 'entrada' && m.unitCost ? d.products.map(p => p.id === m.productId ? { ...p, cost: m.unitCost! } : p) : d.products
  return { ...d, products, movements: [...d.movements, { id: uid(), date: m.date, productId: m.productId, type: m.type, qty, unitCost: m.unitCost, reason: m.reason, saleId: m.saleId }] }
}
export const deleteMovement = (id: string): Mutation => d => ({ ...d, movements: d.movements.filter(m => m.id !== id) })
