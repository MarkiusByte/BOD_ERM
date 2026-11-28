import { useMemo } from 'react'
import { useStore } from '@/core/store'
import * as actions from './actions'
import { stockMap, wouldGoNegative } from './selectors'

export { stockMap, stockOf, shortages, wouldGoNegative } from './selectors'
export { default as StockBadge } from './components/StockBadge'

export function useStock() {
  const { db } = useStore()
  const stock = useMemo(() => stockMap(db), [db])
  return { stock, of: (productId: string) => stock.get(productId) ?? 0, lowStock: db.products.filter(p => p.active && (stock.get(p.id) ?? 0) <= p.minStock) }
}

export function useInventory() {
  const { db, update } = useStore()
  return { movements: db.movements, canDelete: (id: string) => !wouldGoNegative(db, db.movements.filter(m => m.id === id)), add: (m: actions.MovementInput) => update(actions.addMovement(m)), remove: (id: string) => update(actions.deleteMovement(id)) }
}
