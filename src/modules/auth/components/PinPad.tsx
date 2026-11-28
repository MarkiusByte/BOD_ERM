import { useEffect, useState } from 'react'
import { Delete } from 'lucide-react'

/** Teclado numérico para PIN de 4 a 6 dígitos */
export default function PinPad({ title, subtitle, onSubmit, error, length = 4, footer }: { title: string; subtitle?: string; onSubmit: (pin: string) => void; error?: string; length?: number; footer?: React.ReactNode }) {
  const [pin, setPin] = useState('')
  useEffect(() => { if (pin.length === length) { onSubmit(pin); setPin('') } }, [pin, length, onSubmit])
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (/^\d$/.test(e.key)) setPin(p => (p + e.key).slice(0, length)); if (e.key === 'Backspace') setPin(p => p.slice(0, -1)) }
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h)
  }, [length])
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-brand-600 to-brand-800 px-6 text-white">
      <img src="./favicon.svg" className="mb-6 h-14 w-14 rounded-2xl ring-4 ring-white/20" alt="" />
      <h1 className="text-xl font-bold">{title}</h1>
      {subtitle && <p className="mt-1 text-center text-sm text-white/75">{subtitle}</p>}
      <div className={`my-8 flex gap-4 ${error ? 'animate-[shake_.3s]' : ''}`}>
        {Array.from({ length }, (_, i) => <span key={i} className={`h-4 w-4 rounded-full border-2 border-white ${i < pin.length ? 'bg-white' : ''}`} />)}
      </div>
      <p className="mb-4 h-5 text-sm text-rose-200">{error}</p>
      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => <Key key={n} onClick={() => setPin(p => (p + n).slice(0, length))}>{n}</Key>)}
        <span />
        <Key onClick={() => setPin(p => (p + 0).slice(0, length))}>0</Key>
        <Key onClick={() => setPin(p => p.slice(0, -1))} aria-label="Borrar"><Delete size={22} /></Key>
      </div>
      {footer && <div className="mt-8">{footer}</div>}
    </div>
  )
}
function Key(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props} className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-2xl font-semibold transition hover:bg-white/20 active:scale-95 active:bg-white/30" />
}
