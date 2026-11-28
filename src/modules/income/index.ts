import { Wallet } from 'lucide-react'
import type { AppModule } from '@/core/registry'
import IncomePage from './pages/IncomePage'

export default { id: 'income', label: 'Ingresos', icon: Wallet, path: '/ingresos', routes: [{ path: '/ingresos', element: IncomePage }], nav: { order: 50, mobile: true } } satisfies AppModule
