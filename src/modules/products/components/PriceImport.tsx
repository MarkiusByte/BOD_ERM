import { useMemo, useState } from 'react'
import { Upload, Link2, ArrowRight, Loader2 } from 'lucide-react'
import type { PriceImportConfig } from '@/core/domain'
import { money, dateTime } from '@/core/format'
import { Modal, Field } from '@/components/ui'
import { useSettings } from '@/modules/settings/api'
import { useProducts } from '../api'
import { readWorkbook, sheetsCsvUrl, guessColumns, buildPlan, type Sheet } from '../excel'

const defaultCfg: PriceImportConfig = { match: 'code', columns: {}, createMissing: false }
const colLabels: [keyof PriceImportConfig['columns'], string][] = [['code', 'Código'], ['name', 'Nombre'], ['price', 'Precio de venta'], ['cost', 'Costo'], ['category', 'Categoría'], ['unit', 'Unidad']]

export default function PriceImport({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (msg: string) => void }) {
  const { products, bulkUpsert } = useProducts()
  const { settings, update } = useSettings()
  const [cfg, setCfg] = useState<PriceImportConfig>(settings.priceImport ?? defaultCfg)
  const [sheets, setSheets] = useState<Sheet[] | null>(null)
  const [sheetName, setSheetName] = useState('')
  const [url, setUrl] = useState(settings.priceImport?.url ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const sheet = sheets?.find(s => s.name === sheetName) ?? sheets?.[0]
  const plan = useMemo(() => sheet && (cfg.columns.price || cfg.columns.cost) ? buildPlan(sheet.rows, cfg, products) : null, [sheet, cfg, products])

  function loaded(s: Sheet[], src: Partial<PriceImportConfig>) {
    setSheets(s)
    const name = s.find(x => x.name === cfg.sheet)?.name ?? s[0]?.name ?? ''
    setSheetName(name)
    const headers = s.find(x => x.name === name)?.headers ?? []
    // reusar el mapeo guardado si las columnas siguen existiendo
    const saved = Object.values(cfg.columns).length && Object.values(cfg.columns).every(h => !h || headers.includes(h))
    setCfg(c => ({ ...c, ...src, columns: saved ? c.columns : guessColumns(headers), match: (saved ? c.match : guessColumns(headers).code ? 'code' : 'name') }))
  }
  async function fromFile(f: File) {
    setError(''); setLoading(true)
    try { loaded(await readWorkbook(await f.arrayBuffer()), { url: undefined }) } catch { setError('No se pudo leer el archivo. Probá guardarlo como .xlsx o .csv.') }
    setLoading(false)
  }
  async function fromUrl() {
    setError(''); setLoading(true)
    try {
      const res = await fetch(sheetsCsvUrl(url))
      if (!res.ok) throw new Error()
      const text = await res.text()
      if (text.trim().startsWith('<')) throw new Error()
      loaded(await readWorkbook(text), { url })
    } catch { setError('No se pudo leer la hoja. En Google Sheets usá Compartir → "Cualquier persona con el enlace" (lector), o Archivo → Publicar en la web → CSV.') }
    setLoading(false)
  }
  function apply() {
    if (!plan) return
    bulkUpsert([
      ...plan.changes.map(c => ({ id: c.product.id, data: { ...(c.price !== undefined && { price: c.price }), ...(c.cost !== undefined && { cost: c.cost }), ...(c.category !== undefined && { category: c.category }) } })),
      ...plan.creates.map(p => ({ data: p })),
    ])
    update({ priceImport: { ...cfg, sheet: sheet?.name, lastRun: new Date().toISOString() } })
    onDone(`${plan.changes.length} productos actualizados${plan.creates.length ? `, ${plan.creates.length} nuevos` : ''}`)
    close()
  }
  function close() { setSheets(null); setError(''); onClose() }

  return (
    <Modal open={open} onClose={close} title="Actualizar precios desde Excel" wide
      footer={sheets ? <><button className="btn-outline mr-auto" onClick={() => setSheets(null)}>Volver</button><button className="btn-primary" disabled={!plan || (plan.changes.length + plan.creates.length === 0)} onClick={apply}>Aplicar cambios</button></> : undefined}>
      {!sheets ? (
        <div className="space-y-4">
          {settings.priceImport?.lastRun && <p className="text-xs text-slate-500">Última actualización: {dateTime(settings.priceImport.lastRun)}</p>}
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-brand-400 hover:bg-brand-50/50 dark:border-slate-700 dark:hover:bg-slate-800">
            {loading ? <Loader2 className="animate-spin text-brand-600" /> : <Upload className="text-brand-600" />}
            <span className="font-medium">Elegir archivo Excel o CSV</span>
            <span className="text-xs text-slate-500">.xlsx, .xls o .csv desde tu PC o celular</span>
            <input type="file" accept=".xlsx,.xls,.csv,.ods" className="hidden" onChange={e => e.target.files?.[0] && fromFile(e.target.files[0])} />
          </label>
          <div className="flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />o desde Google Sheets<span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /></div>
          <div className="flex gap-2">
            <input className="input" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" />
            <button className="btn-primary" disabled={!url || loading} onClick={fromUrl}><Link2 size={16} /> Leer</button>
          </div>
          {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">{error}</p>}
        </div>
      ) : (
        <div className="space-y-4">
          {sheets.length > 1 && <Field label="Hoja"><select className="input" value={sheet?.name} onChange={e => setSheetName(e.target.value)}>{sheets.map(s => <option key={s.name}>{s.name}</option>)}</select></Field>}
          <div>
            <p className="mb-2 text-sm font-medium">¿Qué columna es cada dato?</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {colLabels.map(([k, label]) => (
                <Field key={k} label={label}>
                  <select className="input" value={cfg.columns[k] ?? ''} onChange={e => setCfg({ ...cfg, columns: { ...cfg.columns, [k]: e.target.value || undefined } })}>
                    <option value="">—</option>{sheet?.headers.map(h => <option key={h}>{h}</option>)}
                  </select>
                </Field>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2">Buscar productos por
              <select className="input w-auto py-1.5" value={cfg.match} onChange={e => setCfg({ ...cfg, match: e.target.value as 'code' | 'name' })}><option value="code">código</option><option value="name">nombre</option></select>
            </label>
            <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={cfg.createMissing} onChange={e => setCfg({ ...cfg, createMissing: e.target.checked })} /> Crear los productos que no existan</label>
          </div>
          {!(cfg.columns.price || cfg.columns.cost) || !(cfg.match === 'code' ? cfg.columns.code : cfg.columns.name) ? <p className="text-sm text-amber-600">Elegí al menos la columna de precio de venta o de costo, y la de {cfg.match === 'code' ? 'código' : 'nombre'}.</p> : plan && (
            <div className="rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
              <p className="mb-2 font-medium">{plan.changes.length} cambios · {plan.creates.length} nuevos · {plan.unmatched.length} sin coincidencia{plan.skipped ? ` · ${plan.skipped} filas vacías o sin precio ni costo` : ''}</p>
              <ul className="max-h-56 space-y-1 overflow-y-auto">
                {plan.changes.map(c => (
                  <li key={c.product.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-1 last:border-0 dark:border-slate-700">
                    <span className="truncate">{c.product.name}</span>
                    {c.price !== undefined && <span className="flex items-center gap-1 tabular-nums text-xs"><s className="text-slate-400">{money(c.product.price)}</s><ArrowRight size={12} /><b className={c.price > c.product.price ? 'text-rose-600' : 'text-emerald-600'}>{money(c.price)}</b></span>}
                    {c.price === undefined && c.cost !== undefined && <span className="flex items-center gap-1 tabular-nums text-xs text-slate-500">costo <s className="text-slate-400">{money(c.product.cost)}</s><ArrowRight size={12} /><b>{money(c.cost)}</b></span>}
                    {c.price === undefined && c.cost === undefined && <span className="text-xs text-slate-500">categoría</span>}
                  </li>
                ))}
                {plan.creates.map((p, i) => <li key={'n' + i} className="flex justify-between border-b border-slate-200 py-1 dark:border-slate-700"><span className="truncate">{p.name} <span className="badge bg-brand-100 text-brand-700">nuevo</span></span><b className="tabular-nums text-xs">{money(p.price ?? 0)}</b></li>)}
              </ul>
              {plan.unmatched.length > 0 && <p className="mt-2 text-xs text-slate-500">Sin coincidencia: {plan.unmatched.slice(0, 8).join(', ')}{plan.unmatched.length > 8 ? '…' : ''}</p>}
            </div>
          )}
          <p className="text-xs text-slate-500">La configuración de columnas se guarda para la próxima vez.</p>
        </div>
      )}
    </Modal>
  )
}
