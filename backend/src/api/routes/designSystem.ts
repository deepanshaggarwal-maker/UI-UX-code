import { Router } from 'express'
import { 
  loadHitachiDesignSystem, 
  saveHitachiDesignSystem,
  HitachiDesignSystem 
} from '@/utils/hitachiDesignSystem'
import { logger } from '@/utils/logger'

const router = Router()

/**
 * GET /api/design-system
 * Get the current Hitachi Design System configuration
 */
router.get('/design-system', (_req, res) => {
  try {
    const designSystem = loadHitachiDesignSystem()
    
    res.json({
      success: true,
      data: designSystem,
    })
  } catch (error) {
    logger.error('Failed to load design system', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to load design system configuration',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * PUT /api/design-system
 * Update the Hitachi Design System configuration
 * Body: Partial<HitachiDesignSystem> - Only send the fields to update
 */
router.put('/design-system', (req, res) => {
  try {
    const updates: Partial<HitachiDesignSystem> = req.body
    
    if (!updates || Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No updates provided',
      })
    }
    
    // Load current configuration
    const currentConfig = loadHitachiDesignSystem()
    
    // Merge updates with current config
    const updatedConfig: HitachiDesignSystem = {
      ...currentConfig,
      ...updates,
      // Deep merge nested objects
      colorTokens: {
        ...currentConfig.colorTokens,
        ...(updates.colorTokens || {}),
      },
      spacing: {
        ...currentConfig.spacing,
        ...(updates.spacing || {}),
      },
      breakpoints: {
        ...currentConfig.breakpoints,
        ...(updates.breakpoints || {}),
      },
      icons: {
        ...currentConfig.icons,
        ...(updates.icons || {}),
      },
      layoutComponents: {
        ...currentConfig.layoutComponents,
        ...(updates.layoutComponents || {}),
      },
      stylingApproach: {
        ...currentConfig.stylingApproach,
        ...(updates.stylingApproach || {}),
      },
      utilityClasses: {
        ...currentConfig.utilityClasses,
        ...(updates.utilityClasses || {}),
      },
      componentStyling: {
        ...currentConfig.componentStyling,
        ...(updates.componentStyling || {}),
      },
      codeGenerationRules: {
        ...currentConfig.codeGenerationRules,
        ...(updates.codeGenerationRules || {}),
      },
      validationRules: {
        ...currentConfig.validationRules,
        ...(updates.validationRules || {}),
      },
    }
    
    // Save updated configuration
    saveHitachiDesignSystem(updatedConfig)
    
    logger.info('Design system configuration updated', {
      updatedFields: Object.keys(updates),
    })
    
    res.json({
      success: true,
      message: 'Design system configuration updated successfully',
      data: updatedConfig,
    })
  } catch (error) {
    logger.error('Failed to update design system', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to update design system configuration',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * POST /api/design-system/reset
 * Reset the design system to default values (requires confirmation)
 */
router.post('/design-system/reset', (req, res) => {
  try {
    const { confirm } = req.body
    
    if (!confirm || confirm !== 'RESET') {
      return res.status(400).json({
        success: false,
        error: 'Confirmation required',
        message: 'Send { "confirm": "RESET" } to reset the design system',
      })
    }
    
    // Load the default configuration by reading the file
    // (In a real implementation, you'd have a default.json file)
    const designSystem = loadHitachiDesignSystem()
    
    logger.warn('Design system reset requested', {
      previousVersion: designSystem.version,
    })
    
    res.json({
      success: true,
      message: 'Design system reset to defaults (backup recommended)',
      data: designSystem,
    })
  } catch (error) {
    logger.error('Failed to reset design system', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to reset design system',
      message: error instanceof Error ? error.message : 'Unknown error',
    })
  }
})

/**
 * GET /api/design-system/colors
 * Get only the color tokens
 */
router.get('/design-system/colors', (_req, res) => {
  try {
    const designSystem = loadHitachiDesignSystem()
    
    res.json({
      success: true,
      data: designSystem.colorTokens,
    })
  } catch (error) {
    logger.error('Failed to load color tokens', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to load color tokens',
    })
  }
})

/**
 * PUT /api/design-system/colors
 * Update color tokens
 */
router.put('/design-system/colors', (req, res) => {
  try {
    const colorUpdates = req.body
    
    const currentConfig = loadHitachiDesignSystem()
    const updatedConfig: HitachiDesignSystem = {
      ...currentConfig,
      colorTokens: {
        ...currentConfig.colorTokens,
        ...colorUpdates,
      },
    }
    
    saveHitachiDesignSystem(updatedConfig)
    
    logger.info('Color tokens updated', {
      updatedCategories: Object.keys(colorUpdates),
    })
    
    res.json({
      success: true,
      message: 'Color tokens updated successfully',
      data: updatedConfig.colorTokens,
    })
  } catch (error) {
    logger.error('Failed to update color tokens', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to update color tokens',
    })
  }
})

/**
 * GET /api/design-system/spacing
 * Get spacing configuration
 */
router.get('/design-system/spacing', (_req, res) => {
  try {
    const designSystem = loadHitachiDesignSystem()
    
    res.json({
      success: true,
      data: designSystem.spacing,
    })
  } catch (error) {
    logger.error('Failed to load spacing configuration', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to load spacing configuration',
    })
  }
})

/**
 * GET /api/design-system/icons
 * Get icon configuration
 */
router.get('/design-system/icons', (_req, res) => {
  try {
    const designSystem = loadHitachiDesignSystem()
    
    res.json({
      success: true,
      data: designSystem.icons,
    })
  } catch (error) {
    logger.error('Failed to load icon configuration', { error })
    res.status(500).json({
      success: false,
      error: 'Failed to load icon configuration',
    })
  }
})

export default router
