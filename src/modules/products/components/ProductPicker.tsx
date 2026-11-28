import { useState } from 'react'
import { money, num, norm } from '@/core/format'
import { SearchBox } from '@/components/ui'
import type { Product } from '@/core/domain'
import { useStock } from '@/modules/inventory/api'
import { useProducts } from '../api'

export default function ProductPicker({ onPick, onlyActive = true, showPrice = true, requireStock = false }: { onPick: (p: Product) => void; onlyActive?: boolean; showPrice?: boolean; /** deshabilita productos sin stock (para ventas) */ requireStock?: boolean }) {
  const { products } = useProducts()
  const { of: stockOf } = useStock()
  const [q, setQ] = useState('')
  const list = products
    .filter(p => (!onlyActive || p.active) && (!q || norm(`${p.name} ${p.code}`).includes(norm(q))))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 40)
  return (
    <div>
      <SearchBox value={q} onChange={setQ} placeholder="Buscar producto o código" />
      <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {list.length === 0 && <li className="p-4 text-center text-sm text-slate-500">Sin resultados</li>}
        {list.map(p => { const out = requireStock && stockOf(p.id) <= 0; return (
          <li key={p.id}>
            <button type="button" disabled={out} className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm hover:bg-brand-50 active:bg-brand-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent dark:hover:bg-slate-800" onClick={() => { onPick(p); setQ('') }}>
              <span className="min-w-0"><span className="block truncate font-medium">{p.name}</span><span className={`text-xs ${out ? 'font-medium text-rose-600' : 'text-slate-500'}`}>{out ? 'Sin stock' : `Stock ${num(stockOf(p.id))} ${p.unit}`}</span></span>
              {showPrice && <span className="font-semibold tabular-nums">{money(p.price)}</span>}
            </button>
          </li>
        ) })}
      </ul>
    </div>
  )
}
