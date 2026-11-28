import { ShoppingCart } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import SalesPage from './pages/SalesPage'
import NewSalePage from './pages/NewSalePage'

export default { id: 'sales', label: 'Ventas', icon: ShoppingCart, path: '/ventas', routes: [{ path: '/ventas', element: SalesPage }, { path: '/ventas/nueva', element: NewSalePage }], nav: { order: 10, mobile: true } } satisfies AppModule
