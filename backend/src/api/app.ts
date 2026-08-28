import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { createTasksRouter } from './routes/tasks'
import { createAIRouter } from './routes/ai'
import { createChallengesRouter } from './routes/challenges'
import { createAccountRouter } from './routes/account'
import { requireAuth } from './middleware/auth'
import { apiLimiter, aiLimiter } from './middleware/rateLimit'
import { ITaskRepository } from '../domain/repositories/ITaskRepository'
import { IChallengeRepository } from '../domain/repositories/IChallengeRepository'
import { IAIAssistantService } from '../application/services/AIAssistantService'

/** Origens liberadas no CORS (CSV em ALLOWED_ORIGINS), default = dev local. */
function allowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
}

export function createApp(
  taskRepository: ITaskRepository,
  aiService: IAIAssistantService,
  challengeRepository: IChallengeRepository,
) {
  const app = express()

  // Confia no proxy (Render/Neon/etc) para IP correto no rate-limit
  app.set('trust proxy', 1)

  // Cabeçalhos de segurança (CSP/HSTS/no-sniff/frameguard etc.)
  app.use(helmet())

  // CORS restrito a origens conhecidas
  const origins = allowedOrigins()
  app.use(
    cors({
      origin: (origin, cb) => {
        // Permite ferramentas sem Origin (curl/health) e origens da allowlist
        if (!origin || origins.includes(origin)) return cb(null, true)
        return cb(new Error('Origin não permitida pelo CORS'))
      },
      credentials: true,
    }),
  )

  // Body com limite (anti-payload-bomba)
  app.use(express.json({ limit: '100kb' }))

  // Rate limit global
  app.use(apiLimiter)

  // Health check (público)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  // Rotas protegidas — exigem JWT válido do Supabase
  app.use('/api/tasks', requireAuth, createTasksRouter(taskRepository))
  app.use('/api/challenges', requireAuth, createChallengesRouter(challengeRepository))
  app.use('/api/account', requireAuth, createAccountRouter(taskRepository, challengeRepository))
  app.use('/api/ai', requireAuth, aiLimiter, createAIRouter(aiService, taskRepository))

  // 404 handler
  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found' })
  })

  // Error handler — não vaza stack/detalhes ao cliente
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.message === 'Origin não permitida pelo CORS') {
      return res.status(403).json({ error: 'Origem não autorizada' })
    }
    console.error(err.stack)
    res.status(500).json({ error: 'Internal server error' })
  })

  return app
}
