import type { Sale } from '@/core/domain'
import { money, num, dateTime, methodLabel } from '@/core/format'

export function receiptText(sale: Sale, business: string, customerName?: string, balance?: number) {
  const lines = [
    `*${business}*`, `Comprobante de venta #${sale.number}`, dateTime(sale.date), customerName ? `Cliente: ${customerName}` : '', '',
    ...sale.items.map(i => `${num(i.qty)} x ${i.name}  ${money(i.qty * i.price)}`), '',
    sale.discount ? `Descuento: -${money(sale.discount)}` : '',
    `*Total: ${money(sale.total)}*`, `Pago: ${methodLabel[sale.method]}`,
    balance !== undefined && sale.method === 'credito' ? `Saldo pendiente en cuenta: ${money(balance)}` : '',
    '', 'Gracias por su compra.',
  ]
  return lines.filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n')
}

/** Link de WhatsApp; convierte 0981... al formato internacional de Paraguay (595) */
export function waLink(phone: string | undefined, text: string) {
  let p = (phone ?? '').replace(/\D/g, '')
  if (p.startsWith('0')) p = '595' + p.slice(1)
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`
}

export function printText(title: string, body: string) {
  const w = window.open('', '_blank', 'width=380,height=600')
  if (!w) return
  const esc = body.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]!)).replace(/\*/g, '')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:ui-monospace,monospace;font-size:12px;max-width:300px;margin:12px auto;white-space:pre-wrap}</style></head><body>${esc}</body></html>`)
  w.document.close(); w.focus(); w.print()
}
