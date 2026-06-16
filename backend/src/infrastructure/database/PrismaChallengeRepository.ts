import { PrismaClient, Challenge as PrismaChallenge } from '@prisma/client'
import { Challenge, ChallengeStatus, ChallengeCategory } from '../../domain/entities/Challenge'
import { IChallengeRepository, FindChallengesFilter } from '../../domain/repositories/IChallengeRepository'

export class PrismaChallengeRepository implements IChallengeRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<Challenge | null> {
    const record = await this.prisma.challenge.findUnique({ where: { id } })
    return record ? this.toDomain(record) : null
  }

  async findAll(filter?: FindChallengesFilter): Promise<Challenge[]> {
    const records = await this.prisma.challenge.findMany({
      where: {
        ...(filter?.status && { status: filter.status }),
        ...(filter?.category && { category: filter.category }),
      },
      orderBy: { createdAt: 'desc' },
    })
    return records.map(this.toDomain)
  }

  async save(challenge: Challenge): Promise<Challenge> {
    const record = await this.prisma.challenge.create({ data: this.toPrisma(challenge) })
    return this.toDomain(record)
  }

  async update(challenge: Challenge): Promise<Challenge> {
    const record = await this.prisma.challenge.update({
      where: { id: challenge.id },
      data: this.toPrisma(challenge),
    })
    return this.toDomain(record)
  }

  async delete(id: string): Promise<void> {
    await this.prisma.challenge.delete({ where: { id } })
  }

  async existsById(id: string): Promise<boolean> {
    const count = await this.prisma.challenge.count({ where: { id } })
    return count > 0
  }

  private toDomain = (record: PrismaChallenge): Challenge => {
    return new Challenge({
      id: record.id,
      title: record.title,
      description: record.description ?? undefined,
      category: record.category as ChallengeCategory,
      targetDays: record.targetDays,
      startDate: record.startDate,
      checkpoints: JSON.parse(record.checkpoints) as string[],
      status: record.status as ChallengeStatus,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    })
  }

  private toPrisma(challenge: Challenge) {
    return {
      id: challenge.id,
      title: challenge.title,
      description: challenge.description ?? null,
      category: challenge.category,
      targetDays: challenge.targetDays,
      startDate: challenge.startDate,
      checkpoints: JSON.stringify(challenge.checkpoints),
      status: challenge.status,
      createdAt: challenge.createdAt,
      updatedAt: challenge.updatedAt,
    }
  }
}
