import type { CollectionName, DB, Deletion, Synced } from '@/core/domain'
import type { Mutation } from '@/core/db'
import { changedSince, mergeRemote } from '@/core/changes'
import { blobToBase64, localFiles } from '@/core/files'
import { callScript } from './client'

type Rec = Synced & { id: string }
interface SyncResponse { serverTime: string; records: Partial<Record<CollectionName, Rec[]>>; deletions: Deletion[] }

export interface EngineDeps { getDb: () => DB; update: (m: Mutation) => void; applySilently: (m: Mutation) => void }

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

/** Adjuntos que todavía no se subieron a Drive */
export const pendingAttachments = (db: DB) => db.restocks.flatMap(r => r.attachments.filter(a => !a.driveId).map(a => ({ restockId: r.id, att: a })))

export const pendingCount = (db: DB) => db.sync?.url ? changedSince(db, db.sync.lastPush).count + pendingAttachments(db).length : 0

/**
 * Un ciclo de sincronización:
 * 1) sube fotos pendientes a Drive, 2) envía cambios locales, 3) trae cambios de la hoja.
 */
export async function runSync({ getDb, update, applySilently }: EngineDeps) {
  const cfg = getDb().sync
  if (!cfg?.url || !cfg.token) return
  try {
    // 1. fotos
    const pend = pendingAttachments(getDb())
    for (const { restockId, att } of pend) {
      const blob = await localFiles.get(att.id).catch(() => undefined)
      if (!blob) continue
      const up = await callScript<{ driveId: string; url: string }>(cfg, 'upload', { name: att.name, mime: att.mime, data: await blobToBase64(blob) }, 120000)
      update(d => ({ ...d, restocks: d.restocks.map(r => r.id === restockId ? { ...r, attachments: r.attachments.map(a => a.id === att.id ? { ...a, driveId: up.driveId, driveUrl: up.url } : a) } : r) }))
    }
    if (pend.length) await wait(150) // deja que React aplique el cambio

    // 2 y 3. datos
    const db = getDb()
    const pushStart = new Date().toISOString()
    const ch = changedSince(db, cfg.lastPush)
    const res = await callScript<SyncResponse>(cfg, 'sync', { since: cfg.lastPull, records: ch.records, deletions: ch.deletions })
    applySilently(d => {
      const merged = mergeRemote(d, res.records ?? {}, res.deletions ?? [])
      const cutoff = new Date(Date.now() - 30 * 86400000).toISOString()
      return { ...merged, deletions: merged.deletions.filter(x => x.at > cutoff || x.at > pushStart), sync: d.sync && { ...d.sync, lastPull: res.serverTime, lastPush: pushStart, lastError: undefined } }
    })
    return { pushed: ch.count, pulled: Object.values(res.records ?? {}).reduce((a, l) => a + (l?.length ?? 0), 0) }
  } catch (e) {
    const msg = (e as Error).message
    applySilently(d => ({ ...d, sync: d.sync && { ...d.sync, lastError: msg } }))
    throw e
  }
}
