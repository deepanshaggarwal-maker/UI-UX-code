// Tool result helper types

export interface ToolSuccess<T = unknown> {
  success: true
  data: T
}

export interface ToolError {
  success: false
  error: string
  details?: unknown
}

export type ToolResult<T = unknown> = ToolSuccess<T> | ToolError

export function toolSuccess<T>(data: T): ToolSuccess<T> {
  return { success: true, data }
}

export function toolError(error: string, details?: unknown): ToolError {
  return { success: false, error, details }
}
