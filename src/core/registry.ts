import type { ComponentType, ReactElement } from 'react'
import type { LucideIcon } from 'lucide-react'

/**
 * Definición de un módulo. Para agregar una sección nueva:
 *  1. Crear modules/<nombre>/index.ts que exporte un AppModule
 *  2. Sumarlo a la lista en src/modules/index.ts
 * El menú y las rutas se generan solos.
 */
export interface AppModule {
  id: string
  label: string
  icon: LucideIcon
  /** ruta principal del menú */
  path: string
  routes: { path: string; element: ReactElement | ComponentType }[]
  /** orden en el menú; sin nav no aparece en el menú */
  nav?: { order: number; mobile?: boolean }
}
