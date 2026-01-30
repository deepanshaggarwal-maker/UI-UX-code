import { listComponents } from '@/data/repositories/componentRegistryRepo'
import { logger } from '@/utils/logger'

export interface PropsValidationResult {
  passed: boolean
  errors: string[]
}

export async function validateSyncfusionProps(tsxCode: string): Promise<PropsValidationResult> {
  const errors: string[] = []
  
  try {
    const components = listComponents()
    const componentMap = new Map(
      components.map(c => [c.componentName, c])
    )
    
    // Extract component usage from TSX (simplified regex-based approach for POC)
    const componentPattern = /<([A-Z][a-zA-Z0-9]*)/g
    const matches = tsxCode.matchAll(componentPattern)
    
    for (const match of matches) {
      const componentName = match[1]
      const registeredComponent = componentMap.get(componentName)
      
      if (!registeredComponent) {
        // Component not in registry - this is a warning but not a hard error for POC
        logger.warn(`Component ${componentName} not found in registry`)
        continue
      }
      
      // Validate that the component is from Syncfusion library
      if (registeredComponent.libraryKey !== 'syncfusion') {
        errors.push(
          `Component ${componentName} is not from Syncfusion library (found: ${registeredComponent.libraryKey})`
        )
      }
      
      // Note: Full prop validation against propsSchema would require AST parsing
      // For POC, we're doing basic library validation only
    }
    
  } catch (error) {
    logger.error('Props validation error', error)
    errors.push(`Props validation failed: ${error instanceof Error ? error.message : String(error)}`)
  }
  
  return {
    passed: errors.length === 0,
    errors,
  }
}
