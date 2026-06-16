import { Challenge, ChallengeStatus } from '../entities/Challenge'

export interface FindChallengesFilter {
  status?: ChallengeStatus
  category?: string
}

export interface IChallengeRepository {
  findById(id: string): Promise<Challenge | null>
  findAll(filter?: FindChallengesFilter): Promise<Challenge[]>
  save(challenge: Challenge): Promise<Challenge>
  update(challenge: Challenge): Promise<Challenge>
  delete(id: string): Promise<void>
  existsById(id: string): Promise<boolean>
}
