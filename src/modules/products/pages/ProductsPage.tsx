import { useState } from 'react'
import { Plus, Package, Pencil, Trash2, FileSpreadsheet } from 'lucide-react'
import { money, num, norm } from '@/core/format'
import type { Product } from '@/core/domain'
import { PageHeader, Modal, Field, MoneyInput, SearchBox, Empty, Confirm, Toast } from '@/components/ui'
import { useStock, StockBadge } from '@/modules/inventory/api'
import { useProducts, type ProductInput } from '../api'
import { UNITS } from '../constants'
import PriceImport from '../components/PriceImport'

type Form = ProductInput
const blank: Form = { code: '', name: '', category: '', unit: 'unidad', cost: 0, price: 0, minStock: 0, active: true }

export default function Products() {
  const { products, categories, save, remove } = useProducts()
  const { of: stockOf } = useStock()
  const [importing, setImporting] = useState(false)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [form, setForm] = useState<Form | null>(null)
  const [initial, setInitial] = useState(0)
  const [del, setDel] = useState<Product | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const list = products
    .filter(p => (!cat || p.category === cat) && (!q || norm(`${p.name} ${p.code} ${p.category}`).includes(norm(q))))
    .sort((a, b) => a.name.localeCompare(b.name))

  const margin = form && form.cost > 0 ? ((form.price - form.cost) / form.cost) * 100 : null
  const dupCode = form && form.code && products.some(p => p.code.toLowerCase() === form.code.toLowerCase() && p.id !== form.id)

  function submit() {
    if (!form || !form.name.trim() || dupCode) return
    save({ ...form, name: form.name.trim(), code: form.code.trim(), category: form.category.trim() }, form.id ? undefined : initial)
    setToast(form.id ? 'Producto actualizado' : 'Producto creado')
    setForm(null)
  }

  return (
    <>
      <PageHeader title="Productos" subtitle={`${products.length} productos registrados`} actions={<><button className="btn-outline" onClick={() => setImporting(true)}><FileSpreadsheet size={18} /> Actualizar desde Excel</button><button className="btn-primary" onClick={() => { setForm(blank); setInitial(0) }}><Plus size={18} /> Nuevo producto</button></>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchBox value={q} onChange={setQ} placeholder="Buscar por nombre, código o categoría" />
        <select className="input sm:w-52" value={cat} onChange={e => setCat(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        {list.length === 0 ? <Empty icon={<Package size={28} />} title="No hay productos" text="Cargá tus productos con su costo y precio de venta." action={<button className="btn-primary" onClick={() => setForm(blank)}><Plus size={18} /> Nuevo producto</button>} /> : (
          <>
            {/* tabla escritorio */}
            <table className="hidden w-full text-sm md:table">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50">
                <tr><th className="px-4 py-3">Producto</th><th className="px-4 py-3">Categoría</th><th className="px-4 py-3 text-right">Costo</th><th className="px-4 py-3 text-right">Precio</th><th className="px-4 py-3 text-right">Margen</th><th className="px-4 py-3 text-right">Stock</th><th className="w-24" /></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {list.map(p => {
                  const s = stockOf(p.id)
                  return (
                    <tr key={p.id} className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 ${!p.active ? 'opacity-50' : ''}`}>
                      <td className="px-4 py-3"><p className="font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.code || '—'} · {p.unit}</p></td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.category || '—'}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-500">{money(p.cost)}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{money(p.price)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-slate-500">{p.cost ? `${Math.round(((p.price - p.cost) / p.cost) * 100)}%` : '—'}</td>
                      <td className="px-4 py-3 text-right"><StockBadge s={s} min={p.minStock} /></td>
                      <td className="px-2 py-3 text-right"><button className="btn-ghost p-2" onClick={() => setForm({ ...p })} aria-label="Editar"><Pencil size={16} /></button><button className="btn-ghost p-2 text-rose-600" onClick={() => setDel(p)} aria-label="Eliminar"><Trash2 size={16} /></button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
            {/* lista móvil */}
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 md:hidden">
              {list.map(p => (
                <li key={p.id}><button className={`flex w-full items-center gap-3 px-4 py-3 text-left active:bg-slate-50 dark:active:bg-slate-800 ${!p.active ? 'opacity-50' : ''}`} onClick={() => setForm({ ...p })}>
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{p.name}</p><p className="text-xs text-slate-500">{p.category || 'Sin categoría'} · {p.code || 'sin código'}</p></div>
                  <div className="text-right"><p className="font-semibold tabular-nums">{money(p.price)}</p><StockBadge s={stockOf(p.id)} min={p.minStock} /></div>
                </button></li>
              ))}
            </ul>
          </>
        )}
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Editar producto' : 'Nuevo producto'}
        footer={<>{form?.id && <button className="btn-ghost mr-auto text-rose-600 md:hidden" onClick={() => { setDel(products.find(p => p.id === form.id)!); setForm(null) }}><Trash2 size={16} /></button>}<button className="btn-outline" onClick={() => setForm(null)}>Cancelar</button><button className="btn-primary" disabled={!form?.name.trim() || !!dupCode} onClick={submit}>Guardar</button></>}>
        {form && (
          <form className="grid grid-cols-2 gap-3" onSubmit={e => { e.preventDefault(); submit() }}>
            <Field label="Nombre *" className="col-span-2"><input className="input" autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ej. Arroz 1 kg" /></Field>
            <Field label="Código"><input className="input" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} placeholder="SKU o código de barras" />{dupCode && <span className="mt-1 block text-xs text-rose-600">Ese código ya existe</span>}</Field>
            <Field label="Categoría"><input className="input" list="cats" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Ej. Bebidas" /><datalist id="cats">{categories.map(c => <option key={c} value={c} />)}</datalist></Field>
            <Field label="Costo"><MoneyInput value={form.cost} onChange={cost => setForm({ ...form, cost })} /></Field>
            <Field label="Precio de venta"><MoneyInput value={form.price} onChange={price => setForm({ ...form, price })} /></Field>
            <p className="col-span-2 -mt-1 text-xs text-slate-500">{margin !== null ? <>Margen sobre costo: <b className={margin < 0 ? 'text-rose-600' : 'text-emerald-600'}>{Math.round(margin)}%</b> · Ganancia por unidad {money(form.price - form.cost)}</> : 'Cargá el costo para ver el margen.'}</p>
            <Field label="Unidad de medida"><select className="input" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>{UNITS.map(u => <option key={u}>{u}</option>)}</select></Field>
            <Field label="Stock mínimo (alerta)"><MoneyInput decimals value={form.minStock} onChange={minStock => setForm({ ...form, minStock })} /></Field>
            {!form.id && <Field label="Stock inicial" className="col-span-2"><MoneyInput decimals value={initial} onChange={setInitial} /></Field>}
            {form.id && <p className="col-span-2 text-xs text-slate-500">Stock actual: <b>{num(stockOf(form.id))}</b>. Para cambiarlo registrá una entrada o un ajuste en Inventario.</p>}
            <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={form.active} onChange={e => setForm({ ...form, active: e.target.checked })} /> Producto activo (aparece en ventas)</label>
            <button type="submit" className="hidden" />
          </form>
        )}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { remove(del!.id); setToast('Producto eliminado') }} title="Eliminar producto" message={`Se eliminará "${del?.name}" y su historial de inventario. Las ventas pasadas se mantienen. Si solo querés dejar de venderlo, desmarcá "Producto activo".`} />
      <PriceImport open={importing} onClose={() => setImporting(false)} onDone={msg => setToast(msg)} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
