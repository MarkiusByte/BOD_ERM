import type { CustomerInput } from '../actions'
import { Field } from '@/components/ui'

export const blankCustomer: CustomerInput = { name: '', doc: '', phone: '', address: '', notes: '' }

export default function CustomerForm({ form, setForm }: { form: CustomerInput; setForm: (f: CustomerInput) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Field label="Nombre o razón social *" className="col-span-2"><input className="input" autoFocus value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
      <Field label="CI / RUC"><input className="input" value={form.doc} onChange={e => setForm({ ...form, doc: e.target.value })} /></Field>
      <Field label="Teléfono (WhatsApp)"><input className="input" type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="0981 123 456" /></Field>
      <Field label="Dirección" className="col-span-2"><input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></Field>
      <Field label="Notas" className="col-span-2"><textarea className="input" rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></Field>
    </div>
  )
}
