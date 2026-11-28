import { useState } from 'react'
import { Plus, Wallet, Trash2 } from 'lucide-react'
import { money, dateTime, methodLabel, todayInput, inputToIso, norm } from '@/core/format'
import { inPeriod, periodOptions, byDateDesc, type Period } from '@/core/period'
import type { OtherIncome } from '@/core/domain'
import { PageHeader, Segmented, SearchBox, Stat, Empty, Modal, Field, MoneyInput, Confirm, Toast } from '@/components/ui'
import { useIncome, kindLabel, type IncomeKind } from '../api'

const kindCls: Record<IncomeKind, string> = {
  venta: 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200',
  cobro: 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200',
  otro: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200',
}

export default function IncomePage() {
  const { entries, add, remove } = useIncome()
  const [period, setPeriod] = useState<Period>('mes')
  const [kind, setKind] = useState<'' | IncomeKind>('')
  const [q, setQ] = useState('')
  const [form, setForm] = useState<Omit<OtherIncome, 'id' | 'date'> & { date: string } | null>(null)
  const [del, setDel] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const inP = entries.filter(e => inPeriod(e.date, period))
  const list = inP.filter(e => (!kind || e.kind === kind) && (!q || norm(e.label).includes(norm(q)))).sort(byDateDesc)
  const sum = (f: (e: typeof entries[number]) => boolean) => inP.filter(f).reduce((a, e) => a + e.amount, 0)
  const byMethod = (['efectivo', 'transferencia', 'tarjeta'] as const).map(m => ({ m, v: sum(e => e.method === m) }))
  const total = sum(() => true)

  return (
    <>
      <PageHeader title="Ingresos" subtitle="Dinero que entró: ventas de contado, cobros de cuentas y otros ingresos" actions={<button className="btn-primary" onClick={() => setForm({ concept: '', amount: 0, method: 'efectivo', date: todayInput() })}><Plus size={18} /> Otro ingreso</button>} />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Segmented value={period} onChange={setPeriod} options={periodOptions} />
        <SearchBox value={q} onChange={setQ} placeholder="Buscar" />
        <select className="input sm:w-48" value={kind} onChange={e => setKind(e.target.value as IncomeKind | '')}>
          <option value="">Todos los tipos</option>{Object.entries(kindLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total ingresado" value={money(total)} tone="green" />
        <Stat label="Ventas contado" value={money(sum(e => e.kind === 'venta'))} />
        <Stat label="Cobros de cuentas" value={money(sum(e => e.kind === 'cobro'))} tone="amber" />
        <Stat label="Otros ingresos" value={money(sum(e => e.kind === 'otro'))} />
      </div>
      <div className="card mb-4 p-4">
        <p className="mb-3 text-sm font-medium">Por forma de pago</p>
        <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {byMethod.map(({ m, v }, i) => <div key={m} style={{ width: `${total ? (v / total) * 100 : 0}%` }} className={['bg-emerald-500', 'bg-brand-500', 'bg-violet-500'][i]} />)}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          {byMethod.map(({ m, v }, i) => <span key={m} className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${['bg-emerald-500', 'bg-brand-500', 'bg-violet-500'][i]}`} />{methodLabel[m]}: <b className="tabular-nums">{money(v)}</b></span>)}
        </div>
      </div>
      <div className="card overflow-hidden">
        {list.length === 0 ? <Empty icon={<Wallet size={28} />} title="Sin ingresos en este período" /> : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {list.map(e => (
              <li key={e.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className={`badge hidden w-28 justify-center sm:inline-flex ${kindCls[e.kind]}`}>{kindLabel[e.kind]}</span>
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{e.label}</p><p className="text-xs text-slate-500">{dateTime(e.date)} · {methodLabel[e.method]}</p></div>
                <span className="font-semibold tabular-nums text-emerald-600">{money(e.amount)}</span>
                {e.kind === 'otro' ? <button className="btn-ghost p-2 text-slate-400 hover:text-rose-600" onClick={() => setDel(e.refId)} aria-label="Eliminar"><Trash2 size={16} /></button> : <span className="w-9" />}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title="Registrar otro ingreso"
        footer={<><button className="btn-outline" onClick={() => setForm(null)}>Cancelar</button><button className="btn-primary" disabled={!form?.concept.trim() || !form?.amount} onClick={() => { add({ ...form!, concept: form!.concept.trim(), date: form!.date === todayInput() ? new Date().toISOString() : inputToIso(form!.date) }); setForm(null); setToast('Ingreso registrado') }}>Guardar</button></>}>
        {form && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Concepto *" className="col-span-2"><input className="input" autoFocus value={form.concept} onChange={e => setForm({ ...form, concept: e.target.value })} placeholder="Ej. Alquiler, comisión, servicio" /></Field>
            <Field label="Monto *" className="col-span-2"><MoneyInput value={form.amount} onChange={amount => setForm({ ...form, amount })} /></Field>
            <Field label="Forma de pago"><select className="input" value={form.method} onChange={e => setForm({ ...form, method: e.target.value as OtherIncome['method'] })}><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option><option value="tarjeta">Tarjeta</option></select></Field>
            <Field label="Fecha"><input type="date" className="input" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      <Confirm open={!!del} onClose={() => setDel(null)} onConfirm={() => { remove(del!); setToast('Ingreso eliminado') }} title="Eliminar ingreso" message="¿Eliminar este ingreso?" />
      <Toast message={toast} onDone={() => setToast(null)} />
    </>
  )
}
