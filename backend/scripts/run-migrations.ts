/**
 * Run all database migrations in order
 * 
 * This script runs all migrations sequentially to ensure the database
 * schema is up to date. Migrations are idempotent and safe to run multiple times.
 */

import { readdir } from 'fs/promises'
import { join } from 'path'

const MIGRATIONS_DIR = join(process.cwd(), 'src', 'data', 'migrations')

async function runAllMigrations() {
  console.log('🔄 Running database migrations...\n')
  
  try {
    // Get all migration files, sorted by number prefix
    const files = await readdir(MIGRATIONS_DIR)
    const migrationFiles = files
      .filter(f => f.endsWith('.ts') && /^\d{3}-/.test(f))
      .sort()
    
    if (migrationFiles.length === 0) {
      console.log('⚠️  No migrations found')
      return
    }
    
    console.log(`Found ${migrationFiles.length} migration(s):\n`)
    
    let successCount = 0
    let failCount = 0
    
    for (const file of migrationFiles) {
      const migrationPath = join(MIGRATIONS_DIR, file)
      console.log(`Running: ${file}`)
      
      try {
        // Dynamic import of migration module
        const migration = await import(migrationPath)
        
        // Find and call the migration function
        // Convention: migrations export a function like migrate<Name>()
        const migrationFn = Object.values(migration).find(
          val => typeof val === 'function' && val.name.startsWith('migrate')
        )
        
        if (typeof migrationFn === 'function') {
          await migrationFn()
          console.log(`✅ ${file} completed\n`)
          successCount++
        } else {
          console.log(`⚠️  ${file} has no migration function\n`)
        }
      } catch (error) {
        console.error(`❌ ${file} failed:`, error)
        console.log('')
        failCount++
      }
    }
    
    console.log('─'.repeat(50))
    console.log(`\n✅ Migrations complete: ${successCount} succeeded, ${failCount} failed\n`)
    
    if (failCount > 0) {
      process.exit(1)
    }
  } catch (error) {
    console.error('❌ Failed to run migrations:', error)
    process.exit(1)
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runAllMigrations()
}

export { runAllMigrations }
