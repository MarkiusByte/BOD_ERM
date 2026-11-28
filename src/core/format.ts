const pyg = new Intl.NumberFormat('es-PY', { maximumFractionDigits: 0 })
/** Guaraníes, sin decimales: ₲ 12.500 */
export const money = (n: number) => `${n < 0 ? '-' : ''}₲ ${pyg.format(Math.abs(Math.round(n || 0)))}`
export const num = (n: number) => new Intl.NumberFormat('es-PY', { maximumFractionDigits: 3 }).format(n || 0)
export const dateShort = (iso: string) => new Date(iso).toLocaleDateString('es-PY', { day: '2-digit', month: 'short', year: 'numeric' })
export const dateTime = (iso: string) => new Date(iso).toLocaleString('es-PY', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
export const uid = () => crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)
export const todayInput = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10) }
/** convierte yyyy-mm-dd del input a ISO manteniendo la hora actual */
export const inputToIso = (v: string) => { const now = new Date(); const [y, m, d] = v.split('-').map(Number); now.setFullYear(y, m - 1, d); return now.toISOString() }
export const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
export const methodLabel: Record<string, string> = { efectivo: 'Efectivo', transferencia: 'Transferencia', tarjeta: 'Tarjeta', credito: 'Cuenta corriente' }
