import type { Mutation } from '@/core/db'
import type { Product, StockMovement } from '@/core/domain'
import { uid } from '@/core/format'

export type ProductInput = Omit<Product, 'id' | 'createdAt'> & { id?: string }

export const saveProduct = (p: ProductInput, initialStock = 0): Mutation => d => {
  if (p.id) return { ...d, products: d.products.map(x => x.id === p.id ? { ...x, ...p } as Product : x) }
  const prod: Product = { ...p, id: uid(), createdAt: new Date().toISOString() }
  const mv: StockMovement[] = initialStock ? [{ id: uid(), date: prod.createdAt, productId: prod.id, type: 'entrada', qty: initialStock, unitCost: prod.cost, reason: 'Stock inicial' }] : []
  return { ...d, products: [...d.products, prod], movements: [...d.movements, ...mv] }
}

export const deleteProduct = (id: string): Mutation => d => ({ ...d, products: d.products.filter(p => p.id !== id), movements: d.movements.filter(m => m.productId !== id) })

/** Actualización masiva (ej. desde Excel): cambia precios/costos de existentes y crea los nuevos */
export const bulkUpsertProducts = (updates: { id?: string; data: Partial<ProductInput> }[]): Mutation => d => {
  const byId = new Map(updates.filter(u => u.id).map(u => [u.id!, u.data]))
  const now = new Date().toISOString()
  const created: Product[] = updates.filter(u => !u.id).map(u => ({ code: '', name: '', category: '', unit: 'unidad', cost: 0, price: 0, minStock: 0, active: true, ...u.data, id: uid(), createdAt: now }))
  return { ...d, products: [...d.products.map(p => byId.has(p.id) ? { ...p, ...byId.get(p.id) } : p), ...created] }
}
