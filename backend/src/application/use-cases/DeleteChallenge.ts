import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'

export class DeleteChallenge {
  constructor(private readonly challengeRepository: IChallengeRepository) {}

  async execute(id: string, userId: string | null): Promise<void> {
    const exists = await this.challengeRepository.existsById(id, userId)
    if (!exists) {
      throw new Error('Challenge not found')
    }
    await this.challengeRepository.delete(id, userId)
  }
}
