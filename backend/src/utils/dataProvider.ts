import type { DataQueryRequest, DataQueryResponse, TableSchema } from '../models/dataQuery'

/**
 * IDataProvider Interface
 * 
 * Abstraction for data sources - allows switching between mock data (SQLite)
 * and production data sources (Hitachi Data Fabric, data lakes, etc.)
 * 
 * Implementations:
 * - MockDataProvider: SQLite with seed data for POC/testing
 * - DataFabricProvider: Production data fabric integration (future)
 */
export interface IDataProvider {
  /**
   * Execute a data query
   * @param request - Query parameters (table, filters, columns, etc.)
   * @returns Query results with rows and metadata
   */
  query(request: DataQueryRequest): Promise<DataQueryResponse>

  /**
   * Get list of available tables
   * @returns Array of table schemas
   */
  getTables(): Promise<TableSchema[]>

  /**
   * Get schema for a specific table
   * @param tableName - Name of the table
   * @returns Table schema with column definitions
   */
  getTableSchema(tableName: string): Promise<TableSchema>

  /**
   * Health check for data provider
   * @returns Status indicating if provider is available
   */
  healthCheck(): Promise<{ status: 'ok' | 'error', message: string }>
}
