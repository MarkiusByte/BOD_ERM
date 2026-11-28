import { Link } from 'react-router-dom'
import { HardDriveDownload } from 'lucide-react'
import { useSettings } from '../api'

/** Aviso si pasaron más de 7 días sin respaldo */
export default function BackupReminder() {
  const { settings } = useSettings()
  const days = settings.lastBackup ? (Date.now() - new Date(settings.lastBackup).getTime()) / 86400000 : Infinity
  if (days < 7) return null
  return (
    <Link to="/ajustes" className="mb-4 flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 hover:bg-amber-100 dark:bg-amber-500/15 dark:text-amber-200">
      <HardDriveDownload size={18} className="shrink-0" />
      <span>{settings.lastBackup ? `Hace ${Math.floor(days)} días que no hacés un respaldo.` : 'Todavía no hiciste ningún respaldo.'} Los datos están solo en este dispositivo. <b>Hacer respaldo</b></span>
    </Link>
  )
}
