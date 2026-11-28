import { num } from '@/core/format'

export default function StockBadge({ s, min }: { s: number; min: number }) {
  const cls = s <= 0 ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200' : s <= min ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200'
  return <span className={`badge tabular-nums ${cls}`}>{num(s)}</span>
}
