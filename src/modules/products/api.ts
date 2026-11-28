import { useMemo } from 'react'
import { useStore } from '@/core/store'
import * as actions from './actions'

export type { ProductInput } from './actions'
export { default as ProductPicker } from './components/ProductPicker'

export function useProducts() {
  const { db, update } = useStore()
  const categories = useMemo(() => [...new Set(db.products.map(p => p.category).filter(Boolean))].sort(), [db.products])
  return {
    products: db.products,
    categories,
    byId: (id: string) => db.products.find(p => p.id === id),
    save: (p: actions.ProductInput, initialStock?: number) => update(actions.saveProduct(p, initialStock)),
    remove: (id: string) => update(actions.deleteProduct(id)),
    bulkUpsert: (u: Parameters<typeof actions.bulkUpsertProducts>[0]) => update(actions.bulkUpsertProducts(u)),
  }
}
