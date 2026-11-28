import type { DB, StockMovement } from '@/core/domain'

/** Stock actual = suma de todos los movimientos del producto */
export function stockMap(db: DB) {
  const m = new Map<string, number>()
  for (const mv of db.movements) m.set(mv.productId, (m.get(mv.productId) ?? 0) + mv.qty)
  return m
}
export const stockOf = (db: DB, productId: string) => db.movements.reduce((a, m) => m.productId === productId ? a + m.qty : a, 0)

/** ¿Quitar estos movimientos dejaría algún producto con stock negativo? */
export function wouldGoNegative(db: DB, removed: StockMovement[]) {
  const stock = stockMap(db)
  const delta = new Map<string, number>()
  for (const m of removed) delta.set(m.productId, (delta.get(m.productId) ?? 0) + m.qty)
  return [...delta].some(([pid, q]) => (stock.get(pid) ?? 0) - q < -1e-9)
}

/** ¿Hay stock para estos ítems (sumando repetidos)? Devuelve los que no alcanzan. */
export function shortages(db: DB, items: { productId: string; qty: number }[]) {
  const stock = stockMap(db)
  const need = new Map<string, number>()
  for (const i of items) need.set(i.productId, (need.get(i.productId) ?? 0) + i.qty)
  return [...need].filter(([pid, q]) => q > (stock.get(pid) ?? 0) + 1e-9).map(([productId, qty]) => ({ productId, qty, available: stock.get(productId) ?? 0 }))
}
