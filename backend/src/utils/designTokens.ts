// Design token validation helpers

const HITACHI_NEXT_TOKENS = {
  colors: [
    'primary', 'secondary', 'accent', 'neutral',
    'success', 'warning', 'error', 'info',
  ],
  spacing: ['xs', 'sm', 'md', 'lg', 'xl', '2xl'],
  typography: ['heading1', 'heading2', 'heading3', 'body', 'caption'],
}

export interface DesignTokens {
  [key: string]: unknown
}

export function validateDesignTokens(tokens: DesignTokens | undefined): string[] {
  if (!tokens) return []
  
  const warnings: string[] = []
  
  // Check if tokens reference known design system values
  Object.entries(tokens).forEach(([category, values]) => {
    if (category === 'colors' && Array.isArray(values)) {
      values.forEach(val => {
        if (typeof val === 'string' && !HITACHI_NEXT_TOKENS.colors.includes(val)) {
          warnings.push(`Unknown color token: ${val}`)
        }
      })
    }
  })
  
  return warnings
}
