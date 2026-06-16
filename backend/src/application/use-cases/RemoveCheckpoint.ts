import { Challenge } from '../../domain/entities/Challenge'
import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'

export class RemoveCheckpoint {
  constructor(private readonly challengeRepository: IChallengeRepository) {}

  async execute(id: string, date?: Date): Promise<Challenge> {
    const challenge = await this.challengeRepository.findById(id)
    if (!challenge) {
      throw new Error('Challenge not found')
    }
    challenge.removeCheckpoint(date)
    return this.challengeRepository.update(challenge)
  }
}
