import type { Template } from '@/models/template'
import { logger } from '@/utils/logger'

export interface TemplateValidationResult {
  passed: boolean
  errors: string[]
  warnings: string[]
}

export interface ResponsiveValidationResult {
  passed: boolean
  errors: string[]
  warnings: string[]
  mobileScore: number // 0-100, higher is better
}

/**
 * Validate that generated code follows template structure
 * 
 * Checks:
 * 1. Required component slots are present with correct components
 * 2. Components are from Syncfusion (not native HTML)
 * 3. Container layout is respected
 * 4. CSS classes are used instead of inline styles
 */
export async function validateTemplateCompliance(
  tsxCode: string,
  template: Template | null
): Promise<TemplateValidationResult> {
  const errors: string[] = []
  const warnings: string[] = []
  
  // If no template specified, skip validation
  if (!template) {
    return { passed: true, errors: [], warnings: [] }
  }
  
  try {
    logger.info('Validating template compliance', { 
      templateId: template.id,
      templateName: template.name 
    })
    
    // Check required slots with more robust component detection
    for (const slot of template.structure.slots.filter(s => s.required)) {
      if (!slot.componentTypes || slot.componentTypes.length === 0) {
        continue
      }
      
      // Check if ANY of the suggested components are present
      const componentUsage = slot.componentTypes.map(componentType => {
        // Check for JSX usage: <ComponentName or <ComponentName>
        const jsxPattern = new RegExp(`<${componentType}[\\s>]`, 'g')
        const matches = tsxCode.match(jsxPattern)
        return {
          component: componentType,
          count: matches ? matches.length : 0
        }
      })
      
      const totalUsage = componentUsage.reduce((sum, c) => sum + c.count, 0)
      
      if (totalUsage === 0) {
        errors.push(
          `TEMPLATE VIOLATION: Missing required slot "${slot.name}". ` +
          `Expected one of: ${slot.componentTypes.join(', ')}. ` +
          `No matching components found in generated code.`
        )
      } else {
        // Log which components were found
        const foundComponents = componentUsage.filter(c => c.count > 0)
        logger.info(`Slot "${slot.name}" satisfied`, { 
          foundComponents: foundComponents.map(c => `${c.component} (${c.count}x)`)
        })
      }
    }
    
    // Check for native HTML form elements (CRITICAL - Syncfusion-only violation)
    const nativeFormElements = ['<input', '<button', '<select', '<textarea', '<form']
    const foundNativeElements: string[] = []
    
    for (const element of nativeFormElements) {
      if (tsxCode.includes(element)) {
        foundNativeElements.push(element.slice(1)) // Remove '<'
      }
    }
    
    if (foundNativeElements.length > 0) {
      errors.push(
        `SYNCFUSION VIOLATION: Found native HTML elements: ${foundNativeElements.join(', ')}. ` +
        `Use Syncfusion components instead (TextBoxComponent, ButtonComponent, DropDownListComponent).`
      )
    }
    
    // Check container layout hints if specified
    if (template.structure.containerLayout) {
      const layoutHints: Record<string, string[]> = {
        horizontal: ['flexDirection: "row"', 'flex-direction: row', 'display: "flex"', 'display: flex', 'flex-direction:row'],
        vertical: ['flexDirection: "column"', 'flex-direction: column', 'display: "flex"', 'display: flex', 'flex-direction:column'],
        grid: ['display: "grid"', 'display: grid', 'GridComponent', 'gridTemplateColumns', 'grid-template-columns'],
        flex: ['display: "flex"', 'display: flex', 'flexDirection'],
      }
      
      const hints = layoutHints[template.structure.containerLayout] || []
      const hasLayoutHint = hints.some(hint => 
        tsxCode.toLowerCase().includes(hint.toLowerCase())
      )
      
      if (!hasLayoutHint) {
        warnings.push(
          `Template suggests "${template.structure.containerLayout}" layout but code doesn't clearly use it. ` +
          `Consider using CSS classes or style properties that establish this layout.`
        )
      }
    }
    
    // Check for inline styles (warn but allow - layout styles are common in React)
    const inlineStylePattern = /style=\{\{[^}]+\}\}/g
    const inlineStyleMatches = tsxCode.match(inlineStylePattern)
    
    if (inlineStyleMatches && inlineStyleMatches.length > 0) {
      warnings.push(
        `Found ${inlineStyleMatches.length} inline style(s). ` +
        `Consider using CSS classes with design tokens for better maintainability.`
      )
      
      // Log first few examples for debugging
      const examples = inlineStyleMatches.slice(0, 3)
      logger.warn('Inline styles detected', { 
        count: inlineStyleMatches.length,
        examples 
      })
    }
    
    // Check for CSS class usage (best practice)
    const hasCssClasses = /className=|cssClass=/.test(tsxCode)
    
    if (!hasCssClasses) {
      warnings.push(
        'No CSS classes found. Consider using Syncfusion CSS classes (e.g., "e-input-group", "e-primary") ' +
        'or design system classes for styling.'
      )
    }
    
    // Check for hardcoded colors (should use design tokens)
    const colorPattern = /#[0-9a-f]{6}|#[0-9a-f]{3}\b|rgb\(|rgba\(/gi
    const colorMatches = tsxCode.match(colorPattern)
    
    if (colorMatches && colorMatches.length > 0) {
      warnings.push(
        `Found ${colorMatches.length} hardcoded color(s): ${colorMatches.slice(0, 3).join(', ')}${colorMatches.length > 3 ? '...' : ''}. ` +
        `Use design tokens instead (e.g., var(--sf-primary), var(--sf-text-secondary))`
      )
    }
    
    // Check for hardcoded spacing (should use design system)
    const spacingPattern = /(?:margin|padding|gap|width|height):\s*["']?\d+px/gi
    const spacingMatches = tsxCode.match(spacingPattern)
    
    if (spacingMatches && spacingMatches.length > 5) {
      warnings.push(
        `Found ${spacingMatches.length} hardcoded spacing value(s). ` +
        `Consider using design system spacing scale (e.g., var(--spacing-2), var(--spacing-4))`
      )
    }
    
    // Check optional slots (warnings only)
    for (const slot of template.structure.slots.filter(s => !s.required)) {
      if (!slot.componentTypes || slot.componentTypes.length === 0) {
        continue
      }
      
      const hasSlot = slot.componentTypes.some(componentType => {
        const jsxPattern = new RegExp(`<${componentType}[\\s>]`, 'g')
        return jsxPattern.test(tsxCode)
      })
      
      if (!hasSlot) {
        warnings.push(
          `Optional slot "${slot.name}" not found. Consider using: ${slot.componentTypes.join(', ')}`
        )
      }
    }
    
    logger.info('Template validation complete', { 
      passed: errors.length === 0,
      errorCount: errors.length,
      warningCount: warnings.length 
    })
    
  } catch (error) {
    logger.error('Template validation error', error)
    errors.push(`Template validation failed: ${error instanceof Error ? error.message : String(error)}`)
  }
  
  return {
    passed: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Check if code uses hardcoded values instead of design tokens
 * 
 * NOTE: This is now integrated into validateTemplateCompliance()
 * Kept for backward compatibility
 */
export function validateDesignTokenUsage(tsxCode: string): TemplateValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  
  // Inline styles - warn but don't block (layout styles are common in React)
  const inlineStylePattern = /style=\{\{[^}]+\}\}/g
  const styleMatches = tsxCode.match(inlineStylePattern)
  if (styleMatches && styleMatches.length > 0) {
    warnings.push(
      `Found ${styleMatches.length} inline style(s). ` +
      `Consider using CSS classes with design tokens for better maintainability.`
    )
  }
  
  // Check for hardcoded colors
  const colorPattern = /#[0-9a-f]{6}|#[0-9a-f]{3}\b|rgb\(|rgba\(/gi
  const colorMatches = tsxCode.match(colorPattern)
  if (colorMatches && colorMatches.length > 0) {
    warnings.push(
      `Found ${colorMatches.length} hardcoded color(s). Use design tokens (e.g., var(--sf-primary)).`
    )
  }
  
  // Check for hardcoded spacing values
  const spacingPattern = /(?:margin|padding):\s*["']?\d+px/gi
  const spacingMatches = tsxCode.match(spacingPattern)
  if (spacingMatches && spacingMatches.length > 0) {
    warnings.push(
      `Found ${spacingMatches.length} hardcoded spacing value(s). Use design system spacing scale.`
    )
  }
  
  return {
    passed: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Validate responsive design patterns
  const colorPattern = /#[0-9a-f]{6}|#[0-9a-f]{3}\b|rgb\(|rgba\(/gi
  const colorMatches = tsxCode.match(colorPattern)
  if (colorMatches && colorMatches.length > 0) {
    warnings.push(
      `Found ${colorMatches.length} hardcoded color(s). Consider using design tokens instead.`
    )
  }
  
  // Check for inline styles (anti-pattern for Syncfusion components)
  const inlineStylePattern = /style=\{\{[^}]+\}\}/g
  const styleMatches = tsxCode.match(inlineStylePattern)
  if (styleMatches && styleMatches.length > 0) {
    errors.push(
      `Found ${styleMatches.length} inline style(s). Use CSS classes with design tokens instead.`
    )
  }
  
  // Check for hardcoded spacing values
  const spacingPattern = /(?:margin|padding):\s*["']?\d+px/gi
  const spacingMatches = tsxCode.match(spacingPattern)
  if (spacingMatches && spacingMatches.length > 0) {
    warnings.push(
      `Found ${spacingMatches.length} hardcoded spacing value(s). Use design system spacing scale.`
    )
  }
  
  return {
    passed: errors.length === 0,
    errors,
    warnings,
  }
}

/**
 * Validate responsive design patterns
 * 
 * Checks for:
 * 1. Syncfusion responsive APIs (enableAdaptiveUI, responsive widths)
 * 2. CSS Grid auto-fit patterns
 * 3. Fixed width anti-patterns
 * 4. Mobile-friendly component usage
 * 5. Responsive layout patterns
 */
export function validateResponsiveDesign(tsxCode: string): ResponsiveValidationResult {
  const errors: string[] = []
  const warnings: string[] = []
  let mobileScore = 100 // Start at 100, deduct points for issues
  
  try {
    logger.info('Validating responsive design patterns')
    
    // Check 1: GridComponent should use enableAdaptiveUI (critical for mobile)
    const hasGridComponent = /<GridComponent/i.test(tsxCode)
    if (hasGridComponent) {
      const hasEnableAdaptiveUI = /enableAdaptiveUI\s*=\s*\{true\}/i.test(tsxCode)
      if (!hasEnableAdaptiveUI) {
        warnings.push(
          'RESPONSIVE: GridComponent found without enableAdaptiveUI={true}. ' +
          'This prop is critical for mobile-friendly grids.'
        )
        mobileScore -= 20
      } else {
        logger.info('GridComponent uses enableAdaptiveUI - good for mobile')
      }
    }
    
    // Check 2: Fixed pixel widths without maxWidth (anti-pattern)
    const fixedWidthPattern = /width:\s*["']?\d{3,}px["']?(?![^}]*maxWidth)/gi
    const fixedWidthMatches = tsxCode.match(fixedWidthPattern)
    if (fixedWidthMatches && fixedWidthMatches.length > 0) {
      warnings.push(
        `RESPONSIVE: Found ${fixedWidthMatches.length} fixed pixel width(s) without maxWidth. ` +
        'Use percentage widths (width: "100%", maxWidth: "1200px") for responsive design.'
      )
      mobileScore -= 15 * Math.min(fixedWidthMatches.length, 3) // Cap penalty at 45
    }
    
    // Check 3: CSS Grid auto-fit pattern (best practice)
    const hasAutoFit = /gridTemplateColumns:\s*["']repeat\(auto-fit,\s*minmax/i.test(tsxCode)
    if (/display:\s*["']grid["']/i.test(tsxCode) && !hasAutoFit) {
      warnings.push(
        'RESPONSIVE: CSS Grid detected but not using auto-fit pattern. ' +
        'Consider: gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" for mobile stacking.'
      )
      mobileScore -= 10
    } else if (hasAutoFit) {
      logger.info('CSS Grid uses auto-fit pattern - excellent for responsive')
    }
    
    // Check 4: Flexbox with flexWrap (mobile-friendly)
    const hasFlexDisplay = /display:\s*["']flex["']/i.test(tsxCode)
    if (hasFlexDisplay) {
      const hasFlexWrap = /flexWrap:\s*["']wrap["']/i.test(tsxCode)
      if (!hasFlexWrap) {
        warnings.push(
          'RESPONSIVE: Flexbox detected without flexWrap: "wrap". ' +
          'Items may overflow on mobile. Consider adding flex-wrap for stacking.'
        )
        mobileScore -= 10
      }
    }
    
    // Check 5: DialogComponent responsive width
    const hasDialog = /<DialogComponent/i.test(tsxCode)
    if (hasDialog) {
      const hasPercentageWidth = /width\s*=\s*["'](\d{1,2}%|90%|95%|100%)["']/i.test(tsxCode)
      if (!hasPercentageWidth) {
        warnings.push(
          'RESPONSIVE: DialogComponent should use percentage width (e.g., width="90%") ' +
          'for mobile compatibility instead of fixed pixel values.'
        )
        mobileScore -= 10
      }
    }
    
    // Check 6: ChartComponent responsive sizing
    const hasChart = /<ChartComponent/i.test(tsxCode)
    if (hasChart) {
      const hasResponsiveChartWidth = /width\s*=\s*["'](100%|\\d{1,2}%)["']/i.test(tsxCode)
      if (!hasResponsiveChartWidth) {
        warnings.push(
          'RESPONSIVE: ChartComponent should use percentage width (e.g., width="100%") ' +
          'for responsive rendering across devices.'
        )
        mobileScore -= 10
      }
    }
    
    // Check 7: Hardcoded small dimensions (may break mobile)
    const tinyDimensionPattern = /(?:width|height|minWidth|minHeight):\s*["']?\d{1,2}px["']?/gi
    const tinyDimensions = tsxCode.match(tinyDimensionPattern)
    if (tinyDimensions && tinyDimensions.length > 5) {
      warnings.push(
        'RESPONSIVE: Many hardcoded small dimensions found. ' +
        'This may cause layout issues on different screen sizes.'
      )
      mobileScore -= 5
    }
    
    // Check 8: Mobile-first positive patterns
    let positivePatterns = 0
    if (/minWidth:\s*["']?\d+px["']?/i.test(tsxCode)) positivePatterns++
    if (/maxWidth:\s*["']?\d+px["']?/i.test(tsxCode)) positivePatterns++
    if (/flex:\s*["']1\s+1\s+\d+px["']/i.test(tsxCode)) positivePatterns++ // flex-basis pattern
    
    if (positivePatterns >= 2) {
      logger.info('Found mobile-first responsive patterns', { count: positivePatterns })
    }
    
    // Cap score at 0-100
    mobileScore = Math.max(0, Math.min(100, mobileScore))
    
    logger.info('Responsive validation complete', {
      mobileScore,
      errorCount: errors.length,
      warningCount: warnings.length
    })
    
    return {
      passed: errors.length === 0,
      errors,
      warnings,
      mobileScore
    }
    
  } catch (error) {
    logger.error('Responsive validation failed', { error })
    errors.push(`Responsive validation failed: ${error instanceof Error ? error.message : String(error)}`)
    
    return {
      passed: false,
      errors,
      warnings,
      mobileScore: 0
    }
  }
}
