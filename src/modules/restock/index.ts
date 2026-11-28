import { PackagePlus } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import RestockPage from './pages/RestockPage'

export default { id: 'restock', label: 'Re-stock', icon: PackagePlus, path: '/restock', routes: [{ path: '/restock', element: RestockPage }], nav: { order: 25 } } satisfies AppModule
