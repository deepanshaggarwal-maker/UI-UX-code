import { Router, Request, Response } from 'express'
import crypto from 'crypto'
import { existsSync } from 'fs'
import { join } from 'path'
import {
  createGenerationRequest,
  updateGenerationStatus,
  getGenerationRequest,
  getGenerationResult,
  saveGenerationResult,
} from '@/data/repositories/generationRepo'
import { graph } from '@/agents/uiGenerationGraph'
import { llmConfigStore } from '@/utils/llmConfigStore'
import { logger } from '@/utils/logger'
import { loadHitachiDesignSystem } from '@/utils/hitachiDesignSystem'
import { env } from '@/utils/env'

const router = Router()

/**
 * Calculate component name from prompt hash and design system version
 * This must match the calculation in uiGenerationGraph.ts
 * @param addRandomSuffix If true, adds random suffix for unique generation (cache disabled)
 */
function calculateComponentName(
  prompt: string, 
  templateId?: string, 
  figmaFrameId?: string,
  addRandomSuffix: boolean = false
): string {
  const designSystem = loadHitachiDesignSystem()
  const promptHash = crypto
    .createHash('sha256')
    .update(prompt + (templateId || '') + (figmaFrameId || ''))
    .digest('hex')
    .substring(0, 12)
  const dsVersion = designSystem.version.replace(/\./g, '_')
  
  // When cache is disabled, add random suffix to ensure uniqueness
  if (addRandomSuffix) {
    const randomSuffix = Math.random().toString(36).substring(2, 9)
    return `Generated_${promptHash}_v${dsVersion}_${randomSuffix}`
  }
  
  return `Generated_${promptHash}_v${dsVersion}`
}

/**
 * Check if a cached remote already exists for this component
 */
function isCachedRemoteAvailable(componentName: string): boolean {
  const remotesDir = join(process.cwd(), 'remotes')
  const remoteDir = join(remotesDir, componentName)
  const remoteEntryPath = join(remoteDir, 'dist', 'remoteEntry.js')
  return existsSync(remoteEntryPath)
}

// GET /test-sse - Test SSE streaming
router.get('/test-sse', async (_req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()
  
  res.write(`event: metadata\n`)
  res.write(`data: ${JSON.stringify({ test: 'initial' })}\n\n`)
  
  setTimeout(() => {
    res.write(`event: updates\n`)
    res.write(`data: ${JSON.stringify({ test: 'update 1', ui: [{ id: '1', type: 'test' }] })}\n\n`)
    
    setTimeout(() => {
      res.write(`event: end\n`)
      res.write(`data: ${JSON.stringify({ test: 'done' })}\n\n`)
      res.end()
    }, 2000)
  }, 2000)
})

// GET /ui-components - Serve UI components bundle for LoadExternalComponent
router.get('/ui-components', async (_req, res) => {
  try {
    // Serve the compiled UI components as an ES module
    // LoadExternalComponent will import this and look for the named exports
    const fs = await import('fs')
    const path = await import('path')
    const { fileURLToPath } = await import('url')
    
    // Get the path to the compiled agent-uis directory
    const __filename = fileURLToPath(import.meta.url)
    const __dirname = path.dirname(__filename)
    const componentPath = path.join(__dirname, '../../agent-uis/index.js')
    
    // Read and serve the component file
    const componentCode = fs.readFileSync(componentPath, 'utf-8')
    
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.send(componentCode)
  } catch (error) {
    logger.error('Failed to serve UI components', error)
    res.status(500).send('// Error loading components')
  }
})

// POST /threads - Create a new thread
router.post('/threads', async (_req, res) => {
  try {
    const threadId = crypto.randomUUID()
    logger.info('Created thread', { threadId })
    
    res.json({
      thread_id: threadId,
      created_at: new Date().toISOString(),
      metadata: {},
      status: 'idle',
    })
  } catch (error) {
    logger.error('Failed to create thread', error)
    res.status(500).json({ error: 'Failed to create thread' })
  }
})

