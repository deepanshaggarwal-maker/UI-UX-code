import Database from 'better-sqlite3'
import { env } from '@/utils/env'
import { logger } from '@/utils/logger'
import path from 'path'
import fs from 'fs'

let db: Database.Database | null = null

export function getDatabase(): Database.Database {
  if (db) return db

  // Ensure data directory exists
  const dbPath = path.resolve(env.DATABASE_PATH)
  const dbDir = path.dirname(dbPath)
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }

  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  
  logger.info('SQLite database connected', { path: dbPath })
  
  // Initialize schema
  initializeSchema(db)
  
  return db
}

function initializeSchema(db: Database.Database): void {
  // Component Library
  db.exec(`
    CREATE TABLE IF NOT EXISTS component_libraries (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `)

  // Component Registry
  db.exec(`
    CREATE TABLE IF NOT EXISTS component_registry (
      id TEXT PRIMARY KEY,
      library_key TEXT NOT NULL,
      component_name TEXT NOT NULL,
      import_path TEXT NOT NULL,
      props_schema TEXT NOT NULL,
      usage_guidelines TEXT,
      design_tokens TEXT,
      examples TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(library_key, component_name)
    )
  `)

  // Templates
  db.exec(`
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      version TEXT NOT NULL,
      structure TEXT NOT NULL,
      design_system_version TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `)

  // Generation Requests
  db.exec(`
    CREATE TABLE IF NOT EXISTS generation_requests (
      id TEXT PRIMARY KEY,
      prompt TEXT NOT NULL,
      template_id TEXT,
      figma_ref TEXT,
      status TEXT NOT NULL,
      trace_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      completed_at TEXT,
      parent_request_id TEXT,
      cta_context TEXT,
      navigation_path TEXT,
      FOREIGN KEY (template_id) REFERENCES templates(id),
      FOREIGN KEY (parent_request_id) REFERENCES generation_requests(id)
    )
  `)

  // Generation Results
  db.exec(`
    CREATE TABLE IF NOT EXISTS generation_results (
      request_id TEXT PRIMARY KEY,
      component_name TEXT NOT NULL,
      tsx_code TEXT NOT NULL,
      imports TEXT NOT NULL,
      metadata TEXT NOT NULL,
      validation TEXT NOT NULL,
      FOREIGN KEY (request_id) REFERENCES generation_requests(id)
    )
  `)

  logger.info('Database schema initialized')
}

export function closeDatabase(): void {
  if (db) {
    db.close()
    db = null
    logger.info('Database connection closed')
  }
}
