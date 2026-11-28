import { useStore } from '@/core/store'
import * as actions from './actions'

export { default as Receipt } from './components/Receipt'
export { waLink, receiptText, printText } from './share'

export function useSales() {
  const { db, update } = useStore()
  return {
    sales: db.sales,
    validSales: db.sales.filter(s => !s.voided),
    create: (s: actions.SaleInput) => { const sale = actions.buildSale(s, actions.lastSaleNumber(db.sales)); update(actions.recordSale(sale)); return sale },
    void: (id: string) => update(actions.voidSale(id)),
  }
}
