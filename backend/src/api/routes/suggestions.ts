import { Router, Request, Response } from 'express'
import { createLLM } from '@/utils/llmProvider'
import { getDataProvider } from '@/utils/dataProviderFactory'
import { logger } from '@/utils/logger'

const router = Router()

/**
 * GET /api/suggestions
 * Generate contextual prompt suggestions using LLM based on available data endpoints
 */
router.get('/', async (_req: Request, res: Response) => {
  try {
    logger.info('Generating prompt suggestions')
    
    // Fetch available data tables to inform suggestions
    const provider = getDataProvider()
    const tables = await provider.getTables()
    
    // Create a summary of available data for the LLM
    const dataContext = tables.map(table => {
      const columnNames = table.columns.map(col => col.name).join(', ')
      return `- ${table.tableName} (${table.rowCount || 0} records): ${columnNames}`
    }).join('\n')
    
    const llm = createLLM()
    
    const prompt = `You are an AI assistant helping users generate UI components using Syncfusion's React component library.

Available Data Tables (with real seeded data):
${dataContext}

Based on these available data sources, generate 5 diverse, specific prompt suggestions that users can use to generate UI screens. The suggestions should reference the actual data tables available.

Requirements for each suggestion:
- Reference actual table names from the list above (e.g., "work_orders", "users", "inventory")
- Be specific and actionable (e.g., "Create a..." or "Build a...")
- Cover different use cases and data tables
- Mention specific UI elements when relevant (cards, grids, charts, filters, buttons, etc.)
- Keep each suggestion concise (10-15 words)
- Make them inspiring and practical

Return ONLY a JSON array of 5 strings, no additional text or formatting.
Example format: ["Create a work order dashboard showing status from the work_orders table", "Build an inventory tracker with filters using the inventory table", ...]`

    const response = await llm.invoke([
      { role: 'user', content: prompt }
    ])
    
    const content = (response.content as string).trim()
    
    // Parse the JSON response
    let suggestions: string[]
    try {
      // Try to extract JSON array from the response
      const jsonMatch = content.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        suggestions = JSON.parse(jsonMatch[0])
      } else {
        throw new Error('No JSON array found in response')
      }
    } catch (parseError) {
      logger.error('Failed to parse LLM suggestions response', { content, error: parseError })
      // Fallback suggestions - generic since we don't know what data exists
      suggestions = []
    }
    
    logger.info('Generated prompt suggestions', { count: suggestions.length })
    
    res.json({ suggestions })
  } catch (error) {
    logger.error('Failed to generate suggestions', { error })
    res.status(500).json({ 
      error: 'Failed to generate suggestions',
      suggestions: []
    })
  }
})

export default router