// Shared handler for streaming runs
async function handleStreamRun(req: Request, res: Response, threadId: string) {
  try {
    const { input } = req.body
    const { prompt, templateId, figma } = input || {}
    
    if (!prompt) {
      res.status(400).json({ error: 'prompt is required in input' })
      return
    }
    
    logger.info('Stream request', { threadId, prompt })
    
    const traceId = (req as unknown as { traceId?: string }).traceId || 'unknown'
    
    // Create generation request
    const request = createGenerationRequest({
      prompt,
      templateId,
      figma,
      traceId,
    })
    
    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()
    
    // Send initial metadata
    res.write(`event: metadata\n`)
    res.write(`data: ${JSON.stringify({ run_id: request.id, thread_id: threadId })}\n\n`)
    
    // Check if we already have a cached remote for this prompt (if caching enabled)
    if (env.ENABLE_COMPONENT_CACHE) {
      const componentName = calculateComponentName(prompt, templateId, figma?.frameId)
      const isCached = isCachedRemoteAvailable(componentName)
      
      if (isCached) {
        logger.info('Cache hit - using existing remote, skipping LLM call', { 
          requestId: request.id, 
          componentName 
        })
      
      // Return cached component immediately without LLM call
      const remoteUrl = `/remotes/${componentName}/dist/remoteEntry.js`
      
      // Use the same UI message structure as the graph (typedUi pattern)
      const cachedUI = [{
        id: crypto.randomUUID(),
        type: 'generatedScreen',
        name: 'generatedScreen',
        props: {
          componentName,
          tsxCode: '', // Not stored for cached results
          validationErrors: [],
          validationWarnings: [],
          compiledUrl: remoteUrl,
          remoteName: componentName,
          compilationError: undefined,
        },
        metadata: {
          cached: true,
        }
      }]
      
      // Send the cached UI
      res.write(`event: updates\n`)
      res.write(`data: ${JSON.stringify({
        ui: cachedUI,
        prompt,
        completed: true,
      })}\n\n`)
      
      res.write(`event: custom\n`)
      res.write(`data: ${JSON.stringify(cachedUI[0])}\n\n`)
      
      // Save result
      saveGenerationResult({
        requestId: request.id,
        componentName,
        tsxCode: '', // Not stored for cached results
        imports: [],
        metadata: {
          model: llmConfigStore.getCurrentConfig().model,
          template: templateId,
          timestamps: {
            started: new Date().toISOString(),
            completed: new Date().toISOString(),
          },
          cached: true,
        },
        validation: {
          passed: true,
          errors: [],
        },
        ui: cachedUI as unknown as Record<string, unknown>[],
      })
      
      updateGenerationStatus(request.id, 'succeeded', new Date().toISOString())
      
      res.write(`event: end\ndata: ${JSON.stringify({ run_id: request.id })}\n\n`)
      setImmediate(() => res.end())
      return
    }
    
    // Cache miss - proceed with LLM generation
    logger.info('Cache miss - proceeding with LLM generation', { 
      requestId: request.id, 
      componentName 
    })
  } else {
    logger.info('Component caching disabled - proceeding with LLM generation', { 
      requestId: request.id 
    })
  }
  
  // Update status to running
  updateGenerationStatus(request.id, 'running')
    
    let streamEnded = false
    
    req.on('close', () => {
      streamEnded = true
      logger.info('Client disconnected', { requestId: request.id })
    })
    
    try {
      logger.info('Starting graph execution', { requestId: request.id, prompt })
      
      // Use graph.invoke() instead of stream() since stream() might have issues
      const result = await graph.invoke({
        prompt,
        templateId,
        figma,
        disableCache: !env.ENABLE_COMPONENT_CACHE,
        componentName: '',
        tsxCode: '',
        imports: [],
        validationErrors: [],
        validationWarnings: [],
        completed: false,
        ui: [],
      }, {
        configurable: {
          run_id: request.id,
          graph_id: 'ui-generation',
        },
      })
      
      logger.info('Graph execution completed', { 
        requestId: request.id, 
        componentName: result.componentName,
        hasUI: !!result.ui,
        uiCount: result.ui?.length 
      })
      
      const finalState = result
      
      // Send UI if available
      if (finalState.ui && Array.isArray(finalState.ui) && finalState.ui.length > 0) {
        logger.info('Sending UI messages', { requestId: request.id, uiCount: finalState.ui.length })
        
        res.write(`event: updates\n`)
        res.write(`data: ${JSON.stringify({
          ui: finalState.ui,
          prompt: prompt,
          completed: finalState.completed,
        })}\n\n`)
        
        // Also send custom events for each UI message
        for (const uiMessage of finalState.ui) {
          res.write(`event: custom\n`)
          res.write(`data: ${JSON.stringify(uiMessage)}\n\n`)
        }
      }
      
      if (streamEnded) {
        logger.info('Stream ended by client', { requestId: request.id })
        updateGenerationStatus(request.id, 'failed', new Date().toISOString())
        return
      }
      
      // Save final result
      const model = llmConfigStore.getCurrentConfig().model
      saveGenerationResult({
        requestId: request.id,
        componentName: finalState.componentName,
        tsxCode: finalState.tsxCode,
        imports: finalState.imports,
        metadata: {
          model,
          template: templateId,
          timestamps: {
            started: new Date().toISOString(),
            completed: new Date().toISOString(),
          },
        },
        validation: {
          passed: finalState.completed,
          errors: finalState.validationErrors,
        },
        ui: (finalState.ui || []) as unknown as Record<string, unknown>[],
      })
      
      updateGenerationStatus(request.id, 'succeeded', new Date().toISOString())
      
      // Send final end event
      res.write(`event: end\ndata: ${JSON.stringify({ status: 'succeeded' })}\n\n`)
      setImmediate(() => {
        res.end()
        logger.info('Stream completed successfully', { requestId: request.id })
      })
      
    } catch (error) {
      logger.error('Generation failed', error, { requestId: request.id })
      updateGenerationStatus(request.id, 'failed', new Date().toISOString())
      
      if (!streamEnded) {
        res.write(`event: error\n`)
        res.write(`data: ${JSON.stringify({ error: 'Generation failed' })}\n\n`)
        res.write(`event: end\ndata: ${JSON.stringify({ status: 'failed' })}\n\n`)
        setImmediate(() => res.end())
      }
    }
    
  } catch (error) {
    logger.error('Stream endpoint error', error)
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' })
    }
  }
}

