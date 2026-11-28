import { useEffect, useState, type ReactNode } from 'react'
import { Search, X } from 'lucide-react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', h)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', h); document.body.style.overflow = '' }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="btn-ghost -mr-2 p-2" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3 pb-[max(.75rem,env(safe-area-inset-bottom))] dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  )
}

export function Confirm({ open, onClose, onConfirm, title, message, confirmLabel = 'Eliminar' }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: string; confirmLabel?: string }) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<><button className="btn-outline" onClick={onClose}>Cancelar</button><button className="btn-danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button></>}>
      <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p>
    </Modal>
  )
}

export function SearchBox({ value, onChange, placeholder = 'Buscar…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="relative flex-1">
      <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input className="input pl-10" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}

export function Stat({ label, value, hint, icon, tone = 'brand' }: { label: string; value: string; hint?: ReactNode; icon?: ReactNode; tone?: 'brand' | 'green' | 'amber' | 'rose' }) {
  const tones = { brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300', green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300', amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300', rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' }
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
        {icon && <span className={`rounded-xl p-2 ${tones[tone]}`}>{icon}</span>}
      </div>
      <p className="mt-1 truncate text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 rounded-2xl bg-slate-100 p-4 text-slate-400 dark:bg-slate-800">{icon}</div>
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}</label>
}

/** Input numérico con separador de miles, ideal para guaraníes */
export function MoneyInput({ value, onChange, autoFocus, decimals = false }: { value: number; onChange: (n: number) => void; autoFocus?: boolean; decimals?: boolean }) {
  const fmt = (n: number) => (n ? new Intl.NumberFormat('es-PY', { maximumFractionDigits: decimals ? 3 : 0 }).format(n) : '')
  const [text, setText] = useState(fmt(value))
  useEffect(() => { setText(t => (parse(t) === value ? t : fmt(value))) }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  function parse(t: string) { const clean = t.replace(/\./g, '').replace(',', '.'); const n = Number(clean); return isNaN(n) ? 0 : n }
  return (
    <input className="input tabular-nums" inputMode={decimals ? 'decimal' : 'numeric'} autoFocus={autoFocus} value={text} placeholder="0"
      onChange={e => { const raw = e.target.value.replace(decimals ? /[^\d.,]/g : /[^\d.]/g, ''); setText(raw); onChange(parse(raw)) }}
      onBlur={() => setText(fmt(parse(text)))} />
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 dark:bg-slate-800 sm:w-auto">
      {options.map(o => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`flex-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition sm:flex-none ${value === o.value ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Toast({ message, onDone }: { message: string | null; onDone: () => void }) {
  useEffect(() => { if (message) { const t = setTimeout(onDone, 2500); return () => clearTimeout(t) } }, [message, onDone])
  if (!message) return null
  return <div className="fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 lg:bottom-6"><div className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-slate-900">{message}</div></div>
}
