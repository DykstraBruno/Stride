import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'

export class DeleteChallenge {
  constructor(private readonly challengeRepository: IChallengeRepository) {}

  async execute(id: string): Promise<void> {
    const exists = await this.challengeRepository.existsById(id)
    if (!exists) {
      throw new Error('Challenge not found')
    }
    await this.challengeRepository.delete(id)
  }
}
