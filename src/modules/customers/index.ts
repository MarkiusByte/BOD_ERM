import { Users } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import CustomersPage from './pages/CustomersPage'
import CustomerDetailPage from './pages/CustomerDetailPage'

export default { id: 'customers', label: 'Clientes', icon: Users, path: '/clientes', routes: [{ path: '/clientes', element: CustomersPage }, { path: '/clientes/:id', element: CustomerDetailPage }], nav: { order: 40, mobile: true } } satisfies AppModule
