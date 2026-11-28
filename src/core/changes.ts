import { COLLECTIONS, type CollectionName, type DB, type Deletion, type Synced } from './domain'

type Rec = Synced & { id: string }
const coll = (db: DB, c: CollectionName) => db[c] as Rec[]

/**
 * Detecta qué registros cambió una mutación (por referencia, ya que las mutaciones
 * son inmutables) y les pone `updatedAt`. Los registros que desaparecen quedan
 * anotados en `deletions`. Así ningún módulo tiene que ocuparse de la sincronización.
 */
export function stampChanges(prev: DB, next: DB, now = new Date().toISOString()): DB {
  if (prev === next) return next
  let out = next
  const deletions: Deletion[] = []
  for (const c of COLLECTIONS) {
    const before = coll(prev, c), after = coll(next, c)
    if (before === after) continue
    const prevById = new Map(before.map(r => [r.id, r]))
    let changed = false
    const stamped = after.map(r => {
      if (prevById.get(r.id) === r) return r
      changed = true
      return { ...r, updatedAt: now }
    })
    const nextIds = new Set(after.map(r => r.id))
    for (const r of before) if (!nextIds.has(r.id)) deletions.push({ collection: c, id: r.id, at: now })
    if (changed) out = { ...out, [c]: stamped }
  }
  if (deletions.length) out = { ...out, deletions: [...out.deletions, ...deletions] }
  return out
}

/** Registros modificados desde una fecha (para enviar al servidor) */
export function changedSince(db: DB, since?: string) {
  const records: Partial<Record<CollectionName, Rec[]>> = {}
  for (const c of COLLECTIONS) {
    const list = coll(db, c).filter(r => !since || (r.updatedAt ?? '') > since)
    if (list.length) records[c] = list
  }
  const deletions = db.deletions.filter(d => !since || d.at > since)
  return { records, deletions, count: Object.values(records).reduce((a, l) => a + l!.length, 0) + deletions.length }
}

/** Aplica datos que vienen del servidor: gana la versión más nueva */
export function mergeRemote(db: DB, records: Partial<Record<CollectionName, Rec[]>>, deletions: Deletion[]): DB {
  let out = db
  const deleted = new Map(db.deletions.map(d => [`${d.collection}:${d.id}`, d.at]))
  for (const d of deletions) deleted.set(`${d.collection}:${d.id}`, d.at)
  for (const c of COLLECTIONS) {
    const incoming = records[c] ?? []
    const dels = deletions.filter(d => d.collection === c)
    if (!incoming.length && !dels.length) continue
    const map = new Map(coll(out, c).map(r => [r.id, r]))
    for (const r of incoming) {
      const local = map.get(r.id)
      const delAt = deleted.get(`${c}:${r.id}`)
      if (delAt && delAt >= (r.updatedAt ?? '')) continue
      if (!local || (r.updatedAt ?? '') >= (local.updatedAt ?? '')) map.set(r.id, r)
    }
    for (const d of dels) { const local = map.get(d.id); if (local && (local.updatedAt ?? '') <= d.at) map.delete(d.id) }
    out = { ...out, [c]: [...map.values()] }
  }
  const known = new Set(out.deletions.map(d => `${d.collection}:${d.id}`))
  const newDels = deletions.filter(d => !known.has(`${d.collection}:${d.id}`))
  return newDels.length ? { ...out, deletions: [...out.deletions, ...newDels] } : out
}
