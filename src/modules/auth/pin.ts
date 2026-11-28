/**
 * PIN local. Importante: protege el acceso a la pantalla, pero los datos
 * siguen guardados sin cifrar en el navegador. Con un backend, esto se
 * reemplaza por un login real (ver core/storage/adapter.ts).
 */
export async function hashPin(pin: string, salt: string) {
  const data = new TextEncoder().encode(`${salt}:${pin}`)
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data)
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
  }
  // respaldo si el navegador no expone crypto.subtle (ej. http sin https)
  let h = 5381; for (const b of data) h = ((h << 5) + h + b) | 0
  return 'djb2-' + (h >>> 0).toString(16)
}
export const newSalt = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

const SESSION_KEY = 'bodega-erp:unlocked'
const SKIP_KEY = 'bodega-erp:pin-skip'
export const session = {
  isUnlocked: () => { try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false } },
  unlock: () => { try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* */ } },
  lock: () => { try { sessionStorage.removeItem(SESSION_KEY) } catch { /* */ } },
  skipped: () => { try { return localStorage.getItem(SKIP_KEY) === '1' } catch { return false } },
  skip: () => { try { localStorage.setItem(SKIP_KEY, '1') } catch { /* */ } },
}
