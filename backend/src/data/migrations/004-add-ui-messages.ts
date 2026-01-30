/**
 * Migration: Add ui column to generation_results table
 * 
 * Adds the ui field to store UI messages for LangGraph component mounting
 */

import { getDatabase } from '../db/sqlite'
import { logger } from '../../utils/logger'

export async function migrateUIMessages() {
  const db = getDatabase()
  
  logger.info('Starting migration: Add ui column to generation_results')
  
  try {
    // Check if column exists
    const tableInfo = db.prepare('PRAGMA table_info(generation_results)').all() as Array<{ name: string }>
    const hasUIColumn = tableInfo.some(col => col.name === 'ui')
    
    if (hasUIColumn) {
      logger.info('Column ui already exists, skipping')
      return
    }
    
    // Add ui column (JSON array of UI messages)
    db.prepare('ALTER TABLE generation_results ADD COLUMN ui TEXT').run()
    
    logger.info('Migration completed: ui column added successfully')
  } catch (error) {
    logger.error('Migration failed', error)
    throw error
  }
}

// Run migration if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    migrateUIMessages()
    console.log('✅ Migration 004 completed successfully')
  } catch (error) {
    console.error('❌ Migration 004 failed:', error)
    process.exit(1)
  }
}
