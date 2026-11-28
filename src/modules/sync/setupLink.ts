/** Codifica link + clave para pasarlos a otro dispositivo en un QR o link */
export const clean = (s: string) => s.replace(/\s+/g, '')
export function encodeSetup(url: string, token: string) {
  return btoa(JSON.stringify({ u: clean(url), t: clean(token) })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
export function decodeSetup(code: string): { url: string; token: string } | null {
  try {
    const b64 = code.replace(/-/g, '+').replace(/_/g, '/')
    const o = JSON.parse(atob(b64 + '='.repeat((4 - b64.length % 4) % 4)))
    return o.u && o.t ? { url: String(o.u), token: String(o.t) } : null
  } catch { return null }
}
