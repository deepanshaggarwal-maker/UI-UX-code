import { z } from 'zod'

// Common base schemas
export const IdSchema = z.string().uuid()
export const TimestampSchema = z.string().datetime()

// Component Library
export const ComponentLibraryKeySchema = z.enum(['syncfusion'])

export const ComponentLibrarySchema = z.object({
  id: IdSchema,
  key: ComponentLibraryKeySchema,
  displayName: z.string(),
  active: z.boolean(),
  createdAt: TimestampSchema,
})

// Component Registry Entry
export const RegisterComponentSchema = z.object({
  libraryKey: ComponentLibraryKeySchema,
  componentName: z.string().min(1),
  importPath: z.string().min(1),
  propsSchema: z.record(z.string(), z.unknown()),
  usageGuidelines: z.string().optional(),
  designTokens: z.record(z.string(), z.unknown()).optional(),
  examples: z.array(z.string()).optional(),
})

export const ComponentRegistryEntrySchema = RegisterComponentSchema.extend({
  id: IdSchema,
  createdAt: TimestampSchema,
  updatedAt: TimestampSchema,
})

// Template
export const TemplateCreateSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
  version: z.string().regex(/^\d+\.\d+\.\d+$/), // semver
  structure: z.record(z.string(), z.unknown()),
  designSystemVersion: z.string(),
})

export const TemplateSchema = TemplateCreateSchema.extend({
  id: IdSchema,
  createdAt: TimestampSchema,
})

// Generation Request
export const GenerationStatusSchema = z.enum(['queued', 'running', 'succeeded', 'failed'])

export const FigmaRefSchema = z.object({
  fileUrl: z.string().url(),
  frameIdOrName: z.string(),
})

export const GenerateScreenRequestSchema = z.object({
  prompt: z.string().min(1),
  templateId: z.string().uuid().optional(),
  figma: FigmaRefSchema.optional(),
  parentRequestId: z.string().uuid().optional(),
  ctaContext: z.record(z.string(), z.unknown()).optional(),
})

export const GenerationRequestSchema = z.object({
  id: IdSchema,
  prompt: z.string(),
  templateId: z.string().uuid().optional(),
  figma: FigmaRefSchema.optional(),
  status: GenerationStatusSchema,
  traceId: z.string(),
  createdAt: TimestampSchema,
  completedAt: TimestampSchema.optional(),
  parentRequestId: z.string().uuid().optional(),
  ctaContext: z.record(z.string(), z.unknown()).optional(),
  navigationPath: z.array(z.string()).optional(),
})

// Generation Result
export const GenerationResultSchema = z.object({
  requestId: IdSchema,
  componentName: z.string(),
  tsxCode: z.string(),
  imports: z.array(z.string()),
  metadata: z.object({
    model: z.string(),
    template: z.string().optional(),
    timestamps: z.record(z.string(), z.string()),
    cached: z.boolean().optional(),
    // Refinement metadata
    isRefinement: z.boolean().optional(),
    previousComponentName: z.string().optional(),
  }),
  validation: z.object({
    passed: z.boolean(),
    errors: z.array(z.string()),
  }),
  ui: z.array(z.record(z.string(), z.unknown())).optional(),
})

// Data Query
export const DataQueryRequestSchema = z.object({
  intent: z.string().min(1),
  filters: z.record(z.string(), z.unknown()).optional(),
})

export const DataQueryResponseSchema = z.object({
  schema: z.record(z.string(), z.unknown()),
  rows: z.array(z.record(z.string(), z.unknown())),
  metadata: z.record(z.string(), z.unknown()),
})

// Type exports
export type ComponentLibrary = z.infer<typeof ComponentLibrarySchema>
export type RegisterComponent = z.infer<typeof RegisterComponentSchema>
export type ComponentRegistryEntry = z.infer<typeof ComponentRegistryEntrySchema>
export type Template = z.infer<typeof TemplateSchema>
export type TemplateCreate = z.infer<typeof TemplateCreateSchema>
export type GenerateScreenRequest = z.infer<typeof GenerateScreenRequestSchema>
export type GenerationRequest = z.infer<typeof GenerationRequestSchema>
export type GenerationResult = z.infer<typeof GenerationResultSchema>
export type GenerationStatus = z.infer<typeof GenerationStatusSchema>
export type DataQueryRequest = z.infer<typeof DataQueryRequestSchema>
export type DataQueryResponse = z.infer<typeof DataQueryResponseSchema>
export type FigmaRef = z.infer<typeof FigmaRefSchema>
