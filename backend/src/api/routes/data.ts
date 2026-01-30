import { Router, Request, Response } from 'express'
import { DataQueryRequestSchema } from '../../models/dataQuery'
import { getDataProvider } from '../../utils/dataProviderFactory'
import { logger } from '../../utils/logger'

const router = Router()

/**
 * POST /api/data/query
 * 
 * Query data from backend tables (REAL DATA ONLY - no mocking)
 * 
 * All tables contain real seed data. Use this endpoint to fetch data
 * for generated components. DO NOT mock data in components.
 * 
 * Body:
 * {
 *   tableName: string
 *   columns?: string[]
 *   filters?: Record<string, any>
 *   limit?: number (max 1000)
 *   offset?: number
 *   orderBy?: string
 *   orderDirection?: 'ASC' | 'DESC'
 * }
 * 
 * Response:
 * {
 *   tableName: string
 *   columns: DataColumn[]
 *   rows: Record<string, any>[]
 *   totalCount: number
 *   limit: number
 *   offset: number
 * }
 */
router.post('/query', async (req: Request, res: Response) => {
  try {
    // Normalize request body - accept both 'table' and 'tableName' for backwards compatibility
    const normalizedBody = {
      ...req.body,
      tableName: req.body.tableName || req.body.table
    }

    // Validate request
    const validation = DataQueryRequestSchema.safeParse(normalizedBody)
    if (!validation.success) {
      logger.warn('[POST /api/data/query] Invalid request', { 
        errors: validation.error.issues,
        body: req.body
      })
      return res.status(400).json({
        error: 'Invalid request',
        details: validation.error.issues.map(e => ({
          path: e.path.join('.'),
          message: e.message
        }))
      })
    }

    const request = validation.data

    logger.info('[POST /api/data/query] Querying data', { 
      table: request.tableName,
      limit: request.limit,
      offset: request.offset 
    })

    // Execute query via data provider
    const provider = getDataProvider()
    const response = await provider.query(request)

    logger.info('[POST /api/data/query] Query successful', { 
      table: response.tableName,
      rowCount: response.rows.length,
      totalCount: response.totalCount 
    })

    return res.status(200).json(response)
  } catch (error) {
    logger.error('[POST /api/data/query] Query failed', { 
      error,
      body: req.body 
    })

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    return res.status(500).json({
      error: 'Query failed',
      message: errorMessage,
      details: 'Please verify the table name and query parameters.'
    })
  }
})

/**
 * GET /api/data/tables
 * 
 * List all available tables
 * 
 * Response:
 * [
 *   {
 *     tableName: string
 *     columns: DataColumn[]
 *     primaryKey?: string
 *     rowCount?: number
 *   }
 * ]
 */
router.get('/tables', async (_req: Request, res: Response) => {
  try {
    logger.info('[GET /api/data/tables] Listing tables')

    const provider = getDataProvider()
    const tables = await provider.getTables()

    logger.info('[GET /api/data/tables] Tables listed', { count: tables.length })

    return res.status(200).json(tables)
  } catch (error) {
    logger.error('[GET /api/data/tables] Failed to list tables', { error })

    return res.status(500).json({
      error: 'Failed to list tables',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

/**
 * GET /api/data/tables/:tableName/schema
 * 
 * Get schema for a specific table
 * 
 * Response:
 * {
 *   tableName: string
 *   columns: DataColumn[]
 *   primaryKey?: string
 *   rowCount?: number
 * }
 */
router.get('/tables/:tableName/schema', async (req: Request, res: Response) => {
  try {
    const { tableName } = req.params
    const tableNameStr = Array.isArray(tableName) ? tableName[0] : tableName

    logger.info('[GET /api/data/tables/:tableName/schema] Getting schema', { 
      tableName: tableNameStr 
    })

    const provider = getDataProvider()
    const schema = await provider.getTableSchema(tableNameStr)

    logger.info('[GET /api/data/tables/:tableName/schema] Schema retrieved', { 
      tableName,
      columnCount: schema.columns.length 
    })

    return res.status(200).json(schema)
  } catch (error) {
    logger.error('[GET /api/data/tables/:tableName/schema] Failed to get schema', { 
      tableName: req.params.tableName,
      error 
    })

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    return res.status(404).json({
      error: 'Table not found or schema unavailable',
      message: errorMessage
    })
  }
})

/**
 * GET /api/data/health
 * 
 * Check data provider health
 * 
 * Response:
 * {
 *   status: 'ok' | 'error'
 *   message: string
 * }
 */
router.get('/health', async (_req: Request, res: Response) => {
  try {
    logger.info('[GET /api/data/health] Checking data provider health')

    const provider = getDataProvider()
    const health = await provider.healthCheck()

    return res.status(health.status === 'ok' ? 200 : 503).json(health)
  } catch (error) {
    logger.error('[GET /api/data/health] Health check failed', { error })

    return res.status(503).json({
      status: 'error',
      message: 'Data provider health check failed'
    })
  }
})

export default router
