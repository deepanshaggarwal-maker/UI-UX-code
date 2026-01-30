import { Router } from 'express'
import { TemplateRepository } from '@/data/repositories/templateRepo'
import { getDatabase } from '@/data/db/sqlite'
import { CreateTemplateSchema, UpdateTemplateSchema } from '@/models/template'
import { logger } from '@/utils/logger'

const router = Router()

// GET /api/templates - List all templates
router.get('/', (req, res, next) => {
  try {
    const db = getDatabase()
    const repo = new TemplateRepository(db)
    
    const { layout, isActive, tags } = req.query
    
    const filters: any = {}
    if (layout) filters.layout = layout as string
    if (isActive !== undefined) filters.isActive = isActive === 'true'
    if (tags) filters.tags = (tags as string).split(',')
    
    const templates = repo.findAll(filters)
    
    logger.info('Templates listed', { count: templates.length, filters })
    res.json({ templates })
  } catch (error) {
    next(error)
  }
})

// GET /api/templates/:id - Get template by ID
router.get('/:id', (req, res, next) => {
  try {
    const db = getDatabase()
    const repo = new TemplateRepository(db)
    
    const template = repo.findById(req.params.id)
    
    if (!template) {
      return res.status(404).json({
        error: 'Template not found',
        details: { id: req.params.id },
      })
    }
    
    res.json({ template })
  } catch (error) {
    next(error)
  }
})

// POST /api/templates - Create new template
router.post('/', (req, res, next) => {
  try {
    const validated = CreateTemplateSchema.parse(req.body)
    
    const db = getDatabase()
    const repo = new TemplateRepository(db)
    
    // Check for duplicate name
    const existing = repo.findByName(validated.name)
    if (existing) {
      return res.status(409).json({
        error: 'Template name already exists',
        details: { name: validated.name },
      })
    }
    
    const template = repo.create(validated)
    
    logger.info('Template created', { id: template.id, name: template.name })
    res.status(201).json({ template })
  } catch (error) {
    next(error)
  }
})

// PUT /api/templates/:id - Update template
router.put('/:id', (req, res, next) => {
  try {
    const validated = UpdateTemplateSchema.parse(req.body)
    
    const db = getDatabase()
    const repo = new TemplateRepository(db)
    
    // Check if name is being changed and if it conflicts
    if (validated.name) {
      const existing = repo.findByName(validated.name)
      if (existing && existing.id !== req.params.id) {
        return res.status(409).json({
          error: 'Template name already exists',
          details: { name: validated.name },
        })
      }
    }
    
    const template = repo.update(req.params.id, validated)
    
    logger.info('Template updated', { id: template.id, name: template.name })
    res.json({ template })
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      return res.status(404).json({
        error: 'Template not found',
        details: { id: req.params.id },
      })
    }
    next(error)
  }
})

// DELETE /api/templates/:id - Delete template
router.delete('/:id', (req, res, next) => {
  try {
    const db = getDatabase()
    const repo = new TemplateRepository(db)
    
    const deleted = repo.delete(req.params.id)
    
    if (!deleted) {
      return res.status(404).json({
        error: 'Template not found',
        details: { id: req.params.id },
      })
    }
    
    logger.info('Template deleted', { id: req.params.id })
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

// GET /api/templates/layout/:layout - Get templates by layout type
router.get('/layout/:layout', (req, res, next) => {
  try {
    const db = getDatabase()
    const repo = new TemplateRepository(db)
    
    const templates = repo.findByLayout(req.params.layout)
    
    logger.info('Templates by layout', { layout: req.params.layout, count: templates.length })
    res.json({ templates })
  } catch (error) {
    next(error)
  }
})

export default router
