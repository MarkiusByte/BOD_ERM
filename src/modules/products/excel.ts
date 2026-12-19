import type { PriceImportConfig, Product } from '@/core/domain'
import { norm } from '@/core/format'

export interface Sheet { name: string; headers: string[]; rows: Record<string, unknown>[] }

/** Lee .xlsx / .xls / .csv con SheetJS (se carga solo cuando se usa) */
export async function readWorkbook(data: ArrayBuffer | string): Promise<Sheet[]> {
  const XLSX = await import('xlsx')
  const wb = typeof data === 'string' ? XLSX.read(data, { type: 'string' }) : XLSX.read(data, { type: 'array' })
  return wb.SheetNames.map(name => {
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: '', blankrows: false })
    // la fila de encabezados es la primera con al menos 2 celdas de texto
    const hi = Math.max(0, matrix.findIndex(r => r.filter(c => typeof c === 'string' && c.trim()).length >= 2))
    const headers = (matrix[hi] ?? []).map((h, i) => String(h).trim() || `Columna ${i + 1}`)
    const rows = matrix.slice(hi + 1).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]])))
    return { name, headers, rows }
  })
}

/** Convierte link de Google Sheets en link de descarga CSV */
export function sheetsCsvUrl(url: string) {
  if (/output=csv|format=csv/.test(url)) return url
  const m = url.match(/\/spreadsheets\/d\/([^/]+)/)
  if (!m) return url
  const gid = url.match(/[#&?]gid=(\d+)/)?.[1]
  return `https://docs.google.com/spreadsheets/d/${m[1]}/export?format=csv${gid ? `&gid=${gid}` : ''}`
}

const guesses: Record<keyof PriceImportConfig['columns'], string[]> = {
  code: ['codigo', 'cod', 'sku', 'barra', 'id'],
  name: ['producto', 'nombre', 'descripcion', 'articulo', 'detalle'],
  price: ['precio venta', 'precio de venta', 'pvp', 'venta', 'precio'],
  cost: ['costo', 'precio compra', 'compra'],
  category: ['categoria', 'rubro', 'familia', 'grupo'],
  unit: ['unidad', 'medida', 'um'],
}
export function guessColumns(headers: string[]): PriceImportConfig['columns'] {
  const used = new Set<string>()
  const out: PriceImportConfig['columns'] = {}
  for (const key of ['cost', 'price', 'code', 'name', 'category', 'unit'] as const) {
    const h = headers.find(h => !used.has(h) && guesses[key].some(g => norm(h).includes(g)))
    if (h) { out[key] = h; used.add(h) }
  }
  return out
}

/** "₲ 12.500", "12,500", 12500 -> 12500 (guaraníes, sin decimales) */
export function parseMoney(v: unknown): number | null {
  if (typeof v === 'number') return Math.round(v)
  const s = String(v ?? '').replace(/[^\d,.-]/g, '')
  if (!s) return null
  const n = Number(s.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.'))
  return isNaN(n) ? null : Math.round(n)
}

export interface ImportPlan {
  changes: { product: Product; price?: number; cost?: number; category?: string }[]
  creates: Partial<Product>[]
  unmatched: string[]
  skipped: number
}

export function buildPlan(rows: Record<string, unknown>[], cfg: PriceImportConfig, products: Product[]): ImportPlan {
  const { columns: c } = cfg
  const keyCol = cfg.match === 'code' ? c.code : c.name
  const index = new Map(products.map(p => [norm(cfg.match === 'code' ? p.code : p.name).trim(), p]))
  const plan: ImportPlan = { changes: [], creates: [], unmatched: [], skipped: 0 }
  const seen = new Set<string>()
  for (const r of rows) {
    const key = keyCol ? norm(String(r[keyCol] ?? '')).trim() : ''
    const price = c.price ? parseMoney(r[c.price]) : null
    const cost = c.cost ? parseMoney(r[c.cost]) : null
    // una fila sirve si trae precio de venta o costo (se puede actualizar solo el costo)
    if (!key || (price === null && cost === null) || seen.has(key)) { plan.skipped++; continue }
    seen.add(key)
    const category = c.category ? String(r[c.category] ?? '').trim() : ''
    const p = index.get(key)
    if (p) {
      const ch: ImportPlan['changes'][number] = { product: p }
      if (price !== null && price !== p.price) ch.price = price
      if (cost !== null && cost !== p.cost) ch.cost = cost
      if (category && category !== p.category) ch.category = category
      if (ch.price !== undefined || ch.cost !== undefined || ch.category !== undefined) plan.changes.push(ch)
    } else if (cfg.createMissing) {
      const name = c.name ? String(r[c.name] ?? '').trim() : ''
      // un producto nuevo necesita nombre y precio de venta
      if (!name || price === null) { plan.unmatched.push(String(r[keyCol!])); continue }
      plan.creates.push({ name, code: c.code ? String(r[c.code] ?? '').trim() : '', price, cost: cost ?? 0, category, unit: c.unit ? String(r[c.unit] ?? '').trim() || 'unidad' : 'unidad' })
    } else plan.unmatched.push(String(r[keyCol!]))
  }
  return plan
}
