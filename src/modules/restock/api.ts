import { useMemo } from 'react'
import { useStore } from '@/core/store'
import * as actions from './actions'

export type { RestockInput } from './actions'

export function useRestocks() {
  const { db, update } = useStore()
  const suppliers = useMemo(() => [...new Set(db.restocks.map(r => r.supplier).filter(Boolean))].sort(), [db.restocks])
  return {
    restocks: db.restocks,
    suppliers,
    create: (r: actions.RestockInput) => { const full = actions.buildRestock(r); update(actions.recordRestock(full)); return full },
    updateInfo: (id: string, patch: Parameters<typeof actions.updateRestockInfo>[1]) => update(actions.updateRestockInfo(id, patch)),
    canDelete: (id: string) => actions.canDeleteRestock(db, id),
    remove: (id: string) => update(actions.deleteRestock(id)),
  }
}
