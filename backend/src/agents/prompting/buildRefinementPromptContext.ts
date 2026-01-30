import { buildPromptContext, PromptContext } from './buildPromptContext'
import { logger } from '@/utils/logger'

/**
 * Entry in the refinement history tracking previous modifications
 */
export interface RefinementEntry {
  timestamp: string
  originalPrompt: string
  refinementPrompt: string
  previousCode: string
  newCode: string
}

/**
 * Extended context for refinement prompts
 */
export interface RefinementPromptContext extends PromptContext {
  previousCode: string
  previousComponentName: string
  refinementGuidelines: string
  refinementHistory?: RefinementEntry[]
}

/**
 * Maximum number of refinements to keep in history for undo support
 */
export const MAX_REFINEMENT_HISTORY = 5

/**
 * Patterns that indicate the user wants to modify the existing component
 * rather than create a new one
 */
const REFINEMENT_INTENT_PATTERNS = [
  // Direct modification verbs
  /^(change|modify|update|edit|adjust|alter|tweak|fix|revise)\s/i,
  // Additive actions
  /^(add|include|insert|put|place|create)\s+(a\s+)?(new\s+)?(filter|button|column|row|chart|card|header|footer|section|field|input|dropdown|modal|sidebar|tab|menu|icon|badge|label|title|subtitle)/i,
  // Removal actions
  /^(remove|delete|hide|drop|take out|get rid of)\s/i,
  // Color/style changes
  /^(make|set)\s+(the\s+)?(it|this|that|header|footer|background|text|button|card|chart)?\s*(red|blue|green|yellow|orange|purple|pink|gray|grey|black|white|darker|lighter|bigger|smaller|bold|italic)/i,
  /color|colour|background|font|size|spacing|margin|padding|border|shadow/i,
  // Position/layout changes
  /^(move|swap|reorder|rearrange|align|center|left|right)/i,
  // Conditional phrases
  /^(can you|could you|please|would you)\s+(change|modify|update|add|remove|fix|make)/i,
  // Reference to current/existing component
  /(the|this|that|current|existing)\s+(component|screen|dashboard|page|view|chart|table|grid|card)/i,
  // Specific UI element modifications
  /(header|footer|sidebar|navbar|menu|title|subtitle|label|button|icon|badge|chart|graph|table|grid|card|panel|section)\s+(should|needs to|must|could)\s+(be|have|show|display)/i,
  // Increase/decrease patterns
  /(increase|decrease|enlarge|shrink|expand|collapse|widen|narrow)/i,
  // Replace patterns
  /^(replace|switch|swap)\s/i,
  // "Instead of" patterns
  /instead of/i,
  // Sorting/filtering requests for existing data
  /^(sort|filter|group|order)\s+(by|the)/i,
]

/**
 * Check if a prompt indicates refinement intent vs new generation
 * @param prompt - The user's prompt text
 * @param hasActiveComponent - Whether there's an active component that could be refined
 * @returns true if this appears to be a refinement request
 */
export function detectRefinementIntent(prompt: string, hasActiveComponent: boolean): boolean {
  // Can't refine if there's no active component
  if (!hasActiveComponent) {
    return false
  }

  const normalizedPrompt = prompt.trim().toLowerCase()
  
  // Check against refinement patterns
  for (const pattern of REFINEMENT_INTENT_PATTERNS) {
    if (pattern.test(normalizedPrompt)) {
      logger.debug('Detected refinement intent', { 
        prompt: prompt.substring(0, 50), 
        matchedPattern: pattern.toString() 
      })
      return true
    }
  }

  // Short prompts with an active component are likely refinements
  // (e.g., "make it blue", "add filters", "remove the chart")
  if (normalizedPrompt.length < 50 && hasActiveComponent) {
    const shortRefinementWords = ['add', 'remove', 'change', 'make', 'update', 'fix', 'move', 'swap', 'hide', 'show']
    const firstWord = normalizedPrompt.split(/\s+/)[0]
    if (shortRefinementWords.includes(firstWord)) {
      logger.debug('Detected short refinement prompt', { prompt: prompt.substring(0, 50) })
      return true
    }
  }

  return false
}

/**
 * Build prompt context specifically for refinement requests
 * Includes the previous code and refinement-specific guidelines
 */
export async function buildRefinementPromptContext(
  options: {
    previousCode: string
    previousComponentName: string
    refinementHistory?: RefinementEntry[]
    templateId?: string
  }
): Promise<RefinementPromptContext> {
  logger.info('Building refinement prompt context', {
    previousComponentName: options.previousComponentName,
    historyLength: options.refinementHistory?.length || 0,
    templateId: options.templateId,
  })

  // Get base context (design system, components, etc.)
  const baseContext = await buildPromptContext({ 
    templateId: options.templateId 
  })

  // Generate refinement-specific guidelines
  const refinementGuidelines = generateRefinementGuidelines(options.refinementHistory)

  return {
    ...baseContext,
    previousCode: options.previousCode,
    previousComponentName: options.previousComponentName,
    refinementGuidelines,
    refinementHistory: options.refinementHistory,
  }
}

