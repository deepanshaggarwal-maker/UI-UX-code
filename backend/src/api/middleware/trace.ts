import { Request, Response, NextFunction } from 'express'
import { randomUUID } from 'crypto'
import { logger } from '@/utils/logger'

export function traceMiddleware(req: Request, res: Response, next: NextFunction): void {
  const traceId = req.headers['x-trace-id'] as string || randomUUID()
  
  // Attach to request for downstream use
  ;(req as any).traceId = traceId
  
  // Add to response headers
  res.setHeader('X-Trace-Id', traceId)
  
  // Log request
  logger.info('Incoming request', {
    traceId,
    method: req.method,
    path: req.path,
    query: req.query,
  })
  
  next()
}
