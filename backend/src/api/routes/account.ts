import { Router, Request, Response } from 'express'
import { ITaskRepository } from '../../domain/repositories/ITaskRepository'
import { IChallengeRepository } from '../../domain/repositories/IChallengeRepository'

/**
 * Direitos do titular (LGPD) sobre os dados guardados no Neon.
 * A conta em si (auth.users/profiles) é apagada via RPC no Supabase.
 */
export function createAccountRouter(
  taskRepository: ITaskRepository,
  challengeRepository: IChallengeRepository,
): Router {
  const router = Router()

  // DELETE /account/data — Art. 18, VI: elimina todos os dados do titular
  router.delete('/data', async (req: Request, res: Response) => {
    const userId = req.user!.id
    // Modo local: dono null abrange todos os registros sem dono — não apaga em massa.
    if (userId === null) {
      return res.status(403).json({ error: 'Exclusão de dados indisponível no modo local' })
    }
    try {
      const tasks = await taskRepository.deleteAllByUser(userId)
      const challenges = await challengeRepository.deleteAllByUser(userId)
      return res.json({ deleted: { tasks, challenges } })
    } catch {
      return res.status(500).json({ error: 'Internal server error' })
    }
  })

  return router
}
