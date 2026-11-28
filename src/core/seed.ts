import type { DB, Product, Customer, StockMovement, Sale, Payment } from './domain'
import { uid } from './format'

/** Datos de ejemplo para probar el sistema. Se pueden borrar desde Ajustes. */
export function seedDB(): DB {
  const now = Date.now()
  const day = 86400000
  const iso = (daysAgo: number, h = 10) => { const d = new Date(now - daysAgo * day); d.setHours(h, Math.floor(Math.random() * 60)); return d.toISOString() }

  const raw: [string, string, string, string, number, number, number, number][] = [
    ['A001', 'Arroz 1 kg', 'Almacén', 'unidad', 6500, 8500, 10, 60],
    ['A002', 'Fideo tallarín 500 g', 'Almacén', 'unidad', 4200, 5500, 10, 45],
    ['A003', 'Aceite de girasol 900 ml', 'Almacén', 'unidad', 13000, 16500, 6, 24],
    ['A004', 'Azúcar 1 kg', 'Almacén', 'unidad', 5800, 7500, 10, 8],
    ['A005', 'Yerba mate 500 g', 'Almacén', 'unidad', 14000, 18000, 8, 30],
    ['B001', 'Gaseosa cola 2 L', 'Bebidas', 'unidad', 9000, 12000, 12, 36],
    ['B002', 'Agua mineral 2 L', 'Bebidas', 'unidad', 4500, 6500, 12, 48],
    ['B003', 'Cerveza lata 473 ml', 'Bebidas', 'unidad', 6000, 8000, 24, 5],
    ['L001', 'Leche entera 1 L', 'Lácteos', 'unidad', 6200, 7800, 12, 30],
    ['L002', 'Queso Paraguay', 'Lácteos', 'kg', 32000, 42000, 3, 12],
    ['H001', 'Jabón en polvo 800 g', 'Limpieza', 'unidad', 15000, 19500, 5, 14],
    ['H002', 'Lavandina 1 L', 'Limpieza', 'unidad', 5000, 7000, 6, 20],
  ]
  const products: Product[] = raw.map(([code, name, category, unit, cost, price, minStock]) => ({ id: uid(), code, name, category, unit, cost, price, minStock, active: true, createdAt: iso(40) }))
  const movements: StockMovement[] = products.map(p => ({ id: uid(), date: iso(40), productId: p.id, type: 'entrada', qty: 0, unitCost: p.cost, reason: 'Stock inicial' }))

  const customers: Customer[] = [
    ['María González', '3.456.789', '0981 123 456', 'Barrio San Vicente'],
    ['Juan Benítez', '4.567.890', '0972 222 333', 'Calle Palma 123'],
    ['Despensa Don Pedro', '80012345-6', '0985 555 777', 'Av. España 1500'],
    ['Ana Martínez', '2.345.678', '0991 444 888', ''],
  ].map(([name, doc, phone, address]) => ({ id: uid(), name, doc, phone, address, notes: '', createdAt: iso(40) }))

  const sales: Sale[] = []
  const methods = ['efectivo', 'efectivo', 'efectivo', 'transferencia', 'tarjeta', 'credito'] as const
  let n = 0
  for (let d = 29; d >= 0; d--) {
    const count = 2 + Math.floor(Math.random() * 4)
    for (let k = 0; k < count; k++) {
      const items = Array.from({ length: 1 + Math.floor(Math.random() * 3) }, () => {
        const p = products[Math.floor(Math.random() * products.length)]
        return { productId: p.id, name: p.name, qty: 1 + Math.floor(Math.random() * 2), price: p.price }
      })
      const method = methods[Math.floor(Math.random() * methods.length)]
      const total = items.reduce((a, i) => a + i.qty * i.price, 0)
      const date = iso(d, 8 + Math.floor(Math.random() * 11))
      const sale: Sale = { id: uid(), number: ++n, date, items, discount: 0, total, method, note: '', customerId: method === 'credito' ? customers[Math.floor(Math.random() * 3)].id : undefined }
      sales.push(sale)
      for (const i of items) movements.push({ id: uid(), date, productId: i.productId, type: 'salida', qty: -i.qty, reason: `Venta #${sale.number}`, saleId: sale.id })
    }
  }
  // stock inicial = stock final deseado + lo vendido, para que nada quede negativo
  for (const [i, p] of products.entries()) {
    const sold = movements.filter(m => m.productId === p.id && m.qty < 0).reduce((a, m) => a - m.qty, 0)
    movements[i].qty = raw[i][7] + sold
  }
  const payments: Payment[] = [
    { id: uid(), date: iso(12), customerId: customers[0].id, amount: 50000, method: 'efectivo', note: 'Entrega parcial' },
    { id: uid(), date: iso(5), customerId: customers[2].id, amount: 100000, method: 'transferencia', note: '' },
  ]
  return {
    version: 1,
    settings: { businessName: 'Bodega (datos de ejemplo)' },
    products, customers, movements, sales, payments,
    charges: [{ id: uid(), date: iso(35), customerId: customers[3].id, amount: 85000, concept: 'Deuda anterior (cuaderno)' }],
    restocks: [],
    deletions: [],
    incomes: [{ id: uid(), date: iso(15), concept: 'Alquiler de heladera publicitaria', amount: 150000, method: 'transferencia' }],
  }
}
