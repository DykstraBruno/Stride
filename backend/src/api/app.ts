import express from 'express'
import cors from 'cors'
import { createTasksRouter } from './routes/tasks'
import { createAIRouter } from './routes/ai'
import { createChallengesRouter } from './routes/challenges'
import { requireAuth } from './middleware/auth'
import { ITaskRepository } from '../domain/repositories/ITaskRepository'
import { IChallengeRepository } from '../domain/repositories/IChallengeRepository'
import { IAIAssistantService } from '../application/services/AIAssistantService'

export function createApp(
  taskRepository: ITaskRepository,
  aiService: IAIAssistantService,
  challengeRepository: IChallengeRepository,
) {
  const app = express()

  app.use(cors())
  app.use(express.json())

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  // Routes
  app.use('/api/tasks', requireAuth, createTasksRouter(taskRepository))
  app.use('/api/challenges', requireAuth, createChallengesRouter(challengeRepository))
  app.use('/api/ai', requireAuth, createAIRouter(aiService, taskRepository))

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' })
  })

  // Error handler
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err.stack)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
