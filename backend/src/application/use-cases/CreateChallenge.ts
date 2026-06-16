import { Challenge, ChallengeCategory } from '../../domain/entities/Challenge'
import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'

export interface CreateChallengeInput {
  title: string
  description?: string
  category?: ChallengeCategory
  targetDays: number
  startDate?: Date
}

export class CreateChallenge {
  constructor(private readonly challengeRepository: IChallengeRepository) {}

  async execute(input: CreateChallengeInput): Promise<Challenge> {
    const challenge = new Challenge({
      title: input.title,
      description: input.description,
      category: input.category,
      targetDays: input.targetDays,
      startDate: input.startDate,
    })
    return this.challengeRepository.save(challenge)
  }
}
