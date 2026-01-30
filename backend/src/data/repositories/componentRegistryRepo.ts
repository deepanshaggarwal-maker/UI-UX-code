import { getDatabase } from '../db/sqlite'
import { ComponentRegistryEntry, RegisterComponent } from '@/models/componentRegistry'
import { randomUUID } from 'crypto'

export function createComponent(data: RegisterComponent): ComponentRegistryEntry {
  const db = getDatabase()
  const now = new Date().toISOString()
  const id = randomUUID()
  
  const component: ComponentRegistryEntry = {
    ...data,
    id,
    createdAt: now,
    updatedAt: now,
  }
  
  const stmt = db.prepare(`
    INSERT INTO component_registry 
    (id, library_key, component_name, import_path, props_schema, 
     usage_guidelines, design_tokens, examples, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  
  stmt.run(
    component.id,
    component.libraryKey,
    component.componentName,
    component.importPath,
    JSON.stringify(component.propsSchema),
    component.usageGuidelines || null,
    component.designTokens ? JSON.stringify(component.designTokens) : null,
    component.examples ? JSON.stringify(component.examples) : null,
    component.createdAt,
    component.updatedAt,
  )
  
  return component
}

export function listComponents(): ComponentRegistryEntry[] {
  const db = getDatabase()
  const rows = db.prepare('SELECT * FROM component_registry').all()
  
  return rows.map(row => ({
    id: (row as any).id,
    libraryKey: (row as any).library_key,
    componentName: (row as any).component_name,
    importPath: (row as any).import_path,
    propsSchema: JSON.parse((row as any).props_schema),
    usageGuidelines: (row as any).usage_guidelines,
    designTokens: (row as any).design_tokens ? JSON.parse((row as any).design_tokens) : undefined,
    examples: (row as any).examples ? JSON.parse((row as any).examples) : undefined,
    createdAt: (row as any).created_at,
    updatedAt: (row as any).updated_at,
  }))
}

export function getComponentById(id: string): ComponentRegistryEntry | null {
  const db = getDatabase()
  const row = db.prepare('SELECT * FROM component_registry WHERE id = ?').get(id)
  
  if (!row) return null
  
  return {
    id: (row as any).id,
    libraryKey: (row as any).library_key,
    componentName: (row as any).component_name,
    importPath: (row as any).import_path,
    propsSchema: JSON.parse((row as any).props_schema),
    usageGuidelines: (row as any).usage_guidelines,
    designTokens: (row as any).design_tokens ? JSON.parse((row as any).design_tokens) : undefined,
    examples: (row as any).examples ? JSON.parse((row as any).examples) : undefined,
    createdAt: (row as any).created_at,
    updatedAt: (row as any).updated_at,
  }
}
