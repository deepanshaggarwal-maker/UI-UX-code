/**
 * Migration: Add example_code column to templates table
 * 
 * Run this script to update existing databases with the new column.
 */

import { getDatabase } from '../db/sqlite'
import { logger } from '../../utils/logger'

export function migrateTemplatesAddExampleCode(): void {
  const db = getDatabase()
  
  try {
    // Check if column already exists
    const tableInfo = db.pragma('table_info(templates)') as any[]
    const hasExampleCode = tableInfo.some((col: any) => col.name === 'example_code')
    
    if (hasExampleCode) {
      logger.info('Migration skipped: example_code column already exists')
      return
    }
    
    // Add the column
    db.exec('ALTER TABLE templates ADD COLUMN example_code TEXT')
    
    logger.info('Migration completed: Added example_code column to templates table')
  } catch (error) {
    logger.error('Migration failed', error)
    throw error
  }
}

// Run migration if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    migrateTemplatesAddExampleCode()
    console.log('✅ Migration 001 completed successfully')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration 001 failed:', error)
    process.exit(1)
  }
}
