import { getDatabase } from '../db/sqlite'
import { GenerationRequest, GenerationResult } from '@/models/generation'
import { randomUUID } from 'crypto'
import { GenerationStatus } from '@/models/schemas'

export function createGenerationRequest(data: {
  prompt: string
  templateId?: string
  figma?: { fileUrl: string; frameIdOrName: string }
  traceId: string
  parentRequestId?: string
  ctaContext?: Record<string, unknown>
  navigationPath?: string[]
}): GenerationRequest {
  const db = getDatabase()
  const now = new Date().toISOString()
  const id = randomUUID()
  
  const request: GenerationRequest = {
    id,
    prompt: data.prompt,
    templateId: data.templateId,
    figma: data.figma,
    status: 'queued',
    traceId: data.traceId,
    createdAt: now,
    parentRequestId: data.parentRequestId,
    ctaContext: data.ctaContext,
    navigationPath: data.navigationPath,
  }
  
  const stmt = db.prepare(`
    INSERT INTO generation_requests 
    (id, prompt, template_id, figma_ref, status, trace_id, created_at, parent_request_id, cta_context, navigation_path)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  
  stmt.run(
    request.id,
    request.prompt,
    request.templateId || null,
    request.figma ? JSON.stringify(request.figma) : null,
    request.status,
    request.traceId,
    request.createdAt,
    request.parentRequestId || null,
    request.ctaContext ? JSON.stringify(request.ctaContext) : null,
    request.navigationPath ? JSON.stringify(request.navigationPath) : null,
  )
  
  return request
}

export function updateGenerationStatus(
  id: string,
  status: GenerationStatus,
  completedAt?: string,
): void {
  const db = getDatabase()
  
  if (completedAt) {
    db.prepare('UPDATE generation_requests SET status = ?, completed_at = ? WHERE id = ?')
      .run(status, completedAt, id)
  } else {
    db.prepare('UPDATE generation_requests SET status = ? WHERE id = ?')
      .run(status, id)
  }
}

export function getGenerationRequest(id: string): GenerationRequest | null {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM generation_requests WHERE id = ?').get(id)
  
  if (!row) return null
  
  return {
    id: (row as any).id,
    prompt: (row as any).prompt,
    templateId: (row as any).template_id,
    figma: (row as any).figma_ref ? JSON.parse((row as any).figma_ref) : undefined,
    status: (row as any).status,
    traceId: (row as any).trace_id,
    createdAt: (row as any).created_at,
    completedAt: (row as any).completed_at,
    parentRequestId: (row as any).parent_request_id,
    ctaContext: (row as any).cta_context ? JSON.parse((row as any).cta_context) : undefined,
    navigationPath: (row as any).navigation_path ? JSON.parse((row as any).navigation_path) : undefined,
  }
}

export function saveGenerationResult(result: GenerationResult): void {
  const db = getDatabase()
  
  const stmt = db.prepare(`
    INSERT INTO generation_results 
    (request_id, component_name, tsx_code, imports, metadata, validation, ui)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)
  
  stmt.run(
    result.requestId,
    result.componentName,
    result.tsxCode,
    JSON.stringify(result.imports),
    JSON.stringify(result.metadata),
    JSON.stringify(result.validation),
    JSON.stringify(result.ui || []),
  )
}

export function getGenerationResult(requestId: string): GenerationResult | null {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM generation_results WHERE request_id = ?').get(requestId)
  
  if (!row) return null
  
  return {
    requestId: (row as any).request_id,
    componentName: (row as any).component_name,
    tsxCode: (row as any).tsx_code,
    imports: JSON.parse((row as any).imports),
    metadata: JSON.parse((row as any).metadata),
    validation: JSON.parse((row as any).validation),
    ui: (row as any).ui ? JSON.parse((row as any).ui) : [],
  }
}

/**
 * Get navigation history for a request
 * Returns the chain of parent requests leading to this request
 */
export function getNavigationHistory(requestId: string): GenerationRequest[] {
  const history: GenerationRequest[] = []
  let currentId: string | undefined = requestId
  
  while (currentId) {
    const request = getGenerationRequest(currentId)
    if (!request) break
    
    history.unshift(request) // Add to beginning to maintain order
    currentId = request.parentRequestId
  }
  
  return history
}

/**
 * Get child requests (follow-on generations triggered by CTAs)
 */
export function getChildRequests(parentRequestId: string): GenerationRequest[] {
  const db = getDatabase()
  const rows = db.prepare(
    'SELECT * FROM generation_requests WHERE parent_request_id = ? ORDER BY created_at ASC'
  ).all(parentRequestId)
  
  return rows.map((row: any) => ({
    id: row.id,
    prompt: row.prompt,
    templateId: row.template_id,
    figma: row.figma_ref ? JSON.parse(row.figma_ref) : undefined,
    status: row.status,
    traceId: row.trace_id,
    createdAt: row.created_at,
    completedAt: row.completed_at,
    parentRequestId: row.parent_request_id,
    ctaContext: row.cta_context ? JSON.parse(row.cta_context) : undefined,
    navigationPath: row.navigation_path ? JSON.parse(row.navigation_path) : undefined,
  }))
}
