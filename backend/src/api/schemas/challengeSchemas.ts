import { z } from 'zod'

const categorySchema = z.enum(['work', 'personal', 'health', 'leisure', 'household', 'food', 'hygiene', 'other'])
const statusSchema = z.enum(['active', 'completed', 'abandoned'])
const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')

export const createChallengeSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().optional(),
  category: categorySchema.optional().default('personal'),
  targetDays: z.number().int().min(1).max(365),
  startDate: z.string().datetime().optional().transform((v) => (v ? new Date(v) : undefined)),
})

export const checkpointSchema = z.object({
  // user's local day; server falls back to its own "now" when omitted
  date: dateKeySchema.optional(),
})

export const filterChallengesSchema = z.object({
  status: statusSchema.optional(),
  category: categorySchema.optional(),
})

export type CreateChallengeDTO = z.infer<typeof createChallengeSchema>
export type CheckpointDTO = z.infer<typeof checkpointSchema>
export type FilterChallengesDTO = z.infer<typeof filterChallengesSchema>
