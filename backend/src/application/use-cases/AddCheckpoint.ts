import { Challenge } from '../../domain/entities/Challenge'
import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'

export class AddCheckpoint {
  constructor(private readonly challengeRepository: IChallengeRepository) {}

  /** `date` is the user's local day; defaults to server now if omitted. */
  async execute(id: string, date?: Date): Promise<Challenge> {
    const challenge = await this.challengeRepository.findById(id)
    if (!challenge) {
      throw new Error('Challenge not found')
    }
    challenge.addCheckpoint(date)
    return this.challengeRepository.update(challenge)
  }
}
