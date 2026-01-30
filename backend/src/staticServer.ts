/**
 * Simple static file server for compiled components and data APIs
 * Runs on port 3002 alongside LangGraph server (port 2024)
 */
import express from 'express'
import compression from 'compression'
import { join } from 'path'
import { logger } from './utils/logger.js'
import { env } from './utils/env.js'
import dataRoutes from './api/routes/data.js'

const app = express()
const PORT = parseInt(env.STATIC_PORT, 10)

// Middleware
app.use(compression()) // Enable gzip compression for all responses
app.use(express.json())

// CORS for all routes - use environment variable for allowed origins
const allowedOrigins = env.CORS_ALLOWED_ORIGINS 
  ? env.CORS_ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173'] // Default for development

app.use((req, res, next) => {
  const origin = req.headers.origin
  if (origin && allowedOrigins.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin)
  } else if (env.NODE_ENV !== 'production') {
    // Allow all origins in non-production environments
    res.set('Access-Control-Allow-Origin', '*')
  }
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.set('Access-Control-Allow-Headers', 'Content-Type')
  next()
})

// Data API routes
app.use('/api/data', dataRoutes)

// Serve Module Federation remotes
const remotesPath = join(process.cwd(), 'remotes')
logger.info('Starting static file server', { 
  remotesPath, 
  port: PORT 
})

app.use(
  '/remotes',
  express.static(remotesPath, {
    setHeaders: (res, filePath) => {
      res.set('Access-Control-Allow-Origin', '*')
      // Set correct MIME types for Module Federation
      if (filePath.endsWith('.js')) {
        res.set('Content-Type', 'application/javascript; charset=utf-8')
      } else if (filePath.endsWith('.json')) {
        res.set('Content-Type', 'application/json; charset=utf-8')
      }
    },
  })
)

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', serving: 'remotes' })
})

app.listen(PORT, () => {
  logger.info(`Static server running on port ${PORT}`)
})
