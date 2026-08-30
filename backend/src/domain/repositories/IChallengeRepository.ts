import { Challenge, ChallengeStatus } from '../entities/Challenge'

export interface FindChallengesFilter {
  userId: string | null
  status?: ChallengeStatus
  category?: string
}

export interface IChallengeRepository {
  findById(id: string, userId: string | null): Promise<Challenge | null>
  findAll(filter: FindChallengesFilter): Promise<Challenge[]>
  save(challenge: Challenge): Promise<Challenge>
  update(challenge: Challenge): Promise<Challenge>
  delete(id: string, userId: string | null): Promise<void>
  /** LGPD Art. 18, VI — apaga todos os desafios do titular. */
  deleteAllByUser(userId: string | null): Promise<number>
  existsById(id: string, userId: string | null): Promise<boolean>
}
