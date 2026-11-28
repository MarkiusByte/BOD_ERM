import { Link } from 'react-router-dom'
import { Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react'
import { useSync } from '../SyncProvider'

/** Indicador de sincronización para la barra superior / menú */
export default function SyncBadge({ compact }: { compact?: boolean }) {
  const { status, pending, syncNow } = useSync()
  if (status === 'off') return null
  const map = {
    idle: { icon: <Cloud size={16} />, text: pending ? `${pending} sin enviar` : 'Sincronizado', cls: 'text-emerald-600 dark:text-emerald-400' },
    syncing: { icon: <RefreshCw size={16} className="animate-spin" />, text: 'Sincronizando…', cls: 'text-brand-600 dark:text-brand-400' },
    offline: { icon: <CloudOff size={16} />, text: pending ? `Sin conexión · ${pending} pendientes` : 'Sin conexión', cls: 'text-slate-500' },
    error: { icon: <AlertTriangle size={16} />, text: 'Error al sincronizar', cls: 'text-rose-600' },
  }[status]
  if (status === 'error') return <Link to="/ajustes" className={`flex items-center gap-1.5 text-xs font-medium ${map.cls}`} title="Ver detalle en Ajustes">{map.icon}{!compact && map.text}</Link>
  return (
    <button onClick={() => syncNow()} className={`flex items-center gap-1.5 text-xs font-medium ${map.cls}`} title={`${map.text}. Tocá para sincronizar ahora`}>
      {map.icon}{!compact && map.text}
    </button>
  )
}
