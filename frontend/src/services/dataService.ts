import { API_URL } from '../constants'
import type { DataQueryRequest, DataQueryResponse, TableSchema } from '../../../Backend/src/models/dataQuery'

/**
 * Data Service - Frontend wrapper for data query API
 * 
 * Provides methods to query backend data tables.
 * Uses abstraction layer (MockDataProvider or DataFabricProvider).
 */

class DataService {
  private baseURL: string

  constructor(baseURL: string = API_URL) {
    this.baseURL = baseURL
  }

  /**
   * Query data from a table
   * @param request - Query parameters
   * @returns Query results with rows and metadata
   */
  async query(request: DataQueryRequest): Promise<DataQueryResponse> {
    const response = await fetch(`${this.baseURL}/api/data/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'Failed to query data')
    }

    return response.json()
  }

  /**
   * Get list of available tables
   * @returns Array of table schemas
   */
  async getTables(): Promise<TableSchema[]> {
    const response = await fetch(`${this.baseURL}/api/data/tables`)

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || 'Failed to get tables')
    }

    return response.json()
  }

  /**
   * Get schema for a specific table
   * @param tableName - Name of the table
   * @returns Table schema
   */
  async getTableSchema(tableName: string): Promise<TableSchema> {
    const response = await fetch(`${this.baseURL}/api/data/tables/${tableName}/schema`)

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || `Failed to get schema for table "${tableName}"`)
    }

    return response.json()
  }

  /**
   * Health check for data provider
   * @returns Health status
   */
  async healthCheck(): Promise<{ status: 'ok' | 'error', message: string }> {
    const response = await fetch(`${this.baseURL}/api/data/health`)

    if (!response.ok) {
      return {
        status: 'error',
        message: 'Data provider unavailable'
      }
    }

    return response.json()
  }
}

export const dataService = new DataService()
export default dataService
