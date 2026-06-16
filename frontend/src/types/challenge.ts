import { TaskCategory } from './task'

export type ChallengeStatus = 'active' | 'completed' | 'abandoned'
export type ChallengeCategory = TaskCategory

export interface Challenge {
  id: string
  title: string
  description?: string
  category: ChallengeCategory
  targetDays: number
  startDate: string
  checkpoints: string[] // "YYYY-MM-DD"
  status: ChallengeStatus
  completedDays: number
  currentStreak: number
  bestStreak: number
  streakAlive: boolean
  checkedToday: boolean
  progressPercent: number
  createdAt: string
  updatedAt: string
}

export interface CreateChallengePayload {
  title: string
  description?: string
  category?: ChallengeCategory
  targetDays: number
}

export const CHALLENGE_STATUS_LABEL: Record<ChallengeStatus, string> = {
  active: 'Em andamento',
  completed: 'Concluído',
  abandoned: 'Abandonado',
}
