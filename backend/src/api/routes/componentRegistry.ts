import { Router } from 'express'
import { validateRegisterRequest } from '@/models/componentRegistry'
import { createComponent, listComponents } from '@/data/repositories/componentRegistryRepo'
import { AppError } from '../middleware/errorHandler'

const router = Router()

// POST /api/component-registry/components
router.post('/components', (req, res, next) => {
  try {
    const data = validateRegisterRequest(req.body)
    const component = createComponent(data)
    res.status(201).json(component)
  } catch (error) {
    if (error instanceof Error && error.message.includes('syncfusion')) {
      next(new AppError(400, error.message))
    } else {
      next(error)
    }
  }
})

// GET /api/component-registry/components
router.get('/components', (_req, res, next) => {
  try {
    const components = listComponents()
    res.json(components)
  } catch (error) {
    next(error)
  }
})

export default router
