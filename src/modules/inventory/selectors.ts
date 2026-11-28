import type { DB } from '@/core/domain'

/** Stock actual = suma de todos los movimientos del producto */
export function stockMap(db: DB) {
  const m = new Map<string, number>()
  for (const mv of db.movements) m.set(mv.productId, (m.get(mv.productId) ?? 0) + mv.qty)
  return m
}
