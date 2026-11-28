import { useMemo } from 'react'
import { useStore } from '@/core/store'
import * as actions from './actions'
import { incomeEntries } from './selectors'

export { incomeEntries, kindLabel } from './selectors'
export type { IncomeEntry, IncomeKind } from './selectors'

export function useIncome() {
  const { db, update } = useStore()
  const entries = useMemo(() => incomeEntries(db), [db])
  return { entries, add: (i: Parameters<typeof actions.addIncome>[0]) => update(actions.addIncome(i)), remove: (id: string) => update(actions.deleteIncome(id)) }
}
