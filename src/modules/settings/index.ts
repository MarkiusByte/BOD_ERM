import { Settings } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import SettingsPage from './pages/SettingsPage'

export default { id: 'settings', label: 'Ajustes', icon: Settings, path: '/ajustes', routes: [{ path: '/ajustes', element: SettingsPage }], nav: { order: 90 } } satisfies AppModule
