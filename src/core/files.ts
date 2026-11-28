/**
 * Almacén de archivos (fotos de facturas) en IndexedDB del navegador.
 * Si hay sincronización, el módulo sync registra un "cargador remoto" para traer
 * desde Google Drive los archivos que no estén en este dispositivo.
 */
import type { Attachment } from './domain'

const DB_NAME = 'bodega-erp-files', STORE = 'files'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1)
    r.onupgradeneeded = () => r.result.createObjectStore(STORE)
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((res, rej) => { const r = fn(db.transaction(STORE, mode).objectStore(STORE)); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
}

export const localFiles = {
  put: (id: string, blob: Blob) => tx('readwrite', s => s.put(blob, id)),
  get: (id: string) => tx<Blob | undefined>('readonly', s => s.get(id)),
  remove: (id: string) => tx('readwrite', s => s.delete(id)),
}

type RemoteLoader = (att: Attachment) => Promise<Blob | null>
let remoteLoader: RemoteLoader | null = null
export const setRemoteFileLoader = (fn: RemoteLoader | null) => { remoteLoader = fn }

/** Devuelve el archivo: primero del dispositivo, si no, de Drive (y lo guarda en caché) */
export async function loadAttachment(att: Attachment): Promise<Blob | null> {
  try { const b = await localFiles.get(att.id); if (b) return b } catch { /* sin IndexedDB */ }
  if (att.driveId && remoteLoader) {
    const b = await remoteLoader(att)
    if (b) { try { await localFiles.put(att.id, b) } catch { /* */ } }
    return b
  }
  return null
}

/** Achica una foto (máx. 1600 px, JPEG) para ahorrar espacio y datos */
export async function compressImage(file: File, max = 1600, quality = 0.72): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  try {
    const bmp = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale)
    canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(r => canvas.toBlob(r, 'image/jpeg', quality))
    return blob && blob.size < file.size ? blob : file
  } catch { return file }
}

export const blobToBase64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] ?? ''); r.onerror = () => rej(r.error); r.readAsDataURL(b) })
export const base64ToBlob = (b64: string, mime: string) => { const bin = atob(b64); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return new Blob([arr], { type: mime }) }
