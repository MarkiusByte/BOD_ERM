import { useMemo } from 'react'
import { useStore } from '@/core/store'
import * as actions from './actions'
import { balanceMap } from './selectors'

export type { CustomerInput } from './actions'
export { balanceMap } from './selectors'
export { default as CustomerForm, blankCustomer } from './components/CustomerForm'

export function useCustomers() {
  const { db, update } = useStore()
  const balance = useMemo(() => balanceMap(db), [db])
  return {
    customers: db.customers,
    payments: db.payments,
    charges: db.charges,
    balance,
    balanceOf: (id: string) => balance.get(id) ?? 0,
    totalReceivable: [...balance.values()].filter(v => v > 0).reduce((a, v) => a + v, 0),
    byId: (id?: string) => db.customers.find(c => c.id === id),
    save: (c: actions.CustomerInput) => { const full = actions.toCustomer(c, db.customers.find(x => x.id === c.id)); update(actions.saveCustomer(full)); return full },
    remove: (id: string) => update(actions.deleteCustomer(id)),
    addPayment: (p: Parameters<typeof actions.addPayment>[0]) => update(actions.addPayment(p)),
    addCharge: (c: Parameters<typeof actions.addCharge>[0]) => update(actions.addCharge(c)),
    removeCharge: (id: string) => update(actions.deleteCharge(id)),
    removePayment: (id: string) => update(actions.deletePayment(id)),
  }
}
