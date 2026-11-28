import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, ShoppingCart, Ban } from 'lucide-react'
import { money, dateTime, methodLabel, norm } from '@/core/format'
import { inPeriod, periodOptions, byDateDesc, type Period } from '@/core/period'
import type { Sale } from '@/core/domain'
import { PageHeader, Segmented, SearchBox, Stat, Empty, Modal, Confirm, Toast } from '@/components/ui'
import { useCustomers } from '@/modules/customers/api'
import { useProducts } from '@/modules/products/api'
import { useSales } from '../api'
import Receipt from '../components/Receipt'

export default function Sales() {
  const { sales, void: voidSale } = useSales()
  const { byId } = useCustomers()
  const { products } = useProducts()
  const [period, setPeriod] = useState<Period>('7d')
  const [method, setMethod] = useState('')
  const [q, setQ] = useState('')
  const [view, setView] = useState<Sale | null>(null)
  const [voiding, setVoiding] = useState<Sale | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const cname = (id?: string) => byId(id)?.name ?? 'Consumidor final'

  const list = sales.filter(s => inPeriod(s.date, period) && (!method || s.method === method) && (!q || norm(`${s.number} ${cname(s.customerId)} ${s.items.map(i => i.name).join(' ')}`).includes(norm(q)))).sort(byDateDesc)
  const valid = list.filter(s => !s.voided)
  const total = valid.reduce((a, s) => a + s.total, 0)
  const credit = valid.filter(s => s.method === 'credito').reduce((a, s) => a + s.total, 0)
  // ganancia estimada con el costo actual de cada producto
  const pcost = new Map(products.map(p => [p.id, p.cost]))
  const profit = valid.reduce((a, s) => a + s.total - s.items.reduce((b, i) => b + i.qty * (pcost.get(i.productId) ?? 0), 0), 0)

  return (
    <>
      <PageHeader title="Ventas" subtitle="Historial de ventas" actions={<Link to="/ventas/nueva" className="btn-primary"><Plus size={18} /> Nueva venta</Link>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Segmented value={period} onChange={setPeriod} options={periodOptions} />
        <SearchBox value={q} onChange={setQ} placeholder="Buscar por N°, cliente o producto" />
        <select className="input sm:w-48" value={method} onChange={e => setMethod(e.target.value)}>
          <option value="">Todas las formas</option>
          {Object.entries(methodLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total vendido" value={money(total)} hint={`${valid.length} ventas`} />
        <Stat label="Contado" value={money(total - credit)} tone="green" />
        <Stat label="A cuenta" value={money(credit)} tone="amber" />
        <Stat label="Ganancia estimada" value={money(profit)} hint="Según costos actuales" tone="green" />
      </div>
      <div className="card overflow-hidden">
        {list.length === 0 ? <Empty icon={<ShoppingCart size={28} />} title="No hay ventas en este período" /> : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map(s => (
              <li key={s.id}><button onClick={() => setView(s)} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 ${s.voided ? 'opacity-50' : ''}`}>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">#{s.number} · {cname(s.customerId)} {s.voided && <span className="badge ml-1 bg-rose-100 text-rose-700">Anulada</span>}</p>
                  <p className="truncate text-xs text-slate-500">{dateTime(s.date)} · {s.items.map(i => i.name).join(', ')}</p>
                </div>
                <div className="text-right"><p className={`font-semibold tabular-nums ${s.voided ? 'line-through' : ''}`}>{money(s.total)}</p><p className={`text-[11px] ${s.method === 'credito' ? 'text-amber-600' : 'text-slate-500'}`}>{methodLabel[s.method]}</p></div>
              </button></li>
            ))}
          </ul>
        )}
      </div>
      <Modal open={!!view} onClose={() => setView(null)} title={`Venta #${view?.number}`}
        footer={view && !view.voided ? <><button className="btn-ghost mr-auto text-rose-600" onClick={() => { setVoiding(view); setView(null) }}><Ban size={16} /> Anular</button><button className="btn-outline" onClick={() => setView(null)}>Cerrar</button></> : undefined}>
        {view && <Receipt sale={view} />}
      </Modal>
      <Confirm open={!!voiding} onClose={() => setVoiding(null)} onConfirm={() => { voidSale(voiding!.id); setToast('Venta anulada') }} title="Anular venta" confirmLabel="Anular" message="Los productos vuelven al stock y, si fue a cuenta, se descuenta del saldo del cliente. La venta queda en el historial marcada como anulada." />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
