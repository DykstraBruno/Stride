import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { CreateChallenge } from '../../application/use-cases/CreateChallenge'
import { AddCheckpoint } from '../../application/use-cases/AddCheckpoint'
import { RemoveCheckpoint } from '../../application/use-cases/RemoveCheckpoint'
import { DeleteChallenge } from '../../application/use-cases/DeleteChallenge'
import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'
import { createChallengeSchema, checkpointSchema, filterChallengesSchema } from '../schemas/challengeSchemas'

/** Parse a "YYYY-MM-DD" key into a Date at local midnight (no UTC shift). */
function parseDateKey(key?: string): Date | undefined {
  if (!key) return undefined
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function createChallengesRouter(challengeRepository: IChallengeRepository): Router {
  const router = Router()

  // GET /challenges
  router.get('/', async (req: Request, res: Response) => {
    try {
      const query = filterChallengesSchema.parse(req.query)
      const challenges = await challengeRepository.findAll({ ...query, userId: req.user!.id })
      return res.json(challenges.map((c) => c.toPlainObject()))
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors })
      }
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  // GET /challenges/:id
  router.get('/:id', async (req: Request<{ id: string }>, res: Response) => {
    try {
      const challenge = await challengeRepository.findById(req.params.id, req.user!.id)
      if (!challenge) return res.status(404).json({ error: 'Challenge not found' })
      return res.json(challenge.toPlainObject())
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  // POST /challenges
  router.post('/', async (req: Request, res: Response) => {
    try {
      const input = createChallengeSchema.parse(req.body)
      const createChallenge = new CreateChallenge(challengeRepository)
      const challenge = await createChallenge.execute({ ...input, userId: req.user!.id })
      return res.status(201).json(challenge.toPlainObject())
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors })
      }
      if (error instanceof Error) {
        return res.status(400).json({ error: error.message })
      }
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  // POST /challenges/:id/checkpoint
  router.post('/:id/checkpoint', async (req: Request<{ id: string }>, res: Response) => {
    try {
      const { date } = checkpointSchema.parse(req.body ?? {})
      const addCheckpoint = new AddCheckpoint(challengeRepository)
      const challenge = await addCheckpoint.execute(req.params.id, req.user!.id, parseDateKey(date))
      return res.json(challenge.toPlainObject())
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors })
      }
      if (error instanceof Error && error.message.includes('not found')) {
        return res.status(404).json({ error: error.message })
      }
      if (error instanceof Error) {
        return res.status(400).json({ error: error.message })
      }
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  // DELETE /challenges/:id/checkpoint - undo a checkpoint (defaults to today)
  router.delete('/:id/checkpoint', async (req: Request<{ id: string }>, res: Response) => {
    try {
      const { date } = checkpointSchema.parse(req.body ?? {})
      const removeCheckpoint = new RemoveCheckpoint(challengeRepository)
      const challenge = await removeCheckpoint.execute(req.params.id, req.user!.id, parseDateKey(date))
      return res.json(challenge.toPlainObject())
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Validation error', details: error.errors })
      }
      if (error instanceof Error && error.message.includes('not found')) {
        return res.status(404).json({ error: error.message })
      }
      if (error instanceof Error) {
        return res.status(400).json({ error: error.message })
      }
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  // POST /challenges/:id/abandon
  router.post('/:id/abandon', async (req: Request<{ id: string }>, res: Response) => {
    try {
      const challenge = await challengeRepository.findById(req.params.id, req.user!.id)
      if (!challenge) return res.status(404).json({ error: 'Challenge not found' })
      challenge.abandon()
      const updated = await challengeRepository.update(challenge)
      return res.json(updated.toPlainObject())
    } catch (error) {
      if (error instanceof Error) {
        return res.status(400).json({ error: error.message })
      }
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  // DELETE /challenges/:id
  router.delete('/:id', async (req: Request<{ id: string }>, res: Response) => {
    try {
      const deleteChallenge = new DeleteChallenge(challengeRepository)
      await deleteChallenge.execute(req.params.id, req.user!.id)
      return res.status(204).send()
    } catch (error) {
      if (error instanceof Error && error.message.includes('not found')) {
        return res.status(404).json({ error: error.message })
      }
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  return router
}
