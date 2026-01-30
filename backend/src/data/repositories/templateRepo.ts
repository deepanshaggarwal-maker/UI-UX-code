import Database from 'better-sqlite3'
import { v4 as uuidv4 } from 'uuid'
import type { Template, CreateTemplateRequest, UpdateTemplateRequest } from '@/models/template'
import { TemplateSchema, CreateTemplateSchema, UpdateTemplateSchema } from '@/models/template'
import { logger } from '@/utils/logger'

/**
 * Template Repository
 * 
 * Manages CRUD operations for UI generation templates.
 */
export class TemplateRepository {
  constructor(private db: Database.Database) {
    this.initSchema()
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL,
        layout TEXT NOT NULL,
        structure TEXT NOT NULL,
        prompt TEXT NOT NULL,
        example_code TEXT,
        responsive_guidelines TEXT,
        tags TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_templates_layout ON templates(layout);
      CREATE INDEX IF NOT EXISTS idx_templates_active ON templates(is_active);
      CREATE INDEX IF NOT EXISTS idx_templates_tags ON templates(tags);
    `)

    logger.info('Template repository schema initialized')
  }

  /**
   * Create a new template
   */
  create(data: CreateTemplateRequest): Template {
    const validated = CreateTemplateSchema.parse(data)
    
    const id = uuidv4()
    const now = new Date().toISOString()

    const template: Template = {
      id,
      ...validated,
      createdAt: now,
      updatedAt: now,
    }

    const stmt = this.db.prepare(`
      INSERT INTO templates (
        id, name, description, layout, structure, prompt, example_code, responsive_guidelines, tags, is_active, created_at, updated_at
      ) VALUES (
        @id, @name, @description, @layout, @structure, @prompt, @exampleCode, @responsiveGuidelines, @tags, @isActive, @createdAt, @updatedAt
      )
    `)

    stmt.run({
      id: template.id,
      name: template.name,
      description: template.description,
      layout: template.layout,
      structure: JSON.stringify(template.structure),
      prompt: template.prompt,
      exampleCode: template.exampleCode || null,
      responsiveGuidelines: template.responsiveGuidelines || null,
      tags: JSON.stringify(template.tags),
      isActive: template.isActive ? 1 : 0,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    })

    logger.info('Template created', { id: template.id, name: template.name })
    return template
  }

  /**
   * Get template by ID
   */
  findById(id: string): Template | null {
    const stmt = this.db.prepare('SELECT * FROM templates WHERE id = ?')
    const row = stmt.get(id) as any

    if (!row) {
      return null
    }

    return this.mapRowToTemplate(row)
  }

  /**
   * Get template by name
   */
  findByName(name: string): Template | null {
    const stmt = this.db.prepare('SELECT * FROM templates WHERE name = ?')
    const row = stmt.get(name) as any

    if (!row) {
      return null
    }

    return this.mapRowToTemplate(row)
  }

  /**
   * List all templates
   */
  findAll(filters?: { layout?: string; isActive?: boolean; tags?: string[] }): Template[] {
    let query = 'SELECT * FROM templates WHERE 1=1'
    const params: any[] = []

    if (filters?.layout) {
      query += ' AND layout = ?'
      params.push(filters.layout)
    }

    if (filters?.isActive !== undefined) {
      query += ' AND is_active = ?'
      params.push(filters.isActive ? 1 : 0)
    }

    if (filters?.tags && filters.tags.length > 0) {
      // Note: SQLite JSON filtering is limited, this is a simplified approach
      // For production, consider using JSON1 extension or separate tags table
      const tagFilters = filters.tags.map(() => 'tags LIKE ?').join(' OR ')
      query += ` AND (${tagFilters})`
      filters.tags.forEach(tag => params.push(`%"${tag}"%`))
    }

    query += ' ORDER BY created_at DESC'

    const stmt = this.db.prepare(query)
    const rows = stmt.all(...params) as any[]

    return rows.map(row => this.mapRowToTemplate(row))
  }

  /**
   * Update template
   */
  update(id: string, data: UpdateTemplateRequest): Template {
    const validated = UpdateTemplateSchema.parse(data)
    const existing = this.findById(id)

    if (!existing) {
      throw new Error(`Template not found: ${id}`)
    }

    const updated: Template = {
      ...existing,
      ...validated,
      updatedAt: new Date().toISOString(),
    }

    const stmt = this.db.prepare(`
      UPDATE templates SET
        name = @name,
        description = @description,
        layout = @layout,
        structure = @structure,
        prompt = @prompt,
        tags = @tags,
        is_active = @isActive,
        updated_at = @updatedAt
      WHERE id = @id
    `)

    stmt.run({
      id: updated.id,
      name: updated.name,
      description: updated.description,
      layout: updated.layout,
      structure: JSON.stringify(updated.structure),
      prompt: updated.prompt,
      tags: JSON.stringify(updated.tags),
      isActive: updated.isActive ? 1 : 0,
      updatedAt: updated.updatedAt,
    })

    logger.info('Template updated', { id: updated.id, name: updated.name })
    return updated
  }

  /**
   * Delete template
   */
  delete(id: string): boolean {
    const stmt = this.db.prepare('DELETE FROM templates WHERE id = ?')
    const result = stmt.run(id)

    const deleted = result.changes > 0
    if (deleted) {
      logger.info('Template deleted', { id })
    }

    return deleted
  }

  /**
   * Get templates by layout type
   */
  findByLayout(layout: string): Template[] {
    return this.findAll({ layout, isActive: true })
  }

  /**
   * Map database row to Template object
   */
  private mapRowToTemplate(row: any): Template {
    const template = {
      id: row.id,
      name: row.name,
      description: row.description,
      layout: row.layout,
      structure: JSON.parse(row.structure),
      prompt: row.prompt,
      exampleCode: row.example_code || undefined,
      responsiveGuidelines: row.responsive_guidelines || undefined,
      tags: JSON.parse(row.tags),
      isActive: row.is_active === 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }

    return TemplateSchema.parse(template)
  }
}
