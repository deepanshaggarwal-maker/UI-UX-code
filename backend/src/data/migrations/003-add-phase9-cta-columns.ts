import { getDatabase } from '../db/sqlite'
import { logger } from '../../utils/logger'

/**
 * Migration: Add Phase 9 CTA columns to generation_requests table
 * 
 * This migration adds support for Call-to-Action (CTA) relationships:
 * - parent_request_id: Links to parent generation request for follow-on screens
 * - cta_context: Stores CTA event payload that triggered this generation
 * - navigation_path: Tracks breadcrumb trail through navigation hierarchy
 */
export function migratePhase9CTAColumns(): void {
  const db = getDatabase()
  
  try {
    // Check which columns already exist
    const tableInfo = db.pragma('table_info(generation_requests)') as any[]
    const existingColumns = new Set(tableInfo.map((col: any) => col.name))
    
    const columnsToAdd = [
      { name: 'parent_request_id', sql: 'ALTER TABLE generation_requests ADD COLUMN parent_request_id TEXT' },
      { name: 'cta_context', sql: 'ALTER TABLE generation_requests ADD COLUMN cta_context TEXT' },
      { name: 'navigation_path', sql: 'ALTER TABLE generation_requests ADD COLUMN navigation_path TEXT' }
    ]
    
    let addedCount = 0
    
    for (const column of columnsToAdd) {
      if (existingColumns.has(column.name)) {
        logger.info(`Column ${column.name} already exists, skipping`)
      } else {
        db.exec(column.sql)
        logger.info(`Added column: ${column.name}`)
        addedCount++
      }
    }
    
    if (addedCount > 0) {
      logger.info('Migration complete: Added Phase 9 CTA columns to generation_requests table', { 
        addedCount 
      })
    } else {
      logger.info('Migration skipped: All Phase 9 columns already exist')
    }
    
  } catch (error) {
    logger.error('Migration failed', { error })
    throw error
  }
}

// Run migration if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    migratePhase9CTAColumns()
    console.log('✅ Migration 003 completed successfully')
    process.exit(0)
  } catch (error) {
    console.error('❌ Migration 003 failed:', error)
    process.exit(1)
  }
}
