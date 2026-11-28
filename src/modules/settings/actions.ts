import type { Mutation } from '@/core/db'
import type { Settings } from '@/core/domain'

export const updateSettings = (patch: Partial<Settings>): Mutation => d => ({ ...d, settings: { ...d.settings, ...patch } })
