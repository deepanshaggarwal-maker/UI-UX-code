import express, { Express } from 'express'
import cors from 'cors'
import { env } from '@/utils/env'
import { logger } from '@/utils/logger'
import { errorHandler } from './middleware/errorHandler'
import { traceMiddleware } from './middleware/trace'
import componentRegistryRoutes from './routes/componentRegistry'
import llmConfigRoutes from './routes/llmConfig'
import generateRoutes from './routes/generate'
import templateRoutes from './routes/templates'
import figmaRoutes from './routes/figma'
import dataRoutes from './routes/data'
import designSystemRoutes from './routes/designSystem'
import suggestionsRoutes from './routes/suggestions'
import { seedDatabase } from '../data/db/seed'

export function createServer(): Express {
  const app = express()

  // Middleware
  app.use(cors())
  app.use(express.json({ limit: '10mb' }))
  app.use(traceMiddleware)

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() })
  })

  // Routes
  // Generation routes (threads, streaming)
  app.use('/', generateRoutes)
  
  // API routes  
  app.use('/api/component-registry', componentRegistryRoutes)
  app.use('/api/llm-config', llmConfigRoutes)
  app.use('/api/templates', templateRoutes)
  app.use('/api/figma', figmaRoutes)
  app.use('/api', designSystemRoutes)
  app.use('/api/data', dataRoutes)
  app.use('/api/suggestions', suggestionsRoutes)
  app.use('/api/generate', generateRoutes)

  // Error handling (must be last)
  app.use(errorHandler)

  return app
}

export function startServer(app: Express): void {
  const port = parseInt(env.PORT, 10)
  
  // Seed database on startup (idempotent - only seeds if tables are empty)
  try {
    seedDatabase()
    logger.info('Database seed completed')
  } catch (error) {
    logger.error('Database seed failed', { error })
  }
  
  app.listen(port, () => {
    logger.info(`Server listening on port ${port}`, {
      env: env.NODE_ENV,
      llmProvider: env.LLM_PROVIDER,
      llmModel: env.LLM_MODEL,
    })
  })
}

// Start server if this file is run directly
import { fileURLToPath } from 'url'
import { resolve } from 'path'

const __filename = fileURLToPath(import.meta.url)
if (resolve(__filename) === resolve(process.argv[1])) {
  const app = createServer()
  startServer(app)
}
