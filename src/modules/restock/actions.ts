import type { Mutation } from '@/core/db'
import type { Restock } from '@/core/domain'
import { uid } from '@/core/format'
import { addMovement } from '@/modules/inventory/actions'
import { wouldGoNegative } from '@/modules/inventory/selectors'

export type RestockInput = Omit<Restock, 'id' | 'total'>

/** Registra la compra y suma el stock (y actualiza el costo) de cada producto */
export function buildRestock(r: RestockInput): Restock {
  return { ...r, id: uid(), total: r.items.reduce((a, i) => a + i.qty * i.unitCost, 0) }
}
export const recordRestock = (r: Restock): Mutation => d =>
  r.items.reduce((acc, i) => addMovement({ productId: i.productId, type: 'entrada', qty: i.qty, unitCost: i.unitCost || undefined, reason: `Re-stock${r.supplier ? ` · ${r.supplier}` : ''}${r.invoiceNumber ? ` · Fact. ${r.invoiceNumber}` : ''}`, date: r.date, restockId: r.id })(acc), { ...d, restocks: [...d.restocks, r] })

/** Solo cambia datos de la factura (proveedor, número, nota, fotos); los ítems no se editan */
export const updateRestockInfo = (id: string, patch: Partial<Pick<Restock, 'supplier' | 'invoiceNumber' | 'note' | 'attachments' | 'date'>>): Mutation => d => ({ ...d, restocks: d.restocks.map(r => r.id === id ? { ...r, ...patch } : r) })

export const canDeleteRestock = (d: Parameters<Mutation>[0], id: string) => !wouldGoNegative(d, d.movements.filter(m => m.restockId === id))
export const deleteRestock = (id: string): Mutation => d => canDeleteRestock(d, id) ? { ...d, restocks: d.restocks.filter(r => r.id !== id), movements: d.movements.filter(m => m.restockId !== id) } : d