// POST /threads/:threadId/runs/stream - Stream a run using SSE
router.post('/threads/:threadId/runs/stream', async (req, res) => {
  const { threadId } = req.params
  return handleStreamRun(req, res, threadId)
})

// POST /assistants/:assistantId/threads/:threadId/runs/stream
// SSE streaming endpoint for UI generation (alternative path)
router.post('/assistants/:assistantId/threads/:threadId/runs/stream', async (req, res) => {
  const threadId = req.params.threadId === 'new' ? crypto.randomUUID() : req.params.threadId
  return handleStreamRun(req, res, threadId)
})

// GET /api/generate/requests/:requestId
router.get('/requests/:requestId', async (req, res, next) => {
  try {
    const { requestId } = req.params
    
    const request = getGenerationRequest(requestId)
    if (!request) {
      res.status(404).json({ error: 'Request not found' })
      return
    }
    
    const result = request.status === 'succeeded' ? getGenerationResult(requestId) : null
    
    // Return response structure
    res.json({
      threadId: requestId,
      messages: [],
      ui: result?.ui || [],
      request,
      result,
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/generate/remotes/:componentId/ready - Check if remote is ready
router.get('/remotes/:componentId/ready', async (req, res) => {
  try {
    const { componentId } = req.params
    const { isRemoteReady } = await import('@/utils/services/remoteBuilder')
    
    const ready = isRemoteReady(componentId)
    
    res.json({
      componentId,
      ready,
    })
  } catch (error) {
    logger.error('Failed to check remote readiness', error)
    res.status(500).json({ error: 'Failed to check remote readiness' })
  }
})

// POST /threads/:threadId/refine - Refine an existing component
router.post('/threads/:threadId/refine', async (req, res) => {
  try {
    const { threadId } = req.params
    const { 
      refinementPrompt,
      previousTsxCode,
      previousComponentName,
      originalPrompt,
      refinementHistory,
      templateId
    } = req.body

    // Validate required fields
    if (!refinementPrompt) {
      res.status(400).json({ error: 'refinementPrompt is required' })
      return
    }

    if (!previousTsxCode) {
      res.status(400).json({ error: 'previousTsxCode is required' })
      return
    }

    logger.info('Refinement request received', {
      threadId,
      refinementPrompt: refinementPrompt.substring(0, 50),
      previousComponentName,
      historyLength: refinementHistory?.length || 0
    })

    const traceId = (req as unknown as { traceId?: string }).traceId || 'unknown'

    // Create generation request for tracking
    const request = createGenerationRequest({
      prompt: refinementPrompt,
      templateId,
      traceId,
    })

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    // Send initial metadata
    res.write(`event: metadata\n`)
    res.write(`data: ${JSON.stringify({ 
      run_id: request.id, 
      thread_id: threadId,
      is_refinement: true 
    })}\n\n`)

    // Update status to running
    updateGenerationStatus(request.id, 'running')

    let streamEnded = false

    req.on('close', () => {
      streamEnded = true
      logger.info('Client disconnected during refinement', { requestId: request.id })
    })

    try {
      logger.info('Starting refinement graph execution', { 
        requestId: request.id, 
        refinementPrompt: refinementPrompt.substring(0, 50) 
      })

      // Invoke graph with refinement parameters
      const result = await graph.invoke({
        prompt: refinementPrompt,
        templateId,
        isRefinement: true,
        previousTsxCode,
        previousComponentName,
        originalPrompt,
        refinementHistory: refinementHistory || [],
        disableCache: true, // Always disable cache for refinements
        componentName: '',
        tsxCode: '',
        imports: [],
        validationErrors: [],
        validationWarnings: [],
        completed: false,
        ui: [],
      }, {
        configurable: {
          run_id: request.id,
          graph_id: 'ui-refinement',
        },
      })

      logger.info('Refinement graph execution completed', {
        requestId: request.id,
        componentName: result.componentName,
        hasUI: !!result.ui,
        uiCount: result.ui?.length
      })

      const finalState = result

      // Send UI if available
      if (finalState.ui && Array.isArray(finalState.ui) && finalState.ui.length > 0) {
        logger.info('Sending refinement UI messages', { 
          requestId: request.id, 
          uiCount: finalState.ui.length 
        })

        res.write(`event: updates\n`)
        res.write(`data: ${JSON.stringify({
          ui: finalState.ui,
          prompt: refinementPrompt,
          completed: finalState.completed,
          isRefinement: true,
          refinementHistory: finalState.refinementHistory,
        })}\n\n`)

        // Also send custom events for each UI message
        for (const uiMessage of finalState.ui) {
          res.write(`event: custom\n`)
          res.write(`data: ${JSON.stringify({
            ...uiMessage,
            isRefinement: true,
          })}\n\n`)
        }
      }

      if (streamEnded) {
        logger.info('Refinement stream ended by client', { requestId: request.id })
        updateGenerationStatus(request.id, 'failed', new Date().toISOString())
        return
      }

      // Save final result
      const model = llmConfigStore.getCurrentConfig().model
      saveGenerationResult({
        requestId: request.id,
        componentName: finalState.componentName,
        tsxCode: finalState.tsxCode,
        imports: finalState.imports,
        metadata: {
          model,
          template: templateId,
          isRefinement: true,
          previousComponentName,
          timestamps: {
            started: new Date().toISOString(),
            completed: new Date().toISOString(),
          },
        },
        validation: {
          passed: finalState.completed,
          errors: finalState.validationErrors,
        },
        ui: (finalState.ui || []) as unknown as Record<string, unknown>[],
      })

      updateGenerationStatus(request.id, 'succeeded', new Date().toISOString())

      // Send final end event with refinement history
      res.write(`event: end\ndata: ${JSON.stringify({ 
        status: 'succeeded',
        isRefinement: true,
        refinementHistory: finalState.refinementHistory,
      })}\n\n`)
      
      setImmediate(() => {
        res.end()
        logger.info('Refinement stream completed successfully', { requestId: request.id })
      })

    } catch (error) {
      logger.error('Refinement failed', error, { requestId: request.id })
      updateGenerationStatus(request.id, 'failed', new Date().toISOString())

      if (!streamEnded) {
        res.write(`event: error\n`)
        res.write(`data: ${JSON.stringify({ error: 'Refinement failed' })}\n\n`)
        res.write(`event: end\ndata: ${JSON.stringify({ status: 'failed' })}\n\n`)
        setImmediate(() => res.end())
      }
    }

  } catch (error) {
    logger.error('Refinement endpoint error', error)
    if (!res.headersSent) {
      res.status(500).json({ error: 'Internal server error' })
    }
  }
})

export default router
