import { tool } from '@langchain/core/tools'
import { z } from 'zod'
import { getDatabase } from '@/data/db/sqlite'
import { TemplateRepository } from '@/data/repositories/templateRepo'
import type { Template } from '@/models/template'
import { logger } from '@/utils/logger'

/**
 * Template Tool - Allows agent to query and select UI templates
 * 
 * Templates provide structural guidance for common UI patterns like
 * list-detail, dashboard, form, etc.
 */

const ListTemplatesSchema = z.object({
  layout: z.enum(['list-detail', 'dashboard', 'form', 'wizard', 'master-detail', 'kanban', 'calendar', 'custom']).optional(),
  tags: z.array(z.string()).optional(),
})

const GetTemplateSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().optional(),
}).refine(
  data => data.id || data.name,
  { message: 'Either id or name must be provided' }
)

/**
 * List available templates tool
 */
export const listTemplates = tool(
  async (input) => {
    try {
      const db = getDatabase()
      const repo = new TemplateRepository(db)
      
      const filters = {
        layout: input.layout,
        tags: input.tags,
        isActive: true, // Only return active templates
      }
      
      const templates = repo.findAll(filters)
      
      logger.info('Templates listed by agent', { 
        count: templates.length, 
        filters: input 
      })
      
      // Return simplified template info for agent
      const simplifiedTemplates = templates.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        layout: t.layout,
        tags: t.tags,
        slots: t.structure.slots.map(s => ({
          name: s.name,
          description: s.description,
          componentTypes: s.componentTypes,
          required: s.required,
        })),
      }))
      
      return JSON.stringify({
        success: true,
        count: simplifiedTemplates.length,
        templates: simplifiedTemplates,
      }, null, 2)
    } catch (error) {
      logger.error('Template list tool failed', { error })
      return JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  },
  {
    name: 'list_templates',
    description: 'List available UI templates. Templates provide structural guidance for common patterns like list-detail views, dashboards, and forms. You can filter by layout type or tags.',
    schema: ListTemplatesSchema,
  }
)

/**
 * Get specific template details tool
 */
export const getTemplate = tool(
  async (input) => {
    try {
      const db = getDatabase()
      const repo = new TemplateRepository(db)
      
      let template: Template | null = null
      
      if (input.id) {
        template = repo.findById(input.id)
      } else if (input.name) {
        template = repo.findByName(input.name)
      }
      
      if (!template) {
        return JSON.stringify({
          success: false,
          error: 'Template not found',
          searched: input,
        })
      }
      
      logger.info('Template retrieved by agent', { 
        id: template.id, 
        name: template.name 
      })
      
      // Return full template details including prompt guidance
      return JSON.stringify({
        success: true,
        template: {
          id: template.id,
          name: template.name,
          description: template.description,
          layout: template.layout,
          structure: template.structure,
          prompt: template.prompt, // System prompt fragment for this template
          tags: template.tags,
        },
      }, null, 2)
    } catch (error) {
      logger.error('Template get tool failed', { error })
      return JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    }
  },
  {
    name: 'get_template',
    description: 'Get detailed information about a specific template by ID or name. Returns the full template structure, component slots, and prompt guidance to help you generate a UI that follows the template pattern.',
    schema: GetTemplateSchema,
  }
)

export const templateTools = [listTemplates, getTemplate]
