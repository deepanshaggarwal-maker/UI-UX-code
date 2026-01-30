import { DynamicStructuredTool } from '@langchain/core/tools'
import { z } from 'zod'
import { logger } from '../../utils/logger'
import { getDataProvider } from '../../utils/dataProviderFactory'
import { DataQueryRequestSchema } from '../../models/dataQuery'

/**
 * Data Query Tool for Agent
 * 
 * Allows the agent to query data from backend tables.
 * Uses data provider abstraction (MockDataProvider or DataFabricProvider).
 * 
 * Usage in agent:
 * - User: "Create a dashboard showing work orders"
 * - Agent: Calls queryData tool with table='work_orders'
 * - Agent: Receives rows + schema
 * - Agent: Generates DataGrid component with actual data
 */

/**
 * Query Data Tool
 * Fetch data from backend tables with filters, pagination, sorting
 */
export const queryDataTool = new DynamicStructuredTool({
  name: 'queryData',
  description: 'Query data from backend tables. Returns rows and schema. Use this when generating screens that need to display data (grids, charts, lists, etc.). Supports filtering, pagination, and sorting.',
  schema: DataQueryRequestSchema,
  
  func: async (request): Promise<string> => {
    logger.info('[queryDataTool] Querying data', { 
      table: request.tableName,
      limit: request.limit 
    })

    try {
      const provider = getDataProvider()
      const response = await provider.query(request)

      const result = {
        success: true,
        data: {
          tableName: response.tableName,
          columns: response.columns,
          rowCount: response.rows.length,
          totalCount: response.totalCount,
          rows: response.rows,
          pagination: {
            limit: response.limit,
            offset: response.offset,
            hasMore: response.offset + response.rows.length < response.totalCount
          }
        },
        message: `Retrieved ${response.rows.length} rows from ${response.tableName}. Total: ${response.totalCount}. Columns: ${response.columns.map(c => `${c.name} (${c.type})`).join(', ')}.`
      }

      logger.info('[queryDataTool] Query successful', { 
        table: response.tableName,
        rowCount: response.rows.length,
        totalCount: response.totalCount 
      })

      return JSON.stringify(result, null, 2)
    } catch (error) {
      logger.error('[queryDataTool] Query failed', { 
        table: request.tableName,
        error 
      })

      return JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        message: `Failed to query table "${request.tableName}". ${error instanceof Error ? error.message : 'Please verify the table name and try again.'}`
      }, null, 2)
    }
  }
})

/**
 * List Available Tables Tool
 * Get list of all queryable tables with schemas
 */
export const listTablesTool = new DynamicStructuredTool({
  name: 'listAvailableTables',
  description: 'List all available tables that can be queried. Returns table names, columns, and row counts. Use this to discover what data is available before querying.',
  schema: z.object({}),
  
  func: async (): Promise<string> => {
    logger.info('[listTablesTool] Listing available tables')

    try {
      const provider = getDataProvider()
      const tables = await provider.getTables()

      const result = {
        success: true,
        data: {
          tableCount: tables.length,
          tables: tables.map(t => ({
            name: t.tableName,
            columns: t.columns.map(c => `${c.name} (${c.type})`),
            rowCount: t.rowCount,
            primaryKey: t.primaryKey
          }))
        },
        message: `Found ${tables.length} available tables: ${tables.map(t => t.tableName).join(', ')}.`
      }

      logger.info('[listTablesTool] Tables listed', { count: tables.length })

      return JSON.stringify(result, null, 2)
    } catch (error) {
      logger.error('[listTablesTool] Failed to list tables', { error })

      return JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        message: 'Failed to retrieve available tables.'
      }, null, 2)
    }
  }
})

/**
 * Get Table Schema Tool
 * Get detailed schema for a specific table
 */
export const getTableSchemaTool = new DynamicStructuredTool({
  name: 'getTableSchema',
  description: 'Get detailed schema for a specific table. Returns column names, types, and constraints. Use this to understand table structure before querying.',
  schema: z.object({
    tableName: z.string().min(1).describe('Name of the table to get schema for')
  }),
  
  func: async ({ tableName }): Promise<string> => {
    logger.info('[getTableSchemaTool] Getting table schema', { tableName })

    try {
      const provider = getDataProvider()
      const schema = await provider.getTableSchema(tableName)

      const result = {
        success: true,
        data: {
          tableName: schema.tableName,
          primaryKey: schema.primaryKey,
          rowCount: schema.rowCount,
          columns: schema.columns.map(c => ({
            name: c.name,
            type: c.type,
            nullable: c.nullable
          }))
        },
        message: `Table "${tableName}" has ${schema.columns.length} columns and ${schema.rowCount || 0} rows.`
      }

      logger.info('[getTableSchemaTool] Schema retrieved', { 
        tableName,
        columnCount: schema.columns.length 
      })

      return JSON.stringify(result, null, 2)
    } catch (error) {
      logger.error('[getTableSchemaTool] Failed to get schema', { 
        tableName, 
        error 
      })

      return JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        message: `Failed to get schema for table "${tableName}". ${error instanceof Error ? error.message : 'Table may not exist.'}`
      }, null, 2)
    }
  }
})

// Export tools array for agent integration
export const dataTools = [
  queryDataTool,
  listTablesTool,
  getTableSchemaTool,
]
