import type { DB } from '@/core/domain'
import { isValidDB } from '@/core/db'

export function downloadBackup(db: DB) {
  const { sync: _omit, ...data } = db // la clave de sincronización no va en el respaldo
  void _omit
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `bodega-respaldo-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export async function readBackup(file: File): Promise<DB> {
  const data = JSON.parse(await file.text())
  if (!isValidDB(data)) throw new Error('El archivo no es un respaldo válido de Bodega ERP')
  return data
}

/** Pide al navegador que no borre los datos automáticamente por falta de espacio */
export async function requestPersistence(): Promise<boolean> {
  try { return (await navigator.storage?.persist?.()) ?? false } catch { return false }
}
export async function storageInfo() {
  try {
    const [est, persisted] = await Promise.all([navigator.storage?.estimate?.(), navigator.storage?.persisted?.()])
    return { usage: est?.usage ?? 0, quota: est?.quota ?? 0, persisted: !!persisted }
  } catch { return null }
}
