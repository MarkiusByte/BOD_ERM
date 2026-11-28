import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { RefreshCw, Link2, Unplug, CheckCircle2, AlertTriangle, Loader2, ExternalLink } from 'lucide-react'
import { useStore } from '@/core/store'
import { COLLECTIONS } from '@/core/domain'
import { dateTime } from '@/core/format'
import { Field, Confirm } from '@/components/ui'
import { callScript, isScriptUrl } from '../client'
import { useSync } from '../SyncProvider'
import { clean, decodeSetup } from '../setupLink'
import ShareSetup from './ShareSetup'

const GUIDE_URL = 'https://github.com/MarkiusByte/BOD_ERM/blob/main/apps-script/GUIA.md'
type Ping = { spreadsheet: string; counts: Record<string, number> }

/** Sección de Ajustes para conectar la app con Google Sheets */
export default function SyncSettings({ onToast }: { onToast: (m: string) => void }) {
  const { db, applySilently } = useStore()
  const { status, pending, lastSync, error, syncNow } = useSync()
  const [url, setUrl] = useState(db.sync?.url ?? '')
  const [token, setToken] = useState(db.sync?.token ?? '')
  const loc = useLocation(), nav = useNavigate()
  // link o QR de "Conectar otro dispositivo": completa los datos y prueba solo
  useEffect(() => {
    const code = new URLSearchParams(loc.search).get('conectar')
    if (!code) return
    const cfg = decodeSetup(code)
    nav('/ajustes', { replace: true })
    if (!cfg || db.sync?.url) return
    setUrl(cfg.url); setToken(cfg.token)
    setTesting(true); setTestError('')
    callScript<Ping>(cfg, 'ping').then(setPing).catch(e => setTestError((e as Error).message)).finally(() => setTesting(false))
  }, [loc.search]) // eslint-disable-line react-hooks/exhaustive-deps
  const [ping, setPing] = useState<Ping | null>(null)
  const [testing, setTesting] = useState(false)
  const [testError, setTestError] = useState('')
  const [confirmReplace, setConfirmReplace] = useState(false)
  const [confirmOff, setConfirmOff] = useState(false)
  const connected = !!db.sync?.url

  async function test() {
    setTesting(true); setTestError(''); setPing(null)
    try { setPing(await callScript<Ping>({ url: clean(url), token: clean(token) }, 'ping')) } catch (e) { setTestError((e as Error).message) }
    setTesting(false)
  }
  const sheetRows = ping ? Object.values(ping.counts).reduce((a, n) => a + n, 0) : 0

  function connect(mode: 'merge' | 'useSheet') {
    const base = { url: clean(url), token: clean(token) }
    if (mode === 'useSheet') {
      const now = new Date().toISOString()
      applySilently(d => ({ ...d, ...Object.fromEntries(COLLECTIONS.map(c => [c, []])), deletions: [], sync: { ...base, lastPush: now } }))
    } else applySilently(d => ({ ...d, sync: base }))
    setPing(null)
    onToast('Conectado. Sincronizando…')
    setTimeout(() => syncNow(), 200)
  }

  if (connected) return (
    <div className="space-y-3">
      <div className="flex items-start gap-2 text-sm">
        {status === 'error' ? <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-600" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />}
        <div>
          <p className="font-medium">{status === 'error' ? 'No se pudo sincronizar' : status === 'offline' ? 'Sin conexión: los cambios se envían al volver internet' : 'Conectado a Google Sheets'}</p>
          {error && <p className="text-rose-600">{error}</p>}
          <p className="text-xs text-slate-500">Última sincronización: {lastSync ? dateTime(lastSync) : 'todavía no'}{pending ? ` · ${pending} cambios por enviar` : ''}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-primary" disabled={status === 'syncing'} onClick={() => syncNow()}>{status === 'syncing' ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Sincronizar ahora</button>
        <ShareSetup url={db.sync!.url} token={db.sync!.token} />
        <button className="btn-ghost text-rose-600" onClick={() => setConfirmOff(true)}><Unplug size={16} /> Desconectar</button>
      </div>
      <p className="text-xs text-slate-500">La app consulta la hoja cada 30 segundos mientras está abierta. Los precios y productos que cambies en la hoja aparecen acá en la próxima consulta.</p>
      <Confirm open={confirmOff} onClose={() => setConfirmOff(false)} confirmLabel="Desconectar" title="Desconectar de Google Sheets"
        message="Los datos quedan en este dispositivo y en la hoja, pero dejan de sincronizarse. Podés volver a conectar cuando quieras con el mismo link y clave."
        onConfirm={() => { applySilently(d => ({ ...d, sync: undefined })); onToast('Desconectado') }} />
    </div>
  )

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600 dark:text-slate-300">Conectá la app a tu hoja de Google para tener los mismos datos en la PC y el celular, y ver todo en hojas separadas (Productos, Inventario, Clientes, Cuentas, Ventas…).</p>
      <a href={GUIDE_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600">Ver la guía paso a paso <ExternalLink size={14} /></a>
      <Field label="Link de la aplicación web (copiado desde Implementar → Administrar implementaciones)"><input className="input" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" /></Field>
      <Field label="Clave"><input className="input font-mono" value={token} onChange={e => setToken(e.target.value)} placeholder="La muestra la hoja en Bodega ERP → Configurar conexión" /></Field>
      {url && !isScriptUrl(url) && <p className="text-xs text-amber-600">El link debería empezar con https://script.google.com/macros/s/</p>}
      {url && isScriptUrl(url) && !/^https:\/\/script\.google\.com\/macros\/s\/AKfy[\w-]{30,}\/exec$/.test(url.trim()) && <p className="text-xs text-amber-600">El link no tiene la forma esperada: https://script.google.com/macros/s/AKfy…(un código largo)…/exec. Copialo con el botón “Copiar” de la ventana de implementación.</p>}
      <button className="btn-outline" disabled={!url || !token || testing} onClick={test}>{testing ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />} Probar conexión</button>
      {testError && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">
        <p>{testError}</p>
        <p className="mt-2 text-xs">Para revisar: abrí el link en otra pestaña. Si todo está bien, tiene que mostrar un texto que empieza con <code>{'{"ok":true,"app":"bodega-erp"'}</code>.</p>
        <a href={url.trim()} target="_blank" rel="noreferrer" className="btn-outline mt-2 inline-flex"><ExternalLink size={14} /> Abrir el link</a>
      </div>}
      {ping && (
        <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-100">
          <p className="font-medium">Conexión correcta con “{ping.spreadsheet}”.</p>
          {sheetRows === 0 ? <>
            <p className="mt-1">La hoja está vacía. Se van a subir los datos de este dispositivo ({db.products.length} productos, {db.customers.length} clientes, {db.sales.length} ventas).</p>
            {db.settings.businessName.includes('ejemplo') && <p className="mt-1 text-amber-700 dark:text-amber-300">Ojo: parece que todavía tenés los datos de ejemplo. Si no los querés en la hoja, borralos primero en Almacenamiento → Borrar todos los datos.</p>}
            <button className="btn-primary mt-3" onClick={() => connect('merge')}>Conectar y subir mis datos</button>
          </> : <>
            <p className="mt-1">La hoja ya tiene datos ({ping.counts.products ?? 0} productos, {ping.counts.customers ?? 0} clientes, {ping.counts.sales ?? 0} ventas). ¿Qué hacemos con los de este dispositivo?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn-primary" onClick={() => setConfirmReplace(true)}>Usar solo los datos de la hoja</button>
              <button className="btn-outline" onClick={() => connect('merge')}>Combinar ambos</button>
            </div>
            <p className="mt-2 text-xs">Usá “solo los datos de la hoja” en tu segundo dispositivo (por ejemplo el celular, después de conectar la PC).</p>
          </>}
        </div>
      )}
      <Confirm open={confirmReplace} onClose={() => setConfirmReplace(false)} confirmLabel="Usar la hoja" title="Reemplazar los datos de este dispositivo"
        message="Se borran los datos guardados en este dispositivo y se descargan los de la hoja. Lo que no esté en la hoja se pierde." onConfirm={() => connect('useSheet')} />
    </div>
  )
}
