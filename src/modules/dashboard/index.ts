import { LayoutDashboard } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import DashboardPage from './pages/DashboardPage'

export default { id: 'dashboard', label: 'Inicio', icon: LayoutDashboard, path: '/', routes: [{ path: '/', element: DashboardPage }], nav: { order: 0, mobile: true } } satisfies AppModule
