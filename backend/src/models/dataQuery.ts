import { z } from 'zod'

/**
 * Data Query Request Schema
 * 
 * Request to query data from backend tables.
 * Agent can use this to populate generated screens with data.
 */
export const DataQueryRequestSchema = z.object({
  tableName: z.string().min(1, 'Table name is required'),
  columns: z.array(z.string()).optional().default([]),
  filters: z.record(z.string(), z.any()).optional().default({}),
  limit: z.number().int().positive().max(1000).optional().default(100),
  offset: z.number().int().nonnegative().optional().default(0),
  orderBy: z.string().optional(),
  orderDirection: z.enum(['ASC', 'DESC']).optional().default('ASC'),
})

export type DataQueryRequest = z.infer<typeof DataQueryRequestSchema>

/**
 * Data Column Schema
 * 
 * Describes a column in the result set.
 */
export const DataColumnSchema = z.object({
  name: z.string(),
  type: z.enum(['TEXT', 'INTEGER', 'REAL', 'BOOLEAN', 'DATE', 'DATETIME']),
  nullable: z.boolean().optional().default(true),
})

export type DataColumn = z.infer<typeof DataColumnSchema>

/**
 * Data Query Response Schema
 * 
 * Response containing queried data and metadata.
 */
export const DataQueryResponseSchema = z.object({
  tableName: z.string(),
  columns: z.array(DataColumnSchema),
  rows: z.array(z.record(z.string(), z.any())),
  totalCount: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
})

export type DataQueryResponse = z.infer<typeof DataQueryResponseSchema>

/**
 * Table Schema Info
 * 
 * Describes the structure of a table available for querying.
 */
export const TableSchemaSchema = z.object({
  tableName: z.string(),
  columns: z.array(DataColumnSchema),
  primaryKey: z.string().optional(),
  rowCount: z.number().int().nonnegative().optional(),
})

export type TableSchema = z.infer<typeof TableSchemaSchema>

/**
 * Data Query Error Schema
 * 
 * Error response for data query operations.
 */
export const DataQueryErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  tableName: z.string().optional(),
  details: z.string().optional(),
})

export type DataQueryError = z.infer<typeof DataQueryErrorSchema>
