export type ID = string

export interface Product {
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

export interface Customer {
  id: ID
  name: string
  doc: string // CI o RUC
  phone: string
  address: string
  notes: string
  createdAt: string
}

export type MovementType = 'entrada' | 'salida' | 'ajuste'

export interface StockMovement {
  id: ID
  date: string
  productId: ID
  type: MovementType
  qty: number // positivo para entrada, negativo para salida/ajuste negativo
  unitCost?: number
  reason: string
  saleId?: ID
}

export type PaymentMethod = 'efectivo' | 'transferencia' | 'tarjeta' | 'credito'

export interface SaleItem {
  productId: ID
  name: string
  qty: number
  price: number
}

export interface Sale {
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
export interface Payment {
  id: ID
  date: string
  customerId: ID
  amount: number
  method: Exclude<PaymentMethod, 'credito'>
  note: string
}

/** Otros ingresos que no son ventas (ej. alquiler, servicios) */
export interface OtherIncome {
  id: ID
  date: string
  concept: string
  amount: number
  method: Exclude<PaymentMethod, 'credito'>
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
}
