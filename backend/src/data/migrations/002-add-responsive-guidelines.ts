import { getDatabase } from '../db/sqlite'
import { logger } from '../../utils/logger'

/**
 * Migration: Add responsive_guidelines column to templates table
 * 
 * This migration adds support for storing responsive design guidelines
 * for each template, including breakpoint recommendations and mobile-first patterns.
 */
export function migrateTemplatesAddResponsiveGuidelines(): void {
  const db = getDatabase()
  
  try {
    // Check if column already exists
    const tableInfo = db.pragma('table_info(templates)') as any[]
    const hasResponsiveGuidelines = tableInfo.some((col: any) => col.name === 'responsive_guidelines')
    
    if (hasResponsiveGuidelines) {
      logger.info('Migration skipped: responsive_guidelines column already exists')
      return
    }
    
    // Add the column
    db.exec('ALTER TABLE templates ADD COLUMN responsive_guidelines TEXT')
    
    logger.info('Migration complete: Added responsive_guidelines column to templates table')
    
  } catch (error) {
    logger.error('Migration failed', { error })
    throw error
  }
}

// Run migration if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    migrateTemplatesAddResponsiveGuidelines()
    console.log('✅ Migration completed successfully')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  }
}
