import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useSettings } from '@/modules/settings/api'
import { hashPin, newSalt, session } from '../pin'
import PinPad from './PinPad'

/** Envuelve la app: pide el PIN al abrir y después de un rato sin uso */
export default function PinGate({ children }: { children: ReactNode }) {
  const { settings, update } = useSettings()
  const [unlocked, setUnlocked] = useState(session.isUnlocked())
  const [error, setError] = useState('')
  const [setup, setSetup] = useState<{ step: 1 | 2; first?: string } | null>(!settings.pinHash && !session.skipped() ? { step: 1 } : null)

  // bloqueo por inactividad
  const minutes = settings.autoLockMinutes ?? 10
  useEffect(() => {
    if (!settings.pinHash || !unlocked || !minutes) return
    let t: ReturnType<typeof setTimeout>
    const reset = () => { clearTimeout(t); t = setTimeout(() => { session.lock(); setUnlocked(false) }, minutes * 60000) }
    const evs = ['pointerdown', 'keydown', 'scroll'] as const
    evs.forEach(e => window.addEventListener(e, reset, { passive: true })); reset()
    return () => { clearTimeout(t); evs.forEach(e => window.removeEventListener(e, reset)) }
  }, [settings.pinHash, unlocked, minutes])

  const check = useCallback(async (pin: string) => {
    if (await hashPin(pin, settings.pinSalt ?? '') === settings.pinHash) { session.unlock(); setUnlocked(true); setError('') }
    else setError('PIN incorrecto')
  }, [settings.pinHash, settings.pinSalt])

  const create = useCallback(async (pin: string) => {
    if (setup?.step === 1) { setSetup({ step: 2, first: pin }); setError(''); return }
    if (pin !== setup?.first) { setSetup({ step: 1 }); setError('Los PIN no coinciden, probá de nuevo'); return }
    const salt = newSalt()
    update({ pinHash: await hashPin(pin, salt), pinSalt: salt })
    session.unlock(); setUnlocked(true); setSetup(null); setError('')
  }, [setup, update])

  if (setup) return <PinPad key={setup.step} title={setup.step === 1 ? 'Creá tu PIN de acceso' : 'Repetí el PIN'} subtitle="4 dígitos. Se pedirá al abrir el sistema." error={error} onSubmit={create}
    footer={<button className="text-sm text-white/70 underline" onClick={() => { session.skip(); setSetup(null) }}>Ahora no</button>} />
  if (settings.pinHash && !unlocked) return <PinPad title={settings.businessName} subtitle="Ingresá tu PIN" error={error} onSubmit={check} />
  return <>{children}</>
}
