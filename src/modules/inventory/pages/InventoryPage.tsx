import { useState } from 'react'
import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal, ArrowLeftRight, Trash2 } from 'lucide-react'
import { money, num, dateTime, norm, todayInput, inputToIso } from '@/core/format'
import { byDateDesc } from '@/core/period'
import type { MovementType, Product } from '@/core/domain'
import { PageHeader, Modal, Field, MoneyInput, SearchBox, Segmented, Empty, Confirm, Toast, Stat } from '@/components/ui'
import { useProducts, ProductPicker } from '@/modules/products/api'
import { useStock, useInventory } from '../api'
import StockBadge from '../components/StockBadge'

const typeInfo: Record<MovementType, { label: string; cls: string }> = {
  entrada: { label: 'Entrada', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200' },
  salida: { label: 'Salida', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200' },
  ajuste: { label: 'Ajuste', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200' },
}

export default function Inventory() {
  const { products: allProducts } = useProducts()
  const { stock, lowStock } = useStock()
  const { movements: allMovements, add: addMovement, remove: deleteMovement, canDelete } = useInventory()
  const [tab, setTab] = useState<'stock' | 'mov'>('stock')
  const [q, setQ] = useState('')
  const [onlyLow, setOnlyLow] = useState(false)
  const [mType, setMType] = useState<MovementType | null>(null)
  const [prod, setProd] = useState<Product | null>(null)
  const [qty, setQty] = useState(0)
  const [cost, setCost] = useState(0)
  const [reason, setReason] = useState('')
  const [date, setDate] = useState(todayInput())
  const [del, setDel] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const pmap = new Map(allProducts.map(p => [p.id, p]))
  const products = allProducts.filter(p => (!q || norm(`${p.name} ${p.code}`).includes(norm(q))) && (!onlyLow || (stock.get(p.id) ?? 0) <= p.minStock)).sort((a, b) => a.name.localeCompare(b.name))
  const movements = [...allMovements].filter(m => !q || norm(pmap.get(m.productId)?.name ?? '').includes(norm(q))).sort(byDateDesc).slice(0, 300)
  const totalValue = allProducts.reduce((a, p) => a + Math.max(0, stock.get(p.id) ?? 0) * p.cost, 0)
  const saleValue = allProducts.reduce((a, p) => a + Math.max(0, stock.get(p.id) ?? 0) * p.price, 0)

  function open(t: MovementType, p: Product | null = null) { setMType(t); setProd(p); setQty(0); setCost(p?.cost ?? 0); setReason(''); setDate(todayInput()) }
  const overdraw = mType === 'salida' && !!prod && qty > (stock.get(prod.id) ?? 0)
  function submit() {
    if (!mType || !prod || !qty || overdraw) return
    // para ajuste, qty es el stock real contado -> diferencia
    const delta = mType === 'ajuste' ? qty - (stock.get(prod.id) ?? 0) : qty
    if (mType === 'ajuste' && delta === 0) { setMType(null); return }
    addMovement({ productId: prod.id, type: mType, qty: delta, unitCost: mType === 'entrada' && cost ? cost : undefined, reason: reason.trim() || (mType === 'entrada' ? 'Compra / reposición' : mType === 'salida' ? 'Salida manual' : 'Conteo físico'), date: inputToIso(date) })
    setToast('Movimiento registrado'); setMType(null)
  }

  return (
    <>
      <PageHeader title="Inventario" subtitle="Entradas, salidas y existencias" actions={<>
        <button className="btn-primary" onClick={() => open('entrada')}><ArrowDownToLine size={18} /> Entrada</button>
        <button className="btn-outline" onClick={() => open('salida')}><ArrowUpFromLine size={18} /> Salida</button>
        <button className="btn-outline" onClick={() => open('ajuste')}><SlidersHorizontal size={18} /> Ajuste</button>
      </>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Valor al costo" value={money(totalValue)} />
        <Stat label="Valor a precio de venta" value={money(saleValue)} hint={`Ganancia potencial ${money(saleValue - totalValue)}`} tone="green" />
        <Stat label="Productos con stock bajo" value={String(lowStock.length)} tone="rose" />
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Segmented value={tab} onChange={setTab} options={[{ value: 'stock', label: 'Existencias' }, { value: 'mov', label: 'Movimientos' }]} />
        <SearchBox value={q} onChange={setQ} placeholder="Buscar producto" />
        {tab === 'stock' && <label className="flex items-center gap-2 whitespace-nowrap text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={onlyLow} onChange={e => setOnlyLow(e.target.checked)} /> Solo stock bajo</label>}
      </div>

      <div className="card overflow-hidden">
        {tab === 'stock' ? (
          products.length === 0 ? <Empty icon={<ArrowLeftRight size={28} />} title="Sin productos" /> :
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {products.map(p => {
              const s = stock.get(p.id) ?? 0
              return (
                <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-slate-500">Mín. {num(p.minStock)} · {p.unit} · valor {money(Math.max(0, s) * p.cost)}</p></div>
                  <StockBadge s={s} min={p.minStock} />
                  <button className="btn-ghost p-2 text-emerald-600" title="Entrada" onClick={() => open('entrada', p)}><ArrowDownToLine size={18} /></button>
                  <button className="btn-ghost hidden p-2 sm:inline-flex" title="Ajuste" onClick={() => open('ajuste', p)}><SlidersHorizontal size={18} /></button>
                </li>
              )
            })}
          </ul>
        ) : (
          movements.length === 0 ? <Empty icon={<ArrowLeftRight size={28} />} title="Sin movimientos" /> :
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {movements.map(m => (
              <li key={m.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className={`badge w-16 justify-center ${typeInfo[m.type].cls}`}>{typeInfo[m.type].label}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{pmap.get(m.productId)?.name ?? 'Producto eliminado'}</p><p className="truncate text-xs text-slate-500">{dateTime(m.date)} · {m.reason}{m.unitCost ? ` · costo ${money(m.unitCost)}` : ''}</p></div>
                <span className={`font-semibold tabular-nums ${m.qty >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{m.qty > 0 ? '+' : ''}{num(m.qty)}</span>
                {!m.saleId && !m.restockId ? <button className="btn-ghost p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30" disabled={!canDelete(m.id)} title={canDelete(m.id) ? 'Eliminar' : 'No se puede: el stock quedaría negativo'} onClick={() => setDel(m.id)} aria-label="Eliminar"><Trash2 size={16} /></button> : <span className="w-9" />}
              </li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!mType} onClose={() => setMType(null)} title={mType === 'entrada' ? 'Registrar entrada' : mType === 'salida' ? 'Registrar salida' : 'Ajuste por conteo'}
        footer={<><button className="btn-outline" onClick={() => setMType(null)}>Cancelar</button><button className="btn-primary" disabled={!prod || !qty || overdraw} onClick={submit}>Guardar</button></>}>
        {mType && (!prod ? <ProductPicker onlyActive={false} showPrice={false} onPick={p => { setProd(p); setCost(p.cost) }} /> : (
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 flex items-center justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-800">
              <div><p className="font-medium">{prod.name}</p><p className="text-xs text-slate-500">Stock actual: {num(stock.get(prod.id) ?? 0)} {prod.unit}</p></div>
              <button className="text-sm font-medium text-brand-600" onClick={() => setProd(null)}>Cambiar</button>
            </div>
            <Field label={mType === 'ajuste' ? 'Stock real contado' : 'Cantidad'}><MoneyInput decimals autoFocus value={qty} onChange={setQty} /></Field>
            <Field label="Fecha"><input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} /></Field>
            {mType === 'entrada' && <Field label="Costo unitario" className="col-span-2"><MoneyInput value={cost} onChange={setCost} /><span className="mt-1 block text-xs text-slate-500">Actualiza el costo del producto. Total: {money(cost * qty)}</span></Field>}
            {overdraw && <p className="col-span-2 text-sm font-medium text-rose-600">No podés sacar más de lo que hay en stock ({num(stock.get(prod.id) ?? 0)}).</p>}
            {mType === 'ajuste' && qty > 0 && <p className="col-span-2 text-sm">Diferencia: <b>{num(qty - (stock.get(prod.id) ?? 0))}</b></p>}
            <Field label="Motivo / proveedor / nota" className="col-span-2"><input className="input" value={reason} onChange={e => setReason(e.target.value)} placeholder={mType === 'entrada' ? 'Ej. Compra a Distribuidora X, factura 001-001-123' : mType === 'salida' ? 'Ej. Vencido, roto, consumo propio' : 'Ej. Conteo mensual'} /></Field>
          </div>
        ))}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { deleteMovement(del!); setToast('Movimiento eliminado') }} title="Eliminar movimiento" message="El stock del producto se recalculará sin este movimiento." />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
