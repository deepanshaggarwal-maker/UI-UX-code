import { Database } from 'better-sqlite3'
import { getDatabase } from '../../data/db/sqlite'
import { logger } from '../logger'
import type { IDataProvider } from '../dataProvider'
import type { DataQueryRequest, DataQueryResponse, TableSchema, DataColumn } from '../../models/dataQuery'

/**
 * MockDataProvider - SQLite-based data provider for POC/testing
 * 
 * Uses SQLite with seed data to simulate a data lake.
 * Safe query builder with table allowlist prevents SQL injection.
 * 
 * Implements IDataProvider interface - can be swapped with DataFabricProvider later.
 */
export class MockDataProvider implements IDataProvider {
  private db: Database
  private allowedTables = [
    'work_orders',
    'customers',
    'products',
    'employees',
    'departments',
    'categories',
  ]

  constructor(database?: Database) {
    this.db = database || getDatabase()
    logger.info('[MockDataProvider] Initialized with SQLite')
  }

  /**
   * Execute a data query with safety checks
   */
  async query(request: DataQueryRequest): Promise<DataQueryResponse> {
    logger.info('[MockDataProvider] Executing query', { 
      table: request.tableName,
      limit: request.limit,
      offset: request.offset 
    })

    // Validate table is in allowlist
    if (!this.allowedTables.includes(request.tableName)) {
      throw new Error(`Table "${request.tableName}" is not in the allowed list. Available tables: ${this.allowedTables.join(', ')}`)
    }

    // Check if table exists
    const tableExists = this.db.prepare(
      "SELECT name FROM sqlite_master WHERE type='table' AND name=?"
    ).get(request.tableName)

    if (!tableExists) {
      throw new Error(`Table "${request.tableName}" does not exist in database`)
    }

    // Build safe query
    const { sql, params } = this.buildSafeQuery(request)

    logger.debug('[MockDataProvider] Generated SQL', { sql, params })

    try {
      // Execute query
      const rows = this.db.prepare(sql).all(...params) as Record<string, unknown>[]

      // Get total count (without limit/offset)
      const countSql = this.buildCountQuery(request)
      const countResult = this.db.prepare(countSql.sql).get(...countSql.params) as { count: number }
      const totalCount = countResult.count

      // Get table schema
      const schema = await this.getTableSchema(request.tableName)

      logger.info('[MockDataProvider] Query executed', { 
        rowsReturned: rows.length,
        totalCount 
      })

      return {
        tableName: request.tableName,
        columns: schema.columns,
        rows,
        totalCount,
        limit: request.limit || 100,
        offset: request.offset || 0,
      }
    } catch (error) {
      logger.error('[MockDataProvider] Query execution failed', { 
        table: request.tableName,
        error 
      })
      throw new Error(`Query failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get list of available tables
   */
  async getTables(): Promise<TableSchema[]> {
    logger.info('[MockDataProvider] Fetching available tables')

    const tables = this.allowedTables.map(tableName => {
      try {
        const schema = this.getTableSchemaSync(tableName)
        return schema
      } catch (error) {
        logger.warn('[MockDataProvider] Failed to get schema for table', { 
          tableName, 
          error 
        })
        return null
      }
    }).filter((t): t is TableSchema => t !== null)

    logger.info('[MockDataProvider] Available tables', { 
      count: tables.length,
      tables: tables.map(t => t.tableName) 
    })

    return tables
  }

  /**
   * Get schema for a specific table
   */
  async getTableSchema(tableName: string): Promise<TableSchema> {
    return this.getTableSchemaSync(tableName)
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<{ status: 'ok' | 'error', message: string }> {
    try {
      // Test database connectivity
      this.db.prepare('SELECT 1').get()
      return { 
        status: 'ok', 
        message: `MockDataProvider ready (${this.allowedTables.length} tables available)` 
      }
    } catch (error) {
      logger.error('[MockDataProvider] Health check failed', { error })
      return { 
        status: 'error', 
        message: 'Database connection failed' 
      }
    }
  }

  /**
   * Build safe SQL query with parameterized values
   */
  private buildSafeQuery(request: DataQueryRequest): { sql: string, params: unknown[] } {
    const params: unknown[] = []

    // SELECT clause
    let columns = '*'
    if (request.columns && request.columns.length > 0) {
      // Validate column names (alphanumeric + underscore only)
      const safeColumns = request.columns.filter(col => /^[a-zA-Z0-9_]+$/.test(col))
      if (safeColumns.length > 0) {
        columns = safeColumns.join(', ')
      }
    }

    let sql = `SELECT ${columns} FROM ${request.tableName}`

    // WHERE clause (filters)
    if (request.filters && Object.keys(request.filters).length > 0) {
      const conditions: string[] = []
      for (const [key, value] of Object.entries(request.filters)) {
        // Validate column name
        if (/^[a-zA-Z0-9_]+$/.test(key)) {
          conditions.push(`${key} = ?`)
          params.push(value)
        }
      }
      if (conditions.length > 0) {
        sql += ` WHERE ${conditions.join(' AND ')}`
      }
    }

    // ORDER BY clause
    if (request.orderBy && /^[a-zA-Z0-9_]+$/.test(request.orderBy)) {
      const direction = request.orderDirection === 'DESC' ? 'DESC' : 'ASC'
      sql += ` ORDER BY ${request.orderBy} ${direction}`
    }

    // LIMIT and OFFSET
    sql += ` LIMIT ?`
    params.push(request.limit || 100)

    if (request.offset && request.offset > 0) {
      sql += ` OFFSET ?`
      params.push(request.offset)
    }

    return { sql, params }
  }

  /**
   * Build count query for total rows
   */
  private buildCountQuery(request: DataQueryRequest): { sql: string, params: unknown[] } {
    const params: unknown[] = []
    let sql = `SELECT COUNT(*) as count FROM ${request.tableName}`

    // WHERE clause (same as main query)
    if (request.filters && Object.keys(request.filters).length > 0) {
      const conditions: string[] = []
      for (const [key, value] of Object.entries(request.filters)) {
        if (/^[a-zA-Z0-9_]+$/.test(key)) {
          conditions.push(`${key} = ?`)
          params.push(value)
        }
      }
      if (conditions.length > 0) {
        sql += ` WHERE ${conditions.join(' AND ')}`
      }
    }

    return { sql, params }
  }

  /**
   * Get table schema synchronously
   */
  private getTableSchemaSync(tableName: string): TableSchema {
    if (!this.allowedTables.includes(tableName)) {
      throw new Error(`Table "${tableName}" is not in the allowed list`)
    }

    // Get column info from SQLite
    const columns = this.db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{
      name: string
      type: string
      notnull: number
      pk: number
    }>

    if (columns.length === 0) {
      throw new Error(`Table "${tableName}" does not exist`)
    }

    // Map SQLite types to our DataColumn types
    const dataColumns: DataColumn[] = columns.map(col => ({
      name: col.name,
      type: this.mapSqliteType(col.type),
      nullable: col.notnull === 0,
    }))

    // Find primary key
    const pkColumn = columns.find(col => col.pk === 1)

    // Get row count
    const countResult = this.db.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get() as { count: number }

    return {
      tableName,
      columns: dataColumns,
      primaryKey: pkColumn?.name,
      rowCount: countResult.count,
    }
  }

  /**
   * Map SQLite types to our standard types
   */
  private mapSqliteType(sqliteType: string): DataColumn['type'] {
    const type = sqliteType.toUpperCase()
    
    if (type.includes('INT')) return 'INTEGER'
    if (type.includes('TEXT') || type.includes('CHAR') || type.includes('VARCHAR')) return 'TEXT'
    if (type.includes('REAL') || type.includes('FLOAT') || type.includes('DOUBLE')) return 'REAL'
    if (type.includes('BOOL')) return 'BOOLEAN'
    if (type.includes('DATE') && type.includes('TIME')) return 'DATETIME'
    if (type.includes('DATE')) return 'DATE'
    
    return 'TEXT' // Default
  }
}
