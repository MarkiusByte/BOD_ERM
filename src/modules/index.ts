import type { AppModule } from '@/core/registry'
import dashboard from './dashboard'
import sales from './sales'
import products from './products'
import inventory from './inventory'
import customers from './customers'
import income from './income'
import restock from './restock'
import settings from './settings'

/**
 * Módulos activos de la app. Para agregar uno nuevo (ej. "proveedores" o "gastos"),
 * creá su carpeta con un index.ts y sumalo acá. Para desactivar uno, sacalo de la lista.
 */
export const modules: AppModule[] = [dashboard, sales, products, inventory, restock, customers, income, settings]

export const navItems = modules.filter(m => m.nav).sort((a, b) => a.nav!.order - b.nav!.order)
export const mobileNavItems = navItems.filter(m => m.nav!.mobile).slice(0, 5)
