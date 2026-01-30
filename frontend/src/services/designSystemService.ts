import { httpClient } from './httpClient'

export interface HitachiDesignSystem {
  version: string
  lastUpdated: string
  designSystem: {
    name: string
    description: string
    documentation?: string
  }
  colorTokens: Record<string, Record<string, string>>
  spacing: {
    description: string
    units: Record<string, string>
  }
  breakpoints: {
    description: string
    values: Record<string, {
      minWidth: string
      gutter: string
      columns: number
    }>
  }
  icons: {
    description: string
    package: string
    sizes: Record<string, string>
    spriteUrl: string
    availableIcons: string[]
  }
  layoutComponents: Record<string, any>
  stylingApproach: {
    primary: string
    description: string
    alternative?: string
    prohibitions: string[]
  }
  utilityClasses: {
    description: string
    examples: Record<string, Record<string, string>>
  }
  componentStyling: Record<string, any>
  codeGenerationRules: {
    dataFetching: any
    styling: any
    layout: any
    colorUsage: any
    accessibility: any
  }
  validationRules: {
    colorValidation: {
      allowed: string[]
      pattern: string
    }
    spacingValidation: {
      allowed: string[]
      pattern: string
    }
    breakpointValidation: {
      allowed: string[]
      pattern: string
    }
  }
}

/**
 * Get the current Hitachi Design System configuration
 */
export async function getDesignSystem(): Promise<HitachiDesignSystem> {
  const response = await httpClient.get<{ data: HitachiDesignSystem }>('/design-system')
  return response.data
}

/**
 * Update the Hitachi Design System configuration
 */
export async function updateDesignSystem(
  updates: Partial<HitachiDesignSystem>
): Promise<HitachiDesignSystem> {
  const response = await httpClient.put<{ data: HitachiDesignSystem }>(
    '/design-system',
    updates
  )
  return response.data
}

/**
 * Reset the design system to default values
 */
export async function resetDesignSystem(): Promise<HitachiDesignSystem> {
  const response = await httpClient.post<{ data: HitachiDesignSystem }>(
    '/design-system/reset',
    { confirm: 'RESET' }
  )
  return response.data
}

/**
 * Get only color tokens
 */
export async function getColorTokens(): Promise<Record<string, Record<string, string>>> {
  const response = await httpClient.get<{ data: Record<string, Record<string, string>> }>(
    '/design-system/colors'
  )
  return response.data
}

/**
 * Update color tokens
 */
export async function updateColorTokens(
  colorTokens: Record<string, Record<string, string>>
): Promise<Record<string, Record<string, string>>> {
  const response = await httpClient.put<{ data: Record<string, Record<string, string>> }>(
    '/design-system/colors',
    colorTokens
  )
  return response.data
}

/**
 * Get spacing configuration
 */
export async function getSpacing(): Promise<{
  description: string
  units: Record<string, string>
}> {
  const response = await httpClient.get<{ data: { description: string; units: Record<string, string> } }>(
    '/design-system/spacing'
  )
  return response.data
}

/**
 * Get icon configuration
 */
export async function getIcons(): Promise<{
  description: string
  package: string
  sizes: Record<string, string>
  spriteUrl: string
  availableIcons: string[]
}> {
  const response = await httpClient.get<{ 
    data: { 
      description: string
      package: string
      sizes: Record<string, string>
      spriteUrl: string
      availableIcons: string[]
    } 
  }>('/design-system/icons')
  return response.data
}
