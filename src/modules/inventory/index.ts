import { ArrowLeftRight } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import InventoryPage from './pages/InventoryPage'

export default { id: 'inventory', label: 'Inventario', icon: ArrowLeftRight, path: '/inventario', routes: [{ path: '/inventario', element: InventoryPage }], nav: { order: 30 } } satisfies AppModule
