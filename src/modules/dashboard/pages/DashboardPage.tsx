import { Link } from 'react-router-dom'
import { TrendingUp, Wallet, Users, AlertTriangle, ChevronRight, Boxes } from 'lucide-react'
import { money, num, dateTime, methodLabel } from '@/core/format'
import { inPeriod, byDateDesc } from '@/core/period'
import { PageHeader, Stat } from '@/components/ui'
import { useSales } from '@/modules/sales/api'
import { useStock } from '@/modules/inventory/api'
import { useCustomers } from '@/modules/customers/api'
import { useProducts } from '@/modules/products/api'
import { useIncome } from '@/modules/income/api'

export default function Dashboard() {
  const { validSales: sales } = useSales()
  const { stock, lowStock: low } = useStock()
  const { customers, balance, totalReceivable: receivable, byId } = useCustomers()
  const { products } = useProducts()
  const { entries } = useIncome()
  const today = sales.filter(s => inPeriod(s.date, 'hoy'))
  const month = sales.filter(s => inPeriod(s.date, 'mes'))
  const cashToday = entries.filter(e => inPeriod(e.date, 'hoy')).reduce((a, e) => a + e.amount, 0)
  const stockValue = products.reduce((a, p) => a + Math.max(0, stock.get(p.id) ?? 0) * p.cost, 0)

  // ventas últimos 14 días
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i)); return d })
  const series = days.map(d => { const next = d.getTime() + 86400000; return { d, total: sales.filter(s => { const t = new Date(s.date).getTime(); return t >= d.getTime() && t < next }).reduce((a, s) => a + s.total, 0) } })
  const max = Math.max(1, ...series.map(s => s.total))

  const debtors = customers.map(c => ({ c, bal: balance.get(c.id) ?? 0 })).filter(x => x.bal > 0).sort((a, b) => b.bal - a.bal).slice(0, 5)

  return (
    <>
      <PageHeader title="Inicio" subtitle={new Date().toLocaleDateString('es-PY', { weekday: 'long', day: 'numeric', month: 'long' })} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ventas hoy" value={money(today.reduce((a, s) => a + s.total, 0))} hint={`${today.length} ventas`} icon={<TrendingUp size={18} />} />
        <Stat label="Ingresó hoy" value={money(cashToday)} hint="Contado + cobros" icon={<Wallet size={18} />} tone="green" />
        <Stat label="Por cobrar" value={money(receivable)} hint={`${[...balance.values()].filter(v => v > 0).length} clientes deben`} icon={<Users size={18} />} tone="amber" />
        <Stat label="Stock bajo" value={String(low.length)} hint={`Valor inventario ${money(stockValue)}`} icon={<AlertTriangle size={18} />} tone="rose" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-semibold">Ventas de los últimos 14 días</h2>
            <span className="text-sm text-slate-500">Mes: <b className="text-slate-800 dark:text-slate-200">{money(month.reduce((a, s) => a + s.total, 0))}</b></span>
          </div>
          <div className="flex h-44 items-end gap-1.5">
            {series.map(s => (
              <div key={s.d.toISOString()} className="group relative flex h-full flex-1 flex-col justify-end">
                <div className="rounded-t-md bg-brand-500/80 transition group-hover:bg-brand-600" style={{ height: `${(s.total / max) * 100}%`, minHeight: s.total ? 4 : 2 }} />
                <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs text-white group-hover:block">{money(s.total)}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-1.5 text-[10px] text-slate-400">
            {series.map((s, i) => <span key={i} className="flex-1 text-center">{i % 2 === 1 ? '' : s.d.getDate()}</span>)}
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Stock bajo</h2><Link to="/inventario" className="text-sm font-medium text-brand-600">Ver todo</Link></div>
          {low.length === 0 ? <p className="py-6 text-center text-sm text-slate-500"><Boxes className="mx-auto mb-2 text-slate-300" />Todo en orden</p> : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {low.slice(0, 6).map(p => (
                <li key={p.id} className="flex items-center justify-between py-2 text-sm">
                  <span className="truncate pr-2">{p.name}</span>
                  <span className={`badge ${(stock.get(p.id) ?? 0) <= 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200'}`}>{num(stock.get(p.id) ?? 0)} {p.unit === 'unidad' ? 'u.' : p.unit}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Últimas ventas</h2><Link to="/ventas" className="text-sm font-medium text-brand-600">Ver todas</Link></div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {[...sales].sort(byDateDesc).slice(0, 6).map(s => {
              const c = byId(s.customerId)
              return (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0"><p className="truncate font-medium">#{s.number} · {c?.name ?? 'Consumidor final'}</p><p className="text-xs text-slate-500">{dateTime(s.date)} · {methodLabel[s.method]}</p></div>
                  <span className="font-semibold tabular-nums">{money(s.total)}</span>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">Mayores saldos</h2><Link to="/clientes" className="text-sm font-medium text-brand-600">Clientes</Link></div>
          {debtors.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">Nadie debe nada</p> : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {debtors.map(({ c, bal }) => (
                <li key={c.id}><Link to={`/clientes/${c.id}`} className="flex items-center justify-between py-2.5 text-sm hover:text-brand-600"><span className="truncate pr-2">{c.name}</span><span className="flex items-center gap-1 font-semibold tabular-nums text-amber-600">{money(bal)}<ChevronRight size={16} className="text-slate-300" /></span></Link></li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
