import type { Mutation } from '@/core/db'
import type { OtherIncome } from '@/core/domain'
import { uid } from '@/core/format'

export const addIncome = (i: Omit<OtherIncome, 'id'>): Mutation => d => ({ ...d, incomes: [...d.incomes, { ...i, id: uid() }] })
export const deleteIncome = (id: string): Mutation => d => ({ ...d, incomes: d.incomes.filter(i => i.id !== id) })
