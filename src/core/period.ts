export type Period = 'hoy' | '7d' | 'mes' | 'todo'
export const periodOptions: { value: Period; label: string }[] = [
  { value: 'hoy', label: 'Hoy' }, { value: '7d', label: '7 días' }, { value: 'mes', label: 'Este mes' }, { value: 'todo', label: 'Todo' },
]
export function periodStart(p: Period): number {
  const d = new Date(); d.setHours(0, 0, 0, 0)
  if (p === 'hoy') return d.getTime()
  if (p === '7d') return d.getTime() - 6 * 86400000
  if (p === 'mes') { d.setDate(1); return d.getTime() }
  return 0
}
export const inPeriod = (iso: string, p: Period) => new Date(iso).getTime() >= periodStart(p)
export const byDateDesc = <T extends { date: string }>(a: T, b: T) => b.date.localeCompare(a.date)
