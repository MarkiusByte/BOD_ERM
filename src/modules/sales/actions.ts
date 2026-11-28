import type { Mutation } from '@/core/db'
import type { PaymentMethod, Sale, SaleItem } from '@/core/domain'
import { uid } from '@/core/format'
import { addMovement } from '@/modules/inventory/actions'
import { shortages } from '@/modules/inventory/selectors'

export interface SaleInput { customerId?: string; items: SaleItem[]; discount: number; method: PaymentMethod; note: string; date: string }

export function buildSale(s: SaleInput, lastNumber: number): Sale {
  const subtotal = s.items.reduce((a, i) => a + i.qty * i.price, 0)
  return { id: uid(), number: lastNumber + 1, date: s.date, customerId: s.customerId, items: s.items, discount: s.discount, total: Math.max(0, subtotal - s.discount), method: s.method, note: s.note }
}
export const lastSaleNumber = (sales: Sale[]) => sales.reduce((a, x) => Math.max(a, x.number), 0)

/** Registra la venta y descuenta el stock usando el módulo de inventario */
export const recordSale = (sale: Sale): Mutation => d => shortages(d, sale.items).length ? d :
  sale.items.reduce((acc, i) => addMovement({ productId: i.productId, type: 'salida', qty: i.qty, reason: `Venta #${sale.number}`, date: sale.date, saleId: sale.id })(acc), { ...d, sales: [...d.sales, sale] })

/** Anula: la venta queda en el historial, el stock vuelve */
export const voidSale = (id: string): Mutation => d => ({ ...d, sales: d.sales.map(s => s.id === id ? { ...s, voided: true } : s), movements: d.movements.filter(m => m.saleId !== id) })
