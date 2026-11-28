import type { SyncConfig } from '@/core/domain'

/** Llama al script de Google (Apps Script). Usa text/plain para evitar el bloqueo CORS de Google. */
export async function callScript<T = Record<string, unknown>>(cfg: Pick<SyncConfig, 'url' | 'token'>, action: string, payload: Record<string, unknown> = {}, timeoutMs = 45000): Promise<T> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(cfg.url.trim(), { method: 'POST', body: JSON.stringify({ ...payload, action, token: cfg.token.trim() }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: ctrl.signal, redirect: 'follow' })
    const text = await res.text()
    let data: { ok?: boolean; error?: string }
    try { data = JSON.parse(text) } catch { throw new Error(text.includes('<html') ? 'El link no responde como la app de Google. Revisá que sea el de "Aplicación web" y que el acceso sea "Cualquier persona".' : 'Respuesta inválida del servidor') }
    if (!data.ok) throw new Error(data.error || 'Error desconocido')
    return data as T
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new Error('La conexión tardó demasiado')
    if (e instanceof TypeError) throw new Error('Sin conexión o link incorrecto')
    throw e
  } finally { clearTimeout(t) }
}

export const isScriptUrl = (u: string) => /^https:\/\/script\.google(usercontent)?\.com\/.+/.test(u.trim())
