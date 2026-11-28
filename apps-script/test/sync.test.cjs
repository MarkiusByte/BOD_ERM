const assert = require('assert'); const { createEnv } = require('./fake-gas.cjs')
const env = createEnv()
// sin configurar
assert.match(env.post({ token: 'x', action: 'ping' }).error, /Configurar/)
env.ctx.setupConnection()
const token = env.props.TOKEN; assert.ok(token)
assert.match(env.post({ token: 'mal', action: 'ping' }).error, /Clave/)
const ping = env.post({ token, action: 'ping' }); assert.equal(ping.ok, true); assert.equal(ping.counts.products, 0)
console.log('hojas:', env.sheets.map(s => s.getName()).join(', '))

const t1 = '2026-11-27T10:00:00.000Z'
const p1 = { id: 'p1', code: 'A001', name: 'Arroz 1 kg', category: 'Almacén', unit: 'unidad', cost: 6500, price: 8500, minStock: 10, active: true, createdAt: t1, updatedAt: t1 }
const c1 = { id: 'c1', name: 'María', doc: '123', phone: '0981', address: '', notes: '', createdAt: t1, updatedAt: t1 }
const mv = { id: 'm1', date: t1, productId: 'p1', type: 'entrada', qty: 20, unitCost: 6500, reason: 'Inicial', updatedAt: t1 }
const sale = { id: 's1', number: 1, date: t1, customerId: 'c1', items: [{ productId: 'p1', name: 'Arroz 1 kg', qty: 2, price: 8500 }], discount: 0, total: 17000, method: 'credito', note: '', updatedAt: t1 }
const mv2 = { id: 'm2', date: t1, productId: 'p1', type: 'salida', qty: -2, reason: 'Venta #1', saleId: 's1', updatedAt: t1 }
const ch = { id: 'ch1', date: t1, customerId: 'c1', amount: 50000, concept: 'Deuda existente', updatedAt: t1 }
let r = env.post({ token, action: 'sync', records: { products: [p1], customers: [c1], movements: [mv, mv2], sales: [sale], charges: [ch] }, deletions: [] })
assert.equal(r.ok, true, r.error)
assert.deepEqual(r.records.products[0], p1)
assert.deepEqual(r.records.sales[0], { ...sale, voided: false })
assert.deepEqual(r.records.movements.find(m => m.id === 'm2'), mv2)
const since1 = r.serverTime
const inv = env.ss.getSheetByName('Inventario')._sh.data; console.log('Inventario:', inv[2])
assert.equal(inv[2][4], 18)
const acc = env.ss.getSheetByName('Cuentas')._sh.data; console.log('Cuentas:', acc[2].slice(0, 5))
assert.equal(acc[2][3], 67000)
const ventas = env.ss.getSheetByName('Ventas')._sh.data; console.log('Ventas fila:', ventas[1].slice(1, 6))

// nada nuevo desde since1
r = env.post({ token, action: 'sync', since: since1, records: {}, deletions: [] })
assert.equal(Object.keys(r.records).length, 0)

// edición manual del precio en la hoja (simula onEdit)
const prod = env.ss.getSheetByName('Productos')
prod.getRange(2, 7).setValue(9000)
env.ctx.onEdit({ range: prod.getRange(2, 7) })
// fila nueva cargada a mano sin id
prod.getRange(3, 2, 1, 7).setValues([['B001', 'Gaseosa 2 L', 'Bebidas', '', 9000, '12.000', 6]])
r = env.post({ token, action: 'sync', since: since1, records: {}, deletions: [] })
assert.equal(r.records.products.length, 2)
assert.equal(r.records.products.find(p => p.id === 'p1').price, 9000)
const g = r.records.products.find(p => p.code === 'B001'); assert.ok(g.id); assert.equal(g.price, 12000); assert.equal(g.active, true); assert.equal(g.unit, 'unidad')
const since2 = r.serverTime

// el cliente manda una versión vieja: no debe pisar
r = env.post({ token, action: 'sync', since: since2, records: { products: [{ ...p1, price: 1, updatedAt: t1 }] }, deletions: [] })
assert.equal(prod._sh.data[1][6], 9000)
// borrado
r = env.post({ token, action: 'sync', since: since2, records: {}, deletions: [{ collection: 'charges', id: 'ch1', at: new Date().toISOString() }] })
assert.equal(env.ss.getSheetByName('Deudas cargadas').getLastRow(), 1)
r = env.post({ token, action: 'sync', since: since2, records: {}, deletions: [] })
assert.equal(r.deletions.length, 1)
// archivos
const up = env.post({ token, action: 'upload', name: 'f.jpg', mime: 'image/jpeg', data: Buffer.from('hola').toString('base64') })
assert.ok(up.driveId)
const f = env.post({ token, action: 'file', driveId: up.driveId }); assert.equal(Buffer.from(f.data, 'base64').toString(), 'hola')
console.log('OK: todas las pruebas de Code.gs pasaron')
