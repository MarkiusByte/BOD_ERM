import { useState } from 'react'
import { Plus, PackagePlus, Trash2, Receipt as ReceiptIcon, CloudOff, Cloud } from 'lucide-react'
import type { Attachment, RestockItem, Restock } from '@/core/domain'
import { money, num, dateShort, norm, todayInput, inputToIso } from '@/core/format'
import { inPeriod, periodOptions, byDateDesc, type Period } from '@/core/period'
import { localFiles } from '@/core/files'
import { PageHeader, Modal, Field, MoneyInput, SearchBox, Segmented, Stat, Empty, Confirm, Toast } from '@/components/ui'
import { AttachmentPicker, AttachmentThumb, AttachmentViewer } from '@/components/attachments'
import { ProductPicker } from '@/modules/products/api'
import { useRestocks } from '../api'

type Form = { supplier: string; invoiceNumber: string; date: string; note: string; items: RestockItem[]; attachments: Attachment[] }
const blank = (): Form => ({ supplier: '', invoiceNumber: '', date: todayInput(), note: '', items: [], attachments: [] })

export default function RestockPage() {
  const { restocks, suppliers, create, updateInfo, canDelete, remove } = useRestocks()
  const [period, setPeriod] = useState<Period>('mes')
  const [q, setQ] = useState('')
  const [form, setForm] = useState<Form | null>(null)
  const [view, setView] = useState<Restock | null>(null)
  const [viewAtt, setViewAtt] = useState<Attachment | null>(null)
  const [del, setDel] = useState<Restock | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const list = restocks.filter(r => inPeriod(r.date, period) && (!q || norm(`${r.supplier} ${r.invoiceNumber} ${r.items.map(i => i.name).join(' ')}`).includes(norm(q)))).sort(byDateDesc)
  const total = list.reduce((a, r) => a + r.total, 0)
  const current = view ? restocks.find(r => r.id === view.id) ?? null : null

  function addItem(productId: string, name: string, unitCost: number) {
    if (!form) return
    const ex = form.items.find(i => i.productId === productId)
    setForm({ ...form, items: ex ? form.items.map(i => i === ex ? { ...i, qty: i.qty + 1 } : i) : [...form.items, { productId, name, qty: 1, unitCost }] })
  }
  const updItem = (idx: number, patch: Partial<RestockItem>) => form && setForm({ ...form, items: form.items.map((i, k) => k === idx ? { ...i, ...patch } : i) })
  const formTotal = form?.items.reduce((a, i) => a + i.qty * i.unitCost, 0) ?? 0

  function save() {
    if (!form || !form.items.length || form.items.some(i => i.qty <= 0)) return
    create({ supplier: form.supplier.trim(), invoiceNumber: form.invoiceNumber.trim(), note: form.note.trim(), items: form.items, attachments: form.attachments, date: form.date === todayInput() ? new Date().toISOString() : inputToIso(form.date) })
    setForm(null); setToast('Re-stock registrado: el stock ya se actualizó')
  }
  function cancelForm() {
    form?.attachments.forEach(a => localFiles.remove(a.id).catch(() => {}))
    setForm(null)
  }

  return (
    <>
      <PageHeader title="Re-stock" subtitle="Compras a proveedores con la foto de cada factura" actions={<button className="btn-primary" onClick={() => setForm(blank())}><Plus size={18} /> Nuevo re-stock</button>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Segmented value={period} onChange={setPeriod} options={periodOptions} />
        <SearchBox value={q} onChange={setQ} placeholder="Buscar proveedor, factura o producto" />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Total comprado" value={money(total)} hint={`${list.length} facturas`} icon={<PackagePlus size={18} />} />
        <Stat label="Proveedores" value={String(new Set(list.map(r => r.supplier).filter(Boolean)).size)} />
      </div>

      <div className="card overflow-hidden">
        {list.length === 0 ? <Empty icon={<ReceiptIcon size={28} />} title="Sin re-stocks en este período" text="Registrá cada compra con la foto de la factura del proveedor. El stock y el costo de los productos se actualizan solos." action={<button className="btn-primary" onClick={() => setForm(blank())}><Plus size={18} /> Nuevo re-stock</button>} /> : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map(r => (
              <li key={r.id}><button onClick={() => setView(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40">
                {r.attachments[0] ? <AttachmentThumb att={r.attachments[0]} size="h-12 w-12" /> : <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800"><ReceiptIcon size={20} /></span>}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{r.supplier || 'Proveedor sin nombre'}{r.invoiceNumber && <span className="font-normal text-slate-500"> · Fact. {r.invoiceNumber}</span>}</p>
                  <p className="truncate text-xs text-slate-500">{dateShort(r.date)} · {r.items.length} productos{r.attachments.length ? ` · ${r.attachments.length} foto${r.attachments.length > 1 ? 's' : ''}` : ' · sin foto'}</p>
                </div>
                <span className="font-semibold tabular-nums">{money(r.total)}</span>
              </button></li>
            ))}
          </ul>
        )}
      </div>

      <Modal open={!!form} onClose={cancelForm} title="Nuevo re-stock" wide
        footer={<><span className="mr-auto self-center text-sm">Total: <b className="tabular-nums">{money(formTotal)}</b></span><button className="btn-outline" onClick={cancelForm}>Cancelar</button><button className="btn-primary" disabled={!form?.items.length || form.items.some(i => i.qty <= 0)} onClick={save}>Guardar y sumar stock</button></>}>
        {form && (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Proveedor" className="col-span-2"><input className="input" list="suppliers" value={form.supplier} onChange={e => setForm({ ...form, supplier: e.target.value })} placeholder="Ej. Distribuidora Central" /><datalist id="suppliers">{suppliers.map(s => <option key={s} value={s} />)}</datalist></Field>
                <Field label="N° de factura"><input className="input" value={form.invoiceNumber} onChange={e => setForm({ ...form, invoiceNumber: e.target.value })} placeholder="001-001-0001234" /></Field>
                <Field label="Fecha"><input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></Field>
              </div>
              <div>
                <span className="label">Foto de la factura</span>
                <AttachmentPicker onAdd={a => setForm(f => f && { ...f, attachments: [...f.attachments, ...a] })} />
                {form.attachments.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{form.attachments.map(a => <AttachmentThumb key={a.id} att={a} onClick={() => setViewAtt(a)} onRemove={() => { localFiles.remove(a.id).catch(() => {}); setForm({ ...form, attachments: form.attachments.filter(x => x.id !== a.id) }) }} />)}</div>}
              </div>
              <Field label="Nota"><input className="input" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Opcional" /></Field>
              <div>
                <span className="label">Agregar productos</span>
                <ProductPicker onlyActive={false} showPrice={false} onPick={p => addItem(p.id, p.name, p.cost)} />
              </div>
            </div>
            <div>
              <span className="label">Productos de la factura ({form.items.length})</span>
              {form.items.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">Elegí los productos que llegaron</p> : (
                <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {form.items.map((i, idx) => (
                    <li key={i.productId} className="space-y-2 p-3">
                      <div className="flex items-start justify-between gap-2"><p className="text-sm font-medium">{i.name}</p><button className="text-slate-400 hover:text-rose-600" onClick={() => setForm({ ...form, items: form.items.filter((_, k) => k !== idx) })} aria-label="Quitar"><Trash2 size={16} /></button></div>
                      <div className="grid grid-cols-3 items-end gap-2">
                        <Field label="Cantidad"><MoneyInput decimals value={i.qty} onChange={qty => updItem(idx, { qty })} /></Field>
                        <Field label="Costo unit."><MoneyInput value={i.unitCost} onChange={unitCost => updItem(idx, { unitCost })} /></Field>
                        <p className="pb-2.5 text-right text-sm font-semibold tabular-nums">{money(i.qty * i.unitCost)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-xs text-slate-500">Al guardar se suma el stock y se actualiza el costo de cada producto.</p>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!current} onClose={() => setView(null)} title={current ? `${current.supplier || 'Re-stock'}${current.invoiceNumber ? ` · Fact. ${current.invoiceNumber}` : ''}` : ''} wide
        footer={current && <><button className="btn-ghost mr-auto text-rose-600 disabled:opacity-40" disabled={!canDelete(current.id)} title={canDelete(current.id) ? '' : 'No se puede: parte de esta mercadería ya se vendió'} onClick={() => { setDel(current); setView(null) }}><Trash2 size={16} /> Eliminar</button><button className="btn-outline" onClick={() => setView(null)}>Cerrar</button></>}>
        {current && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">{dateShort(current.date)}{current.note ? ` · ${current.note}` : ''}</p>
            <div>
              <p className="label">Factura</p>
              <div className="flex flex-wrap gap-2">
                {current.attachments.map(a => (
                  <div key={a.id} className="relative">
                    <AttachmentThumb att={a} size="h-28 w-28" onClick={() => setViewAtt(a)} />
                    <span className="absolute bottom-1 left-1 rounded-full bg-slate-900/70 p-1 text-white" title={a.driveId ? 'Guardada en Google Drive' : 'Solo en este dispositivo'}>{a.driveId ? <Cloud size={12} /> : <CloudOff size={12} />}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2"><AttachmentPicker onAdd={a => updateInfo(current.id, { attachments: [...current.attachments, ...a] })} /></div>
            </div>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
              {current.items.map(i => <li key={i.productId} className="flex justify-between gap-2 px-3 py-2"><span>{num(i.qty)} × {i.name} <span className="text-slate-500">a {money(i.unitCost)}</span></span><span className="font-medium tabular-nums">{money(i.qty * i.unitCost)}</span></li>)}
              <li className="flex justify-between px-3 py-2 font-bold"><span>Total</span><span className="tabular-nums">{money(current.total)}</span></li>
            </ul>
          </div>
        )}
      </Modal>

      <AttachmentViewer att={viewAtt} onClose={() => setViewAtt(null)} />
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { remove(del!.id); setToast('Re-stock eliminado') }} title="Eliminar re-stock" message="Se descuenta del stock lo que había entrado con esta factura. La foto queda en Drive si ya se había subido." />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
