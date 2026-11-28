import { useStore } from '@/core/store'
import type { Settings } from '@/core/domain'
import { updateSettings } from './actions'

export function useSettings() {
  const { db, update } = useStore()
  return { settings: db.settings, update: (p: Partial<Settings>) => update(updateSettings(p)) }
}

export { default as BackupReminder } from './components/BackupReminder'
