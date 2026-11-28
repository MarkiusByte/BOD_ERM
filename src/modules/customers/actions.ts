import type { Mutation } from '@/core/db'
import type { Customer, Payment } from '@/core/domain'
import { uid } from '@/core/format'

export type CustomerInput = Omit<Customer, 'id' | 'createdAt'> & { id?: string }

export const saveCustomer = (c: Customer): Mutation => d => ({ ...d, customers: d.customers.some(x => x.id === c.id) ? d.customers.map(x => x.id === c.id ? c : x) : [...d.customers, c] })
export const toCustomer = (c: CustomerInput, existing?: Customer): Customer => existing ? { ...existing, ...c, id: existing.id } : { ...c, id: uid(), createdAt: new Date().toISOString() }
/** Las ventas del cliente se conservan, pero sin cliente asignado */
export const deleteCustomer = (id: string): Mutation => d => ({ ...d, customers: d.customers.filter(c => c.id !== id), payments: d.payments.filter(p => p.customerId !== id), sales: d.sales.map(s => s.customerId === id ? { ...s, customerId: undefined } : s) })
export const addPayment = (p: Omit<Payment, 'id'>): Mutation => d => ({ ...d, payments: [...d.payments, { ...p, id: uid() }] })
export const deletePayment = (id: string): Mutation => d => ({ ...d, payments: d.payments.filter(p => p.id !== id) })
