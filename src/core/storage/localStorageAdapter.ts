import type { DB } from '../domain'
import type { StorageAdapter } from './adapter'

export function createLocalStorageAdapter(key = 'bodega-erp:v1'): StorageAdapter {
  return {
    load() {
      try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as DB : null } catch { return null }
    },
    save(db) { localStorage.setItem(key, JSON.stringify(db)) }, // lanza si el espacio se llena
    subscribe(cb) {
      const h = (e: StorageEvent) => { if (e.key === key && e.newValue) cb(JSON.parse(e.newValue)) }
      window.addEventListener('storage', h)
      return () => window.removeEventListener('storage', h)
    },
  }
}
