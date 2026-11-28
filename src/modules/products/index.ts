import { Package } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import ProductsPage from './pages/ProductsPage'

export default { id: 'products', label: 'Productos', icon: Package, path: '/productos', routes: [{ path: '/productos', element: ProductsPage }], nav: { order: 20, mobile: true } } satisfies AppModule
