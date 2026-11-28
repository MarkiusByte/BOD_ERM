import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { DB } from './domain'
import { normalizeDB, type Mutation } from './db'
import { stampChanges } from './changes'
import type { StorageAdapter } from './storage/adapter'

/**
 * Estado global mínimo: la base de datos y una forma de modificarla.
 * La lógica de negocio vive en cada módulo (modules/<x>/actions.ts) como mutaciones puras.
 */
interface StoreCtx {
  db: DB
  /** aplica un cambio del usuario (queda marcado para sincronizar) */
  update: (m: Mutation) => void
  /** aplica un cambio que no debe marcarse (datos que llegan del servidor, estado de sync) */
  applySilently: (m: Mutation) => void
  replace: (db: DB) => void
  storageError: string | null
}
const Ctx = createContext<StoreCtx | null>(null)

export function StoreProvider({ adapter, initial, children }: { adapter: StorageAdapter; initial: () => DB; children: ReactNode }) {
  const [db, setDb] = useState<DB>(() => { const d = adapter.load(); return d ? normalizeDB(d) : initial() })
  const [storageError, setStorageError] = useState<string | null>(null)
  const fromRemote = useRef(false)

  useEffect(() => {
    if (fromRemote.current) { fromRemote.current = false; return }
    try { adapter.save(db); setStorageError(null) }
    catch { setStorageError('No se pudo guardar: el almacenamiento del navegador está lleno. Exportá un respaldo desde Ajustes.') }
  }, [db, adapter])

  useEffect(() => adapter.subscribe?.(next => { fromRemote.current = true; setDb(normalizeDB(next)) }), [adapter])

  const update = useCallback((m: Mutation) => setDb(prev => stampChanges(prev, m(prev))), [])
  const applySilently = useCallback((m: Mutation) => setDb(m), [])
  const replace = useCallback((next: DB) => setDb(normalizeDB(next)), [])
  return <Ctx.Provider value={{ db, update, applySilently, replace, storageError }}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore fuera de StoreProvider')
  return s
}
export const useDB = () => useStore().db
