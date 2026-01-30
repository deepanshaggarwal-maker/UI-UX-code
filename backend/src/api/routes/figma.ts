import { Router, Request, Response } from 'express'
import { FigmaFrameRequestSchema } from '../../models/figma'
import { figmaMcpClient } from '../../agents/tools/figmaMcpClient'
import { logger } from '../../utils/logger'

const router = Router()

/**
 * POST /api/figma/frame-metadata
 * 
 * Fetch Figma frame metadata via MCP
 * 
 * Body:
 * {
 *   fileUrl: string (Figma file URL)
 *   frameName: string (Frame name to fetch)
 * }
 * 
 * Response:
 * {
 *   fileKey: string
 *   frameName: string
 *   frameId: string
 *   layout: { width, height, layoutMode }
 *   nodes: FigmaNode[]
 *   suggestedComponents: string[]
 *   suggestedLayout: TemplateLayout
 * }
 * 
 * Errors:
 * - 400: Invalid request (missing/invalid fields)
 * - 500: MCP server error or fetch failure
 */
router.post('/frame-metadata', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validation = FigmaFrameRequestSchema.safeParse(req.body)
    if (!validation.success) {
      logger.warn('[POST /api/figma/frame-metadata] Invalid request', { 
        errors: validation.error.issues 
      })
      return res.status(400).json({
        error: 'Invalid request',
        details: validation.error.issues.map(e => ({
          path: e.path.join('.'),
          message: e.message
        }))
      })
    }

    const { fileUrl, frameName } = validation.data

    logger.info('[POST /api/figma/frame-metadata] Fetching frame metadata', { 
      fileUrl, 
      frameName 
    })

    // Fetch metadata via MCP client
    const metadata = await figmaMcpClient.fetchFrameMetadata(fileUrl, frameName)

    logger.info('[POST /api/figma/frame-metadata] Metadata retrieved', { 
      fileKey: metadata.fileKey,
      frameName: metadata.frameName,
      nodesCount: metadata.nodes.length 
    })

    return res.status(200).json(metadata)
  } catch (error) {
    logger.error('[POST /api/figma/frame-metadata] Failed to fetch metadata', { 
      error,
      body: req.body 
    })

    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    
    return res.status(500).json({
      error: 'Failed to fetch Figma frame metadata',
      message: errorMessage,
      details: 'Please verify the Figma file URL and frame name, or check if the MCP server is available.'
    })
  }
})

/**
 * GET /api/figma/health
 * 
 * Check Figma MCP server health
 * 
 * Response:
 * {
 *   status: 'ok' | 'error'
 *   message: string
 * }
 */
router.get('/health', async (_req: Request, res: Response) => {
  try {
    logger.info('[GET /api/figma/health] Checking MCP health')

    const health = await figmaMcpClient.healthCheck()

    return res.status(health.status === 'ok' ? 200 : 503).json(health)
  } catch (error) {
    logger.error('[GET /api/figma/health] Health check failed', { error })

    return res.status(503).json({
      status: 'error',
      message: 'MCP health check failed'
    })
  }
})

export default router
