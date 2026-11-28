import type { DB } from './domain'

export const DB_VERSION = 1

export function emptyDB(): DB {
  return { version: DB_VERSION, settings: { businessName: 'Mi negocio' }, products: [], customers: [], movements: [], sales: [], payments: [], incomes: [], charges: [], restocks: [], deletions: [] }
}

/** Completa campos faltantes; acá irán las migraciones cuando cambie el esquema */
export function normalizeDB(x: Partial<DB>): DB {
  return { ...emptyDB(), ...x, settings: { ...emptyDB().settings, ...x.settings } }
}

export function isValidDB(x: unknown): x is DB {
  const d = x as DB
  return !!d && typeof d === 'object' && d.version === DB_VERSION && Array.isArray(d.products) && Array.isArray(d.customers) && Array.isArray(d.movements) && Array.isArray(d.sales)
}

/** Una mutación es una función pura que recibe la base y devuelve la nueva */
export type Mutation = (db: DB) => DB
