import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Users, ChevronRight } from 'lucide-react'
import { money, norm } from '@/core/format'
import { PageHeader, Modal, SearchBox, Empty, Segmented, Stat, Toast, Field, MoneyInput } from '@/components/ui'
import { useCustomers, CustomerForm, blankCustomer, type CustomerInput } from '../api'

export default function Customers() {
  const { customers, balance, save, totalReceivable, addCharge } = useCustomers()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<'todos' | 'deudores'>('todos')
  const [form, setForm] = useState<CustomerInput | null>(null)
  const [debt, setDebt] = useState(0)
  const [toast, setToast] = useState<string | null>(null)

  const list = customers
    .map(c => ({ c, bal: balance.get(c.id) ?? 0 }))
    .filter(({ c, bal }) => (filter === 'todos' || bal > 0) && (!q || norm(`${c.name} ${c.doc} ${c.phone}`).includes(norm(q))))
    .sort((a, b) => filter === 'deudores' ? b.bal - a.bal : a.c.name.localeCompare(b.c.name))
  const debtors = [...balance.values()].filter(v => v > 0).length

  return (
    <>
      <PageHeader title="Clientes" subtitle="Cuentas corrientes y saldos" actions={<button className="btn-primary" onClick={() => setForm({ ...blankCustomer })}><Plus size={18} /> Nuevo cliente</button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Total por cobrar" value={money(totalReceivable)} tone="amber" />
        <Stat label="Clientes con deuda" value={`${debtors} de ${customers.length}`} />
      </div>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'todos', label: 'Todos' }, { value: 'deudores', label: 'Con saldo' }]} />
        <SearchBox value={q} onChange={setQ} placeholder="Buscar por nombre, CI/RUC o teléfono" />
      </div>
      <div className="card overflow-hidden">
        {list.length === 0 ? <Empty icon={<Users size={28} />} title="No hay clientes" action={<button className="btn-primary" onClick={() => setForm({ ...blankCustomer })}><Plus size={18} /> Nuevo cliente</button>} /> : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map(({ c, bal }) => (
              <li key={c.id}>
                <Link to={`/clientes/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">{c.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}</span>
                  <div className="min-w-0 flex-1"><p className="truncate font-medium">{c.name}</p><p className="truncate text-xs text-slate-500">{[c.doc, c.phone].filter(Boolean).join(' · ') || 'Sin datos de contacto'}</p></div>
                  <div className="text-right"><p className={`font-semibold tabular-nums ${bal > 0 ? 'text-amber-600' : bal < 0 ? 'text-emerald-600' : 'text-slate-400'}`}>{money(bal)}</p><p className="text-[11px] text-slate-500">{bal > 0 ? 'debe' : bal < 0 ? 'a favor' : 'al día'}</p></div>
                  <ChevronRight size={18} className="text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title="Nuevo cliente"
        footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancelar</button><button className="btn-primary" disabled={!form?.name.trim()} onClick={() => { const c = save({ ...form!, name: form!.name.trim() }); if (debt > 0) addCharge({ customerId: c.id, amount: debt, concept: 'Deuda existente', date: new Date().toISOString() }); setForm(null); setDebt(0); setToast('Cliente creado') }}>Guardar</button></>}>
        {form && <><CustomerForm form={form} setForm={setForm} />
          <Field label="Deuda existente (opcional)" className="mt-3"><MoneyInput value={debt} onChange={setDebt} /><span className="mt-1 block text-xs text-slate-500">Lo que este cliente ya te debía antes de usar el sistema, por ejemplo lo anotado en el cuaderno.</span></Field></>}
      </Modal>
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
