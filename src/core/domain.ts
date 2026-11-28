export type ID = string

/** Campos de sincronización que tiene todo registro */
export interface Synced {
  /** fecha ISO de la última modificación (la pone el store automáticamente) */
  updatedAt?: string
}

export interface Product extends Synced {
  id: ID
  code: string
  name: string
  category: string
  unit: string // unidad, kg, litro, caja...
  cost: number
  price: number
  minStock: number
  active: boolean
  createdAt: string
}

export interface Customer extends Synced {
  id: ID
  name: string
  doc: string // CI o RUC
  phone: string
  address: string
  notes: string
  createdAt: string
}

export type MovementType = 'entrada' | 'salida' | 'ajuste'

export interface StockMovement extends Synced {
  id: ID
  date: string
  productId: ID
  type: MovementType
  qty: number // positivo para entrada, negativo para salida/ajuste negativo
  unitCost?: number
  reason: string
  saleId?: ID
  restockId?: ID
}

export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta' | 'credito'

export interface SaleItem {
  productId: ID
  name: string
  qty: number
  price: number
}

export interface Sale extends Synced {
  id: ID
  number: number
  date: string
  customerId?: ID
  items: SaleItem[]
  discount: number
  total: number
  method: PaymentMethod
  note: string
  voided?: boolean
}

/** Cobro a un cliente: reduce su saldo de cuenta corriente */
export interface Payment extends Synced {
  id: ID
  date: string
  customerId: ID
  amount: number
  method: Exclude<PaymentMethod, 'credito'>
  note: string
}

/** Otros ingresos que no son ventas (ej. alquiler, servicios) */
export interface OtherIncome extends Synced {
  id: ID
  date: string
  concept: string
  amount: number
  method: Exclude<PaymentMethod, 'credito'>
}

/** Cargo manual en la cuenta del cliente: deuda existente, ajuste, etc. */
export interface Charge extends Synced {
  id: ID
  date: string
  customerId: ID
  amount: number
  concept: string
}

/** Archivo adjunto (foto de factura). El contenido vive en IndexedDB y/o Google Drive. */
export interface Attachment {
  id: ID
  name: string
  mime: string
  size: number
  /** id del archivo en Google Drive cuando ya se subió */
  driveId?: string
  driveUrl?: string
}

export interface RestockItem {
  productId: ID
  name: string
  qty: number
  unitCost: number
}

/** Compra / reposición a un proveedor, con su factura */
export interface Restock extends Synced {
  id: ID
  date: string
  supplier: string
  invoiceNumber: string
  items: RestockItem[]
  total: number
  note: string
  attachments: Attachment[]
}

/** Registro de borrado, para que la sincronización elimine en todos lados */
export interface Deletion {
  collection: CollectionName
  id: ID
  at: string
}

export interface SyncConfig {
  url: string
  token: string
  /** hora del servidor de la última sincronización correcta */
  lastPull?: string
  /** hora local del último envío correcto */
  lastPush?: string
  lastError?: string
}

export interface PriceImportConfig {
  /** link de Google Sheets (opcional) */
  url?: string
  sheet?: string
  match: 'code' | 'name'
  columns: { code?: string; name?: string; price?: string; cost?: string; category?: string; unit?: string }
  createMissing: boolean
  lastRun?: string
}

export interface Settings {
  businessName: string
  priceImport?: PriceImportConfig
  /** hash SHA-256 del PIN de acceso (con sal) */
  pinHash?: string
  pinSalt?: string
  /** minutos sin uso antes de bloquear */
  autoLockMinutes?: number
  lastBackup?: string
}

export interface DB {
  version: 1
  settings: Settings
  products: Product[]
  customers: Customer[]
  movements: StockMovement[]
  sales: Sale[]
  payments: Payment[]
  incomes: OtherIncome[]
  charges: Charge[]
  restocks: Restock[]
  deletions: Deletion[]
  /** configuración de sincronización: es propia de cada dispositivo */
  sync?: SyncConfig
}

/** Colecciones de datos que se sincronizan */
export const COLLECTIONS = ['products', 'customers', 'movements', 'sales', 'payments', 'incomes', 'charges', 'restocks'] as const
export type CollectionName = typeof COLLECTIONS[number]
