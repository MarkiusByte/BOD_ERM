import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, HandCoins, Pencil, Trash2, MessageCircle, Phone, ShoppingCart, NotebookPen } from 'lucide-react'
import { useDB } from '@/core/store'
import { money, dateShort, methodLabel, todayInput, inputToIso } from '@/core/format'
import type { Payment } from '@/core/domain'
import { Modal, Field, MoneyInput, Confirm, Toast, Stat, Empty } from '@/components/ui'
import { waLink } from '@/modules/sales/api'
import { useCustomers, CustomerForm, type CustomerInput } from '../api'

type Row = { id: string; date: string; kind: 'venta' | 'pago' | 'contado' | 'cargo'; label: string; debit: number; credit: number; paymentId?: string; chargeId?: string }

export default function CustomerDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const db = useDB()
  const { byId, balanceOf, addPayment, removePayment, save, remove, charges, addCharge, removeCharge } = useCustomers()
  const c = byId(id)
  const [pay, setPay] = useState<{ amount: number; method: Payment['method']; note: string; date: string } | null>(null)
  const [edit, setEdit] = useState<CustomerInput | null>(null)
  const [delPay, setDelPay] = useState<string | null>(null)
  const [delCharge, setDelCharge] = useState<string | null>(null)
  const [charge, setCharge] = useState<{ amount: number; concept: string; date: string } | null>(null)
  const [delCust, setDelCust] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  if (!c) return <Empty icon={<ArrowLeft />} title="Cliente no encontrado" action={<Link to="/clientes" className="btn-outline">Volver</Link>} />
  const bal = balanceOf(c.id)

  const rows: Row[] = [
    ...db.sales.filter(s => s.customerId === c.id && !s.voided).map(s => ({ id: s.id, date: s.date, kind: s.method === 'credito' ? 'venta' as const : 'contado' as const, label: `Venta #${s.number} · ${s.items.length} ítems${s.method !== 'credito' ? ` · ${methodLabel[s.method]}` : ''}`, debit: s.method === 'credito' ? s.total : 0, credit: 0 })),
    ...charges.filter(x => x.customerId === c.id).map(x => ({ id: x.id, date: x.date, kind: 'cargo' as const, label: x.concept || 'Deuda cargada', debit: x.amount, credit: 0, chargeId: x.id })),
    ...db.payments.filter(p => p.customerId === c.id).map(p => ({ id: p.id, date: p.date, kind: 'pago' as const, label: `Pago · ${methodLabel[p.method]}${p.note ? ` · ${p.note}` : ''}`, debit: 0, credit: p.amount, paymentId: p.id })),
  ].sort((a, b) => a.date.localeCompare(b.date))
  let run = 0
  const withBal = rows.map(r => { run += r.debit - r.credit; return { ...r, bal: run } }).reverse()
  const totalBought = db.sales.filter(s => s.customerId === c.id && !s.voided).reduce((a, s) => a + s.total, 0)

  const reminder = `Hola ${c.name.split(' ')[0]}, te saludamos de ${db.settings.businessName}. Te recordamos que tu saldo pendiente es de ${money(bal)}. ¡Gracias!`

  return (
    <>
      <button onClick={() => nav('/clientes')} className="btn-ghost -ml-3 mb-2"><ArrowLeft size={18} /> Clientes</button>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
          <p className="mt-0.5 text-sm text-slate-500">{[c.doc && `CI/RUC ${c.doc}`, c.phone, c.address].filter(Boolean).join(' · ') || 'Sin datos de contacto'}</p>
          {c.notes && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{c.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => setPay({ amount: bal > 0 ? bal : 0, method: 'efectivo', note: '', date: todayInput() })}><HandCoins size={18} /> Registrar pago</button>
          <button className="btn-outline" onClick={() => setCharge({ amount: 0, concept: 'Deuda existente', date: todayInput() })}><NotebookPen size={18} /> Agregar deuda</button>
          {c.phone && <a className="btn-outline" href={waLink(c.phone, reminder)} target="_blank" rel="noreferrer"><MessageCircle size={18} /> <span className="hidden sm:inline">Recordar deuda</span></a>}
          {c.phone && <a className="btn-outline px-3 sm:hidden" href={`tel:${c.phone.replace(/\s/g, '')}`}><Phone size={18} /></a>}
          <button className="btn-outline px-3" onClick={() => setEdit({ ...c })} aria-label="Editar"><Pencil size={18} /></button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Saldo actual" value={money(bal)} hint={bal > 0 ? 'Debe' : bal < 0 ? 'Saldo a favor' : 'Al día'} tone={bal > 0 ? 'amber' : 'green'} />
        <Stat label="Total comprado" value={money(totalBought)} />
      </div>

      <section className="card overflow-hidden">
        <h2 className="border-b border-slate-100 px-4 py-3 font-semibold dark:border-slate-800">Estado de cuenta</h2>
        {withBal.length === 0 ? <Empty icon={<ShoppingCart size={28} />} title="Sin movimientos" text="Las ventas a cuenta y los pagos aparecerán acá." /> : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {withBal.map(r => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{r.label}</p><p className="text-xs text-slate-500">{dateShort(r.date)}</p></div>
                <div className="text-right">
                  <p className={`font-semibold tabular-nums ${r.debit ? 'text-amber-600' : r.credit ? 'text-emerald-600' : 'text-slate-400'}`}>{r.debit ? `+${money(r.debit)}` : r.credit ? `-${money(r.credit)}` : 'Contado'}</p>
                  {r.kind !== 'contado' && <p className="text-[11px] text-slate-500 tabular-nums">Saldo {money(r.bal)}</p>}
                </div>
                {r.paymentId || r.chargeId ? <button className="btn-ghost p-2 text-slate-400 hover:text-rose-600" onClick={() => r.paymentId ? setDelPay(r.paymentId) : setDelCharge(r.chargeId!)} aria-label="Eliminar"><Trash2 size={16} /></button> : <span className="w-9" />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal open={!!pay} onClose={() => setPay(null)} title="Registrar pago"
        footer={<><button className="btn-outline" onClick={() => setPay(null)}>Cancelar</button><button className="btn-primary" disabled={!pay?.amount} onClick={() => { addPayment({ customerId: c.id, amount: pay!.amount, method: pay!.method, note: pay!.note.trim(), date: pay!.date === todayInput() ? new Date().toISOString() : inputToIso(pay!.date) }); setPay(null); setToast('Pago registrado') }}>Guardar</button></>}>
        {pay && (
          <div className="grid grid-cols-2 gap-3">
            <p className="col-span-2 text-sm text-slate-500">Saldo actual: <b className="text-slate-800 dark:text-slate-100">{money(bal)}</b></p>
            <Field label="Monto" className="col-span-2"><MoneyInput autoFocus value={pay.amount} onChange={amount => setPay({ ...pay, amount })} /></Field>
            <Field label="Forma de pago"><select className="input" value={pay.method} onChange={e => setPay({ ...pay, method: e.target.value as Payment['method'] })}><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="tarjeta">Tarjeta</option></select></Field>
            <Field label="Fecha"><input type="date" className="input" value={pay.date} onChange={e => setPay({ ...pay, date: e.target.value })} /></Field>
            <Field label="Nota" className="col-span-2"><input className="input" value={pay.note} onChange={e => setPay({ ...pay, note: e.target.value })} placeholder="Opcional" /></Field>
            {pay.amount > 0 && <p className="col-span-2 text-sm">Saldo después del pago: <b>{money(bal - pay.amount)}</b></p>}
          </div>
        )}
      </Modal>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Editar cliente"
        footer={<><button className="btn-ghost mr-auto text-rose-600" onClick={() => { setEdit(null); setDelCust(true) }}><Trash2 size={16} /> Eliminar</button><button className="btn-outline" onClick={() => setEdit(null)}>Cancelar</button><button className="btn-primary" disabled={!edit?.name.trim()} onClick={() => { save({ ...edit!, name: edit!.name.trim() }); setEdit(null); setToast('Cliente actualizado') }}>Guardar</button></>}>
        {edit && <CustomerForm form={edit} setForm={setEdit} />}
      </Modal>
      <Modal open={!!charge} onClose={() => setCharge(null)} title="Agregar deuda"
        footer={<><button className="btn-outline" onClick={() => setCharge(null)}>Cancelar</button><button className="btn-primary" disabled={!charge?.amount} onClick={() => { addCharge({ customerId: c.id, amount: charge!.amount, concept: charge!.concept.trim() || 'Deuda existente', date: charge!.date === todayInput() ? new Date().toISOString() : inputToIso(charge!.date) }); setCharge(null); setToast('Deuda agregada') }}>Guardar</button></>}>
        {charge && (
          <div className="grid grid-cols-2 gap-3">
            <p className="col-span-2 text-sm text-slate-500">Usalo para cargar lo que el cliente ya debía antes del sistema, o un cargo que no sea una venta.</p>
            <Field label="Monto" className="col-span-2"><MoneyInput autoFocus value={charge.amount} onChange={amount => setCharge({ ...charge, amount })} /></Field>
            <Field label="Concepto"><input className="input" value={charge.concept} onChange={e => setCharge({ ...charge, concept: e.target.value })} /></Field>
            <Field label="Fecha"><input type="date" className="input" value={charge.date} onChange={e => setCharge({ ...charge, date: e.target.value })} /></Field>
            {charge.amount > 0 && <p className="col-span-2 text-sm">Saldo después: <b>{money(bal + charge.amount)}</b></p>}
          </div>
        )}
      </Modal>
      <Confirm open={!!delCharge} onClose={() => setDelCharge(null)} onConfirm={() => { removeCharge(delCharge!); setToast('Deuda eliminada') }} title="Eliminar deuda cargada" message="El saldo del cliente se recalculará sin este cargo." />
      <Confirm open={!!delPay} onClose={() => setDelPay(null)} onConfirm={() => { removePayment(delPay!); setToast('Pago eliminado') }} title="Eliminar pago" message="El saldo del cliente se recalculará sin este pago." />
      <Confirm open={delCust} onClose={() => setDelCust(false)} onConfirm={() => { remove(c.id); nav('/clientes') }} title="Eliminar cliente" message={bal !== 0 ? `Atención: ${c.name} tiene un saldo de ${money(bal)}. Se eliminará el cliente y sus pagos. Las ventas quedan registradas sin cliente.` : `Se eliminará a ${c.name} y sus pagos.`} />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
