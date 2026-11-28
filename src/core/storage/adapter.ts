import type { DB } from '../domain'

/**
 * Contrato de almacenamiento. La app solo habla con esta interfaz.
 * Para pasar a un servidor (Supabase, API propia, etc.) basta con crear
 * otro adaptador que implemente estos métodos y pasarlo a <StoreProvider>.
 */
export interface StorageAdapter {
  load(): DB | null
  save(db: DB): void
  /** Notifica cambios hechos desde otro lugar (otra pestaña, servidor). Devuelve la función para desuscribirse. */
  subscribe?(cb: (db: DB) => void): () => void
}
