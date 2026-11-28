import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Minus, Plus, Trash2, ShoppingCart, AlertTriangle, UserPlus } from 'lucide-react'
import { money, num, todayInput, inputToIso, methodLabel } from '@/core/format'
import type { PaymentMethod, Sale, SaleItem } from '@/core/domain'
import { PageHeader, Field, MoneyInput, Modal } from '@/components/ui'
import { ProductPicker } from '@/modules/products/api'
import { useStock } from '@/modules/inventory/api'
import { useCustomers, CustomerForm, blankCustomer } from '@/modules/customers/api'
import { useSales } from '../api'
import Receipt from '../components/Receipt'

export default function NewSale() {
  const { of: stockOf } = useStock()
  const { customers, byId, balanceOf, save: saveCustomer } = useCustomers()
  const { create: createSale } = useSales()
  const nav = useNavigate()
  const [items, setItems] = useState<SaleItem[]>([])
  const [customerId, setCustomerId] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('efectivo')
  const [discount, setDiscount] = useState(0)
  const [received, setReceived] = useState(0)
  const [note, setNote] = useState('')
  const [date, setDate] = useState(todayInput())
  const [done, setDone] = useState<Sale | null>(null)
  const [newCust, setNewCust] = useState<typeof blankCustomer | null>(null)

  const subtotal = items.reduce((a, i) => a + i.qty * i.price, 0)
  const total = Math.max(0, subtotal - discount)
  const customer = byId(customerId)
  const bal = customer ? balanceOf(customer.id) : 0
  const stockIssues = items.filter(i => i.qty > stockOf(i.productId))
  const canSave = items.length > 0 && items.every(i => i.qty > 0) && stockIssues.length === 0 && (method !== 'credito' || !!customer)

  function add(productId: string, name: string, price: number) {
    setItems(it => { const ex = it.find(i => i.productId === productId); return ex ? it.map(i => i === ex ? { ...i, qty: Math.min(i.qty + 1, stockOf(productId)) } : i) : [...it, { productId, name, price, qty: 1 }] })
  }
  const upd = (idx: number, patch: Partial<SaleItem>) => setItems(it => it.map((i, k) => k === idx ? { ...i, ...patch } : i))

  function save() {
    if (!canSave) return
    const sale = createSale({ customerId: customerId || undefined, items, discount, method, note: note.trim(), date: date === todayInput() ? new Date().toISOString() : inputToIso(date) })
    if (sale) setDone(sale)
  }
  function reset() { setItems([]); setCustomerId(''); setMethod('efectivo'); setDiscount(0); setReceived(0); setNote(''); setDone(null) }

  return (
    <>
      <PageHeader title="Nueva venta" />
      <div className="grid gap-4 lg:grid-cols-5">
        <section className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Agregar productos</h2>
          <ProductPicker requireStock onPick={p => add(p.id, p.name, p.price)} />
        </section>

        <section className="space-y-4 lg:col-span-3">
          <div className="card p-4">
            <h2 className="mb-3 flex items-center gap-2 font-semibold"><ShoppingCart size={18} /> Detalle <span className="text-sm font-normal text-slate-500">({items.length})</span></h2>
            {items.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">Tocá un producto para agregarlo</p> : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((i, idx) => (
                  <li key={i.productId} className="py-3">
                    <div className="flex items-start justify-between gap-2"><p className="font-medium">{i.name}</p><button className="text-slate-400 hover:text-rose-600" onClick={() => setItems(it => it.filter((_, k) => k !== idx))} aria-label="Quitar"><Trash2 size={16} /></button></div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <div className="flex items-center rounded-xl border border-slate-300 dark:border-slate-700">
                        <button className="p-2" onClick={() => upd(idx, { qty: Math.max(0, i.qty - 1) })} aria-label="Menos"><Minus size={16} /></button>
                        <input className="w-14 bg-transparent text-center tabular-nums outline-none" inputMode="decimal" value={i.qty} onChange={e => upd(idx, { qty: Number(e.target.value.replace(',', '.')) || 0 })} />
                        <button disabled={i.qty >= stockOf(i.productId)} onClick={() => upd(idx, { qty: Math.min(i.qty + 1, stockOf(i.productId)) })} aria-label="Más" className="p-2 disabled:opacity-30"><Plus size={16} /></button>
                      </div>
                      <span className="text-sm text-slate-500">×</span>
                      <div className="w-32"><MoneyInput value={i.price} onChange={price => upd(idx, { price })} /></div>
                      <span className="ml-auto font-semibold tabular-nums">{money(i.qty * i.price)}</span>
                    </div>
                    {i.qty > stockOf(i.productId) && <p className="mt-1 text-xs font-medium text-rose-600">Solo hay {num(stockOf(i.productId))} en stock</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card grid grid-cols-2 gap-3 p-4">
            <Field label="Forma de pago" className="col-span-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['efectivo', 'transferencia', 'tarjeta', 'credito'] as PaymentMethod[]).map(m => (
                  <button key={m} type="button" onClick={() => setMethod(m)} className={`rounded-xl border px-3 py-2 text-sm font-medium transition ${method === m ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-200' : 'border-slate-300 dark:border-slate-700'}`}>{m === 'credito' ? 'A cuenta' : methodLabel[m]}</button>
                ))}
              </div>
            </Field>
            <Field label={method === 'credito' ? 'Cliente *' : 'Cliente (opcional)'} className="col-span-2">
              <div className="flex gap-2">
                <select className="input" value={customerId} onChange={e => setCustomerId(e.target.value)}>
                  <option value="">Consumidor final</option>
                  {[...customers].sort((a, b) => a.name.localeCompare(b.name)).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button className="btn-outline px-3" title="Nuevo cliente" onClick={() => setNewCust({ ...blankCustomer })}><UserPlus size={18} /></button>
              </div>
              {customer && <span className="mt-1 block text-xs text-slate-500">Saldo actual: <b className={bal > 0 ? 'text-amber-600' : ''}>{money(bal)}</b></span>}
            </Field>
            <Field label="Descuento"><MoneyInput value={discount} onChange={setDiscount} /></Field>
            <Field label="Fecha"><input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} /></Field>
            {method === 'efectivo' && <Field label="Recibido (para vuelto)"><MoneyInput value={received} onChange={setReceived} /></Field>}
            {method === 'efectivo' && <div className="flex flex-col justify-end pb-2 text-sm">Vuelto: <b className="text-lg tabular-nums">{money(Math.max(0, received - total))}</b></div>}
            <Field label="Nota" className="col-span-2"><input className="input" value={note} onChange={e => setNote(e.target.value)} placeholder="Opcional" /></Field>
            {stockIssues.length > 0 && <p className="col-span-2 flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-800 dark:bg-rose-500/15 dark:text-rose-200"><AlertTriangle size={16} /> Hay productos sin stock suficiente. Bajá la cantidad o registrá una entrada en Re-stock.</p>}
          </div>

          {/* total fijo en móvil */}
          <div className="card sticky bottom-20 z-10 flex items-center justify-between gap-3 p-4 shadow-lg lg:static lg:shadow-sm">
            <div><p className="text-xs text-slate-500">Total{discount ? ` (desc. ${money(discount)})` : ''}</p><p className="text-2xl font-bold tabular-nums">{money(total)}</p></div>
            <button className="btn-primary px-6 py-3 text-base" disabled={!canSave} onClick={save}>Cobrar</button>
          </div>
        </section>
      </div>

      <Modal open={!!done} onClose={() => nav('/ventas')} title={`Venta #${done?.number} registrada`}
        footer={<><button className="btn-outline" onClick={() => nav('/ventas')}>Ver ventas</button><button className="btn-primary" onClick={reset}>Nueva venta</button></>}>
        {done && <Receipt sale={done} />}
      </Modal>
      <Modal open={!!newCust} onClose={() => setNewCust(null)} title="Nuevo cliente"
        footer={<><button className="btn-outline" onClick={() => setNewCust(null)}>Cancelar</button><button className="btn-primary" disabled={!newCust?.name.trim()} onClick={() => { const c = saveCustomer({ ...newCust!, name: newCust!.name.trim() }); setCustomerId(c.id); setNewCust(null) }}>Guardar</button></>}>
        {newCust && <CustomerForm form={newCust} setForm={setNewCust} />}
      </Modal>
    </>
  )
}
