import { z } from 'zod'

/**
 * CTA (Call to Action) Event Types
 * 
 * These events enable generated screens to trigger follow-on actions:
 * - navigate: Request generation of a related screen
 * - refine: Request refinement of current screen
 * - data: Request data fetch/update
 */
export const CTAEventTypeSchema = z.enum(['navigate', 'refine', 'data'])

/**
 * CTA Event Payload
 * 
 * Emitted by generated screens to trigger follow-on generation or actions.
 * Example: A list screen emits a CTA to generate a detail screen for a selected item.
 */
export const CTAEventPayloadSchema = z.object({
  /**
   * Type of CTA event
   */
  eventType: CTAEventTypeSchema,
  
  /**
   * Intent/prompt for the follow-on action
   * Examples:
   * - "Show details for customer {customerId}"
   * - "Add a filter for active users"
   * - "Fetch orders for this customer"
   */
  targetIntent: z.string().min(1),
  
  /**
   * Context data to carry forward
   * Examples:
   * - { customerId: '123', customerName: 'Acme Corp' }
   * - { filters: { status: 'active' } }
   * - { parentScreen: 'CustomerList', selection: [...] }
   */
  contextData: z.record(z.string(), z.unknown()),
  
  /**
   * Name of the component emitting this CTA (for tracing)
   */
  componentName: z.string(),
  
  /**
   * Optional metadata for tracking/debugging
   */
  metadata: z.object({
    timestamp: z.string().datetime().optional(),
    traceId: z.string().optional(),
    source: z.string().optional(),
  }).optional(),
})

/**
 * CTA Context for Generation
 * 
 * Stored with generation requests to track navigation history and context.
 */
export const CTAContextSchema = z.object({
  /**
   * ID of the parent generation request (the screen that emitted the CTA)
   */
  parentRequestId: z.string().uuid().optional(),
  
  /**
   * The CTA event that triggered this generation
   */
  ctaEvent: CTAEventPayloadSchema.optional(),
  
  /**
   * Navigation path (breadcrumb trail)
   * Example: ['Dashboard', 'CustomerList', 'CustomerDetail']
   */
  navigationPath: z.array(z.string()).default([]),
  
  /**
   * Context accumulated from parent screens
   */
  accumulatedContext: z.record(z.string(), z.unknown()).default({}),
})

// TypeScript types
export type CTAEventType = z.infer<typeof CTAEventTypeSchema>
export type CTAEventPayload = z.infer<typeof CTAEventPayloadSchema>
export type CTAContext = z.infer<typeof CTAContextSchema>

// Validation helpers
export function validateCTAEvent(data: unknown): CTAEventPayload {
  return CTAEventPayloadSchema.parse(data)
}

export function validateCTAContext(data: unknown): CTAContext {
  return CTAContextSchema.parse(data)
}

/**
 * Navigation State Entry
 * 
 * Tracks a single screen in the navigation history.
 */
export const NavigationStateEntrySchema = z.object({
  requestId: z.string().uuid(),
  componentName: z.string(),
  intent: z.string(),
  timestamp: z.string().datetime(),
  contextData: z.record(z.string(), z.unknown()).default({}),
})

export type NavigationStateEntry = z.infer<typeof NavigationStateEntrySchema>
