import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useStore } from '@/core/store'
import { setRemoteFileLoader, base64ToBlob } from '@/core/files'
import { callScript } from './client'
import { runSync, pendingCount } from './engine'

export type SyncStatus = 'off' | 'idle' | 'syncing' | 'error' | 'offline'
interface Ctx { status: SyncStatus; pending: number; lastSync?: string; error?: string; syncNow: () => Promise<void> }
const SyncCtx = createContext<Ctx>({ status: 'off', pending: 0, syncNow: async () => {} })

const INTERVAL_MS = 30000   // consulta la hoja cada 30 s mientras la app está abierta
const DEBOUNCE_MS = 3000    // espera 3 s después de un cambio local antes de enviarlo

/** Sincroniza en segundo plano con Google Sheets cuando está configurado */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { db, update, applySilently } = useStore()
  const dbRef = useRef(db)
  useEffect(() => { dbRef.current = db }, [db])
  const running = useRef(false)
  const again = useRef(false)
  const [syncing, setSyncing] = useState(false)
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  const cfg = db.sync
  const enabled = !!(cfg?.url && cfg.token)
  const pending = pendingCount(db)

  const syncNow = useCallback(async () => {
    if (!dbRef.current.sync?.url) return
    if (running.current) { again.current = true; return }
    running.current = true; setSyncing(true)
    try { await runSync({ getDb: () => dbRef.current, update, applySilently }) } catch { /* queda en lastError */ }
    finally {
      running.current = false; setSyncing(false)
      if (again.current) { again.current = false; setTimeout(syncNow, 500) }
    }
  }, [update, applySilently])

  // fotos de Drive bajo demanda
  useEffect(() => {
    if (!enabled) { setRemoteFileLoader(null); return }
    setRemoteFileLoader(async att => {
      const c = dbRef.current.sync
      if (!c || !att.driveId) return null
      try { const r = await callScript<{ mime: string; data: string }>(c, 'file', { driveId: att.driveId }, 60000); return base64ToBlob(r.data, r.mime || att.mime) } catch { return null }
    })
    return () => setRemoteFileLoader(null)
  }, [enabled])

  // al abrir, periódicamente, al volver la conexión y al volver a la pestaña
  useEffect(() => {
    if (!enabled) return
    syncNow()
    const tick = setInterval(() => { if (document.visibilityState === 'visible' && navigator.onLine) syncNow() }, INTERVAL_MS)
    const on = () => { setOnline(true); syncNow() }
    const off = () => setOnline(false)
    const vis = () => { if (document.visibilityState === 'visible') syncNow() }
    window.addEventListener('online', on); window.addEventListener('offline', off); document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(tick); window.removeEventListener('online', on); window.removeEventListener('offline', off); document.removeEventListener('visibilitychange', vis) }
  }, [enabled, syncNow])

  // después de cambios locales
  useEffect(() => {
    if (!enabled || !pending) return
    const t = setTimeout(syncNow, DEBOUNCE_MS)
    return () => clearTimeout(t)
  }, [enabled, pending, db, syncNow])

  const status: SyncStatus = !enabled ? 'off' : !online ? 'offline' : syncing ? 'syncing' : cfg?.lastError ? 'error' : 'idle'
  return <SyncCtx.Provider value={{ status, pending, lastSync: cfg?.lastPull, error: cfg?.lastError, syncNow }}>{children}</SyncCtx.Provider>
}

export const useSync = () => useContext(SyncCtx)
