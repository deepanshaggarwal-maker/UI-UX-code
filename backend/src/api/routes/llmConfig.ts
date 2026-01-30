import { Router } from 'express'
import { llmConfigStore } from '@/utils/llmConfigStore'

const router = Router()

// GET /api/llm-config
router.get('/', (_req, res) => {
  const config = llmConfigStore.getCurrentConfig()
  res.json({
    provider: config.provider,
    model: config.model,
    // Never expose API keys
  })
})

// PUT /api/llm-config (for POC testing)
router.put('/', (req, res, next) => {
  try {
    const { provider, model } = req.body
    llmConfigStore.updateConfig({ provider, model })
    res.json({
      message: 'LLM config updated',
      config: llmConfigStore.getCurrentConfig(),
    })
  } catch (error) {
    next(error)
  }
})

export default router
