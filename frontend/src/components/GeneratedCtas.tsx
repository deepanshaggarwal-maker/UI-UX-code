import type React from 'react'
import { useCallback } from 'react'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'

/**
 * CTA Event Payload Interface
 * 
 * Defines the structure of CTA events emitted by generated screens.
 */
export interface CTAEventPayload {
  eventType: 'navigate' | 'refine' | 'data'
  targetIntent: string
  contextData: Record<string, unknown>
  componentName: string
  metadata?: {
    timestamp?: string
    traceId?: string
    source?: string
  }
}

/**
 * Helper function to emit CTA events
 * 
 * Generated components can use this to dispatch CTA events.
 */
export function emitCTAEvent(payload: Omit<CTAEventPayload, 'metadata'>): void {
  const event = new CustomEvent<CTAEventPayload>('cta-event', {
    bubbles: true,
    detail: {
      ...payload,
      metadata: {
        timestamp: new Date().toISOString(),
      },
    },
  })
  
  window.dispatchEvent(event)
}

/**
 * CTAButton Component
 * 
 * A Syncfusion button that emits CTA events when clicked.
 * 
 * Example usage in generated components:
 * ```tsx
 * <CTAButton
 *   eventType="navigate"
 *   targetIntent="Show details for customer {name}"
 *   contextData={{ customerId: '123', customerName: 'Acme Corp' }}
 *   componentName="CustomerList"
 * >
 *   View Details
 * </CTAButton>
 * ```
 */
export interface CTAButtonProps {
  children: React.ReactNode
  eventType: 'navigate' | 'refine' | 'data'
  targetIntent: string
  contextData: Record<string, unknown>
  componentName: string
  cssClass?: string
  isPrimary?: boolean
  disabled?: boolean
}

export function CTAButton({
  children,
  eventType,
  targetIntent,
  contextData,
  componentName,
  cssClass = 'e-primary',
  isPrimary = true,
  disabled = false,
}: CTAButtonProps): React.ReactNode {
  const handleClick = () => {
    emitCTAEvent({
      eventType,
      targetIntent,
      contextData,
      componentName,
    })
  }
  
  return (
    <ButtonComponent
      onClick={handleClick}
      cssClass={cssClass}
      isPrimary={isPrimary}
      disabled={disabled}
    >
      {children}
    </ButtonComponent>
  )
}

/**
 * CTALink Component
 * 
 * A clickable link-styled element that emits CTA events.
 * 
 * Example usage:
 * ```tsx
 * <CTALink
 *   eventType="navigate"
 *   targetIntent="Show order details"
 *   contextData={{ orderId: order.id }}
 *   componentName="OrderList"
 * >
 *   Order #{order.id}
 * </CTALink>
 * ```
 */
export interface CTALinkProps {
  children: React.ReactNode
  eventType: 'navigate' | 'refine' | 'data'
  targetIntent: string
  contextData: Record<string, unknown>
  componentName: string
  className?: string
}

export function CTALink({
  children,
  eventType,
  targetIntent,
  contextData,
  componentName,
  className = 'e-link',
}: CTALinkProps): React.ReactNode {
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    
    emitCTAEvent({
      eventType,
      targetIntent,
      contextData,
      componentName,
    })
  }
  
  return (
    <a
      href="#"
      onClick={handleClick}
      className={className}
    >
      {children}
    </a>
  )
}

/**
 * useCTAEmitter Hook
 * 
 * Hook for emitting CTA events from generated components.
 * 
 * Example usage:
 * ```tsx
 * function GeneratedList() {
 *   const emitCTA = useCTAEmitter('GeneratedList')
 *   
 *   const handleViewDetails = (item: any) => {
 *     emitCTA({
 *       eventType: 'navigate',
 *       targetIntent: `Show details for ${item.name}`,
 *       contextData: { itemId: item.id, ...item },
 *     })
 *   }
 *   
 *   // ... rest of component
 * }
 * ```
 */
export function useCTAEmitter(componentName: string) {
  return useCallback(
    (payload: Omit<CTAEventPayload, 'componentName' | 'metadata'>) => {
      emitCTAEvent({
        ...payload,
        componentName,
      })
    },
    [componentName]
  )
}

/**
 * Example: Grid action button with CTA
 * 
 * This shows how to integrate CTAs with Syncfusion Grid actions.
 */
export function GridCTAAction({
  row,
  eventType = 'navigate',
  targetIntent,
  contextDataExtractor,
  componentName,
  label = 'View',
}: {
  row: any
  eventType?: 'navigate' | 'refine' | 'data'
  targetIntent: string | ((row: any) => string)
  contextDataExtractor: (row: any) => Record<string, unknown>
  componentName: string
  label?: string
}): React.ReactNode {
  const intent = typeof targetIntent === 'function' ? targetIntent(row) : targetIntent
  const contextData = contextDataExtractor(row)
  
  return (
    <CTAButton
      eventType={eventType}
      targetIntent={intent}
      contextData={contextData}
      componentName={componentName}
      cssClass="e-small e-outline"
      isPrimary={false}
    >
      {label}
    </CTAButton>
  )
}
