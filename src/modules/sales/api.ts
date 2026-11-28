import { useStore } from '@/core/store'
import { shortages } from '@/modules/inventory/selectors'
import * as actions from './actions'

export { default as Receipt } from './components/Receipt'
export { waLink, receiptText, printText } from './share'

export function useSales() {
  const { db, update } = useStore()
  return {
    sales: db.sales,
    validSales: db.sales.filter(s => !s.voided),
    /** devuelve null si no hay stock suficiente */
    create: (s: actions.SaleInput) => { if (shortages(db, s.items).length) return null; const sale = actions.buildSale(s, actions.lastSaleNumber(db.sales)); update(actions.recordSale(sale)); return sale },
    void: (id: string) => update(actions.voidSale(id)),
  }
}
