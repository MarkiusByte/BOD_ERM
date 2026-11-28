import { Printer, MessageCircle } from 'lucide-react'
import { useDB } from '@/core/store'
import { money, num, dateTime, methodLabel } from '@/core/format'
import type { Sale } from '@/core/domain'
import { useCustomers } from '@/modules/customers/api'
import { receiptText, waLink, printText } from '../share'

export default function Receipt({ sale }: { sale: Sale }) {
  const db = useDB()
  const { byId, balanceOf } = useCustomers()
  const c = byId(sale.customerId)
  const text = receiptText(sale, db.settings.businessName, c?.name, c ? balanceOf(c.id) : undefined)
  return (
    <div>
      <div className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
        <div className="mb-2 flex justify-between text-xs text-slate-500"><span>{dateTime(sale.date)}</span><span>{methodLabel[sale.method]}</span></div>
        {c && <p className="mb-2 font-medium">{c.name}</p>}
        <ul className="space-y-1">{sale.items.map((i, k) => <li key={k} className="flex justify-between gap-2"><span>{num(i.qty)} × {i.name}</span><span className="tabular-nums">{money(i.qty * i.price)}</span></li>)}</ul>
        {sale.discount > 0 && <p className="mt-2 flex justify-between text-slate-500"><span>Descuento</span><span>-{money(sale.discount)}</span></p>}
        <p className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-bold dark:border-slate-700"><span>Total</span><span className="tabular-nums">{money(sale.total)}</span></p>
        {sale.note && <p className="mt-2 text-xs text-slate-500">Nota: {sale.note}</p>}
      </div>
      <div className="mt-3 flex gap-2">
        <button className="btn-outline flex-1" onClick={() => printText(`Venta ${sale.number}`, text)}><Printer size={16} /> Imprimir</button>
        <a className="btn-outline flex-1" href={waLink(c?.phone, text)} target="_blank" rel="noreferrer"><MessageCircle size={16} /> WhatsApp</a>
      </div>
    </div>
  )
}
