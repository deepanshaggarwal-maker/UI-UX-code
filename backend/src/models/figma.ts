import { z } from 'zod'

// Figma Frame Request Schema
export const FigmaFrameRequestSchema = z.object({
  fileUrl: z.string().url('Must be a valid Figma file URL'),
  frameName: z.string().min(1, 'Frame name is required'),
})

export type FigmaFrameRequest = z.infer<typeof FigmaFrameRequestSchema>

// Figma Node Types
export const FigmaNodeTypeSchema = z.enum([
  'FRAME',
  'GROUP',
  'COMPONENT',
  'INSTANCE',
  'TEXT',
  'RECTANGLE',
  'ELLIPSE',
  'VECTOR',
])

export type FigmaNodeType = z.infer<typeof FigmaNodeTypeSchema>

// Figma Layout Constraint
export const FigmaLayoutConstraintSchema = z.object({
  horizontal: z.enum(['LEFT', 'RIGHT', 'CENTER', 'LEFT_RIGHT', 'SCALE']),
  vertical: z.enum(['TOP', 'BOTTOM', 'CENTER', 'TOP_BOTTOM', 'SCALE']),
})

export type FigmaLayoutConstraint = z.infer<typeof FigmaLayoutConstraintSchema>

// Figma Node Structure (simplified)
export const FigmaNodeSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: FigmaNodeTypeSchema,
  width: z.number().optional(),
  height: z.number().optional(),
  x: z.number().optional(),
  y: z.number().optional(),
  backgroundColor: z.string().optional(),
  children: z.array(z.any()).optional(), // Recursive, simplified as any
  layoutConstraint: FigmaLayoutConstraintSchema.optional(),
  layoutMode: z.enum(['NONE', 'HORIZONTAL', 'VERTICAL']).optional(),
  primaryAxisSizingMode: z.enum(['FIXED', 'AUTO']).optional(),
  counterAxisSizingMode: z.enum(['FIXED', 'AUTO']).optional(),
  paddingLeft: z.number().optional(),
  paddingRight: z.number().optional(),
  paddingTop: z.number().optional(),
  paddingBottom: z.number().optional(),
  itemSpacing: z.number().optional(),
})

export type FigmaNode = z.infer<typeof FigmaNodeSchema>

// Figma Frame Metadata Response
export const FigmaFrameMetadataSchema = z.object({
  fileKey: z.string(),
  frameName: z.string(),
  frameId: z.string().optional(),
  layout: z.object({
    width: z.number(),
    height: z.number(),
    layoutMode: z.enum(['NONE', 'HORIZONTAL', 'VERTICAL']),
  }),
  nodes: z.array(FigmaNodeSchema),
  suggestedComponents: z.array(z.string()).optional(), // Component names from registry
  suggestedLayout: z.enum(['list-detail', 'dashboard', 'form', 'wizard', 'master-detail', 'kanban', 'calendar', 'custom']).optional(),
})

export type FigmaFrameMetadata = z.infer<typeof FigmaFrameMetadataSchema>

// Figma Error Response
export const FigmaErrorSchema = z.object({
  error: z.string(),
  message: z.string(),
  status: z.number(),
})

export type FigmaError = z.infer<typeof FigmaErrorSchema>