/**
 * Generate guidelines specific to refinement operations
 */
function generateRefinementGuidelines(history?: RefinementEntry[]): string {
  const historyContext = history && history.length > 0
    ? `
## Previous Refinements in This Session
${history.slice(-3).map((entry, i) => `
### Refinement ${i + 1}
- Request: "${entry.refinementPrompt}"
- Made at: ${entry.timestamp}
`).join('\n')}

Consider this history when making changes - the user may want to build upon or undo previous refinements.
`
    : ''

  return `
# Refinement Guidelines - CRITICAL

You are modifying an EXISTING React component. Follow these rules strictly:

## Core Principles

1. **PRESERVE WORKING CODE**
   - Keep ALL existing functionality unless explicitly asked to remove it
   - Don't refactor code that isn't related to the user's request
   - Maintain existing variable names and data structures
   - Keep existing imports unless they're no longer needed

2. **MINIMAL CHANGES ONLY**
   - Make ONLY the changes necessary to fulfill the user's request
   - Don't "improve" or "optimize" unrelated code
   - Don't change styling that wasn't mentioned
   - Don't reorganize component structure unnecessarily

3. **MAINTAIN CONSISTENCY**
   - Use the same coding patterns already in the component
   - Match existing indentation and formatting
   - Keep the same component name and export structure
   - Follow the same state management approach

4. **PRESERVE DATA HANDLING**
   - Keep existing useFetch() calls and data sources
   - Maintain existing data transformation logic
   - Don't change API endpoints or data fetching patterns
   - Keep existing loading/error states

5. **DESIGN SYSTEM COMPLIANCE**
   - Continue using the same design tokens (ds-*, --ds-*)
   - Match existing color schemes unless asked to change
   - Maintain responsive design patterns
   - Keep accessibility features intact

## Common Refinement Patterns

### Adding a Filter
- Add filter state with useState
- Add filter UI component (DropDownListComponent)
- Apply filter to existing dataSource
- DON'T change the data fetching logic

### Changing Colors / Conditional Styling
- Update only the specific color references mentioned
- Use CSS variables: var(--ds-color-*)
- For Syncfusion components, use cssClass or style props
- **CRITICAL**: When comparing field values, ALWAYS use case-insensitive comparison:
  \`\`\`tsx
  // CORRECT: case-insensitive comparison
  const value = (props.fieldName || '').toLowerCase()
  if (value === 'urgent') bgColor = 'red'
  
  // WRONG: case-sensitive (data might be 'Urgent', 'URGENT', or 'urgent')
  if (props.fieldName === 'Urgent') bgColor = 'red'
  \`\`\`
- DON'T change unrelated styling

### Adding/Removing Columns (Grid)
- Add/remove ColumnDirective elements
- DON'T change pagination, sorting, or other grid features
- Keep existing column configurations

### Modifying Charts
- Update only the specific series or axis mentioned
- Keep existing palettes unless color change requested
- Maintain existing animations and tooltips

${historyContext}

## Output Requirements

Return the COMPLETE, UPDATED component code with your modifications applied.
- Include ALL imports (existing + any new ones needed)
- Include the FULL component function
- Include the default export
- DO NOT use placeholders like "// ... rest of component"
- DO NOT omit any existing code

The output should be a working component that can directly replace the previous version.
`.trim()
}

/**
 * Build the system prompt for refinement LLM calls
 */
export function buildRefinementSystemPrompt(context: RefinementPromptContext): string {
  return `You are an expert React developer specializing in Syncfusion component library.

## Current Component Code

The user has an existing component that you need to modify. Here is the current code:

\`\`\`tsx
${context.previousCode}
\`\`\`

## Available Components

${context.availableComponents}

## React Component Rules

${context.reactComponentRules}

## Design System Guidelines

${context.designSystemGuidelines}

## Responsive Design Guidelines

${context.responsiveDesignGuidelines}

## Styling Guidelines

${context.stylingGuidelines}

## CTA Guidelines

${context.ctaGuidelines}

## Data Fetching Guidelines

${context.dataFetchingGuidelines}

## Data Aggregation Guidelines

${context.dataAggregationGuidelines}

## Icon Guidelines

${context.iconGuidelines}

${context.dataAvailability || ''}

## REFINEMENT RULES - READ CAREFULLY

${context.refinementGuidelines}

## Output Format

Return the COMPLETE updated component wrapped in a code block:

\`\`\`tsx
// All imports here (keep existing + add new if needed)
import React, { useState, useEffect } from 'react'
// ... other imports

function GeneratedComponent() {
  // Complete component code with your modifications
  return (
    // JSX
  )
}

export default GeneratedComponent
\`\`\`

**CRITICAL**: Return the FULL component code, not just the changed parts.
`
}
