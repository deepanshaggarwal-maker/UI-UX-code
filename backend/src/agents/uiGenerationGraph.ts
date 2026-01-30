import { StateGraph, END, Annotation } from '@langchain/langgraph'
import { typedUi, uiMessageReducer } from '@langchain/langgraph-sdk/react-ui/server'
import type ComponentMap from './agent-uis/index.js'
import crypto from 'crypto'
import { createLLM } from '@/utils/llmProvider'
import { buildPromptContext } from './prompting/buildPromptContext'
import { 
  buildRefinementPromptContext, 
  buildRefinementSystemPrompt,
  RefinementEntry,
  MAX_REFINEMENT_HISTORY 
} from './prompting/buildRefinementPromptContext'
import { validateTypeScript } from './validation/codeValidation'
import { validateSyncfusionProps } from './validation/propsValidation'
import { validateRuntimeMount } from './validation/runtimeMount'
import { validateTemplateCompliance, validateDesignTokenUsage, validateResponsiveDesign } from './validation/templateValidation'
import { logger } from '@/utils/logger'
import { loadHitachiDesignSystem } from '@/utils/hitachiDesignSystem'
import { getDatabase } from '@/data/db/sqlite'
import { TemplateRepository } from '@/data/repositories/templateRepo'
import { buildRemote } from '@/utils/services/remoteBuilder'

// Define the state for the UI generation graph
const UIGenerationState = Annotation.Root({
  prompt: Annotation<string>,
  templateId: Annotation<string | undefined>,
  figma: Annotation<{ fileUrl: string; frameIdOrName: string } | undefined>,
  disableCache: Annotation<boolean>,
  componentName: Annotation<string>,
  tsxCode: Annotation<string>,
  imports: Annotation<string[]>,
  validationErrors: Annotation<string[]>,
  validationWarnings: Annotation<string[]>,
  compiledUrl: Annotation<string | undefined>,
  remoteName: Annotation<string | undefined>,
  compilationError: Annotation<string | undefined>,
  completed: Annotation<boolean>,
  explanation: Annotation<string>,  // LLM-generated explanation for chat interface
  // Refinement support
  isRefinement: Annotation<boolean>,
  previousTsxCode: Annotation<string | undefined>,
  previousComponentName: Annotation<string | undefined>,
  originalPrompt: Annotation<string | undefined>,  // Original prompt that created the component
  refinementHistory: Annotation<RefinementEntry[]>({
    reducer: (prev, next) => {
      // Keep only the last MAX_REFINEMENT_HISTORY entries
      const combined = [...(prev || []), ...(next || [])]
      return combined.slice(-MAX_REFINEMENT_HISTORY)
    },
    default: () => [],
  }),
  // UI messages for LangGraph's LoadExternalComponent pattern
  ui: Annotation<any[]>({
    reducer: uiMessageReducer,
    default: () => [],
  }),
})

type UIGenerationStateType = typeof UIGenerationState.State

// Node: Generate UI component
async function generateUINode(state: UIGenerationStateType): Promise<Partial<UIGenerationStateType>> {
  logger.info('Generating UI component', { prompt: state.prompt, templateId: state.templateId })
  
  // Generate initial loading message from LLM
  const loadingLLM = createLLM()
  const loadingPrompt = `You are an AI assistant helping users generate UI components. The user has requested: "${state.prompt}"

Provide a brief, friendly loading message (1 sentence) to show in the chat while you work on their request. Be encouraging and professional.

Provide only the message text, no additional formatting.`
  
  const loadingResponse = await loadingLLM.invoke([
    { role: 'user', content: loadingPrompt }
  ])
  
  const loadingMessage = (loadingResponse.content as string).trim()
  
  const context = await buildPromptContext({
    templateId: state.templateId,
    figma: state.figma,
  })
  
  // Use lower temperature (0.1) for consistency and hash prompt for deterministic seed
  const llm = createLLM(undefined, {
    temperature: 0.1,
    promptForSeed: state.prompt + (state.templateId || ''), // Include template for same structure
  })
  
  const systemPrompt = `You are an expert React developer specializing in Syncfusion component library.

${context.availableComponents}

${context.reactComponentRules}

${context.designSystemGuidelines}

${context.responsiveDesignGuidelines}

${context.ctaGuidelines}

${context.dataFetchingGuidelines}

${context.dataAggregationGuidelines}

${context.stylingGuidelines}

${context.iconGuidelines}

${context.dataAvailability || ''}

Your task: Generate a complete, working React TypeScript functional component based on the user's request.

Requirements:
1. **CRITICAL**: Use ONLY Syncfusion components from the list above - NO native HTML form elements
2. **CRITICAL**: Use ONLY design system classes (ds-*) and CSS variables (--ds-*) - NO hardcoded colors or spacing
3. **CRITICAL**: Data tables/grids MUST have allowSorting={true} enabled by default - sorting is a standard UX expectation for tabular data
4. Return ONLY valid TypeScript/React code
5. Include all necessary Syncfusion imports (including Sort service when using allowSorting)
6. Use proper TypeScript types
7. Follow ALL guidelines above (design system, responsive, data fetching, styling, CTAs)
8. Make the component accessible (WCAG 2.1 AA)
9. Return the component as a single default export

Format your response as:
\`\`\`tsx
// imports here
import React from 'react'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { GridComponent, ColumnsDirective, ColumnDirective, Inject, Page, Sort } from '@syncfusion/ej2-react-grids'

function GeneratedComponent() {
  // component code here
  return (
    <div className="ds-container ds-p-md">
      <ButtonComponent cssClass="e-primary">
        Click Me
      </ButtonComponent>
      
      <GridComponent 
        dataSource={data}
        allowPaging={true}
        allowSorting={true}
        enableAdaptiveUI={true}
      >
        <Inject services={[Page, Sort]} />
        <ColumnsDirective>
          <ColumnDirective field="id" headerText="ID" />
        </ColumnsDirective>
      </GridComponent>
    </div>
  )
}

export default GeneratedComponent
\`\`\`

**CRITICAL REMINDERS**:
- Use Syncfusion's native classes: e-primary, e-success, e-warning, e-danger (automatically themed)
- Use CSS variables for custom styling: var(--ds-color-primary), var(--ds-color-text)
- Use ds-p-md, ds-m-sm utility classes for spacing on custom elements
- Always inject required services in Syncfusion components
- For charts: Set palettes prop with CSS variables: palettes={['var(--ds-color-primary)', 'var(--ds-color-positive)']}
- Syncfusion components are automatically themed - no custom cssClass needed for colors
- **NEVER use decorative divider lines** (like \`-----\` or \`=====\`) anywhere in your code - they cause syntax errors even in comments
- Use simple comment syntax only: \`// Comment text\` or \`/* Comment */\`
`

  const response = await llm.invoke([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: state.prompt },
  ])
  
  const code = extractCodeFromResponse(response.content as string)
  const imports = extractImportsFromCode(code)
  
  // Generate deterministic component name based on prompt hash + design system version
  // When cache is disabled, add random suffix to ensure uniqueness
  const designSystem = loadHitachiDesignSystem()
  const promptHash = crypto
    .createHash('sha256')
    .update(state.prompt + (state.templateId || '') + (state.figma?.frameIdOrName || ''))
    .digest('hex')
    .substring(0, 12)
  const dsVersion = designSystem.version.replace(/\./g, '_')
  
  let componentName: string
  if (state.disableCache) {
    // Cache disabled - add random suffix for uniqueness
    const randomSuffix = Math.random().toString(36).substring(2, 9)
    componentName = `Generated_${promptHash}_v${dsVersion}_${randomSuffix}`
    logger.info('Component generated with cache disabled', { componentName, promptHash, dsVersion, randomSuffix })
  } else {
    // Cache enabled - use deterministic name for reusability
    componentName = `Generated_${promptHash}_v${dsVersion}`
    logger.info('Component generated with cache enabled', { componentName, promptHash, dsVersion })
  }
  
  return {
    componentName,
    tsxCode: code,
    imports,
    explanation: loadingMessage,  // LLM-generated loading message
    originalPrompt: state.prompt,  // Track original prompt for refinement history
  }
}

// Node: Refine existing UI component
async function refineUINode(state: UIGenerationStateType): Promise<Partial<UIGenerationStateType>> {
  logger.info('Refining UI component', { 
    refinementPrompt: state.prompt, 
    previousComponentName: state.previousComponentName,
    historyLength: state.refinementHistory?.length || 0
  })
  
  // Validate we have previous code to refine
  if (!state.previousTsxCode) {
    logger.error('Cannot refine without previous code')
    throw new Error('previousTsxCode is required for refinement')
  }
  
  // Generate loading message for refinement
  const loadingLLM = createLLM()
  const loadingPrompt = `You are an AI assistant helping users modify UI components. The user wants to modify their existing component with: "${state.prompt}"

Provide a brief, friendly loading message (1 sentence) acknowledging their modification request. Be specific about what you're going to change.

Provide only the message text, no additional formatting.`
  
  const loadingResponse = await loadingLLM.invoke([
    { role: 'user', content: loadingPrompt }
  ])
  
  const loadingMessage = (loadingResponse.content as string).trim()
  
  // Build refinement-specific context
  const context = await buildRefinementPromptContext({
    previousCode: state.previousTsxCode,
    previousComponentName: state.previousComponentName || 'GeneratedComponent',
    refinementHistory: state.refinementHistory,
    templateId: state.templateId,
  })
  
  // Build the refinement system prompt
  const systemPrompt = buildRefinementSystemPrompt(context)
  
  // Use lower temperature for consistency
  const llm = createLLM(undefined, {
    temperature: 0.1,
    promptForSeed: state.prompt + state.previousTsxCode.substring(0, 100),
  })
  
  const response = await llm.invoke([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Please modify the component as follows: ${state.prompt}` },
  ])
  
  const code = extractCodeFromResponse(response.content as string)
  const imports = extractImportsFromCode(code)
  
  // For refinements, we reuse the previous component name to overwrite
  // This keeps the UI clean and avoids orphan components
  const componentName = state.previousComponentName || `Refined_${Date.now()}`
  
  logger.info('Component refined', { 
    componentName, 
    originalCodeLength: state.previousTsxCode.length,
    newCodeLength: code.length
  })
  
  // Create refinement history entry
  const refinementEntry: RefinementEntry = {
    timestamp: new Date().toISOString(),
    originalPrompt: state.originalPrompt || 'Initial generation',
    refinementPrompt: state.prompt,
    previousCode: state.previousTsxCode,
    newCode: code,
  }
  
  return {
    componentName,
    tsxCode: code,
    imports,
    explanation: loadingMessage,
    refinementHistory: [refinementEntry],  // Will be merged by reducer
  }
}

// Node: Validate generated code
async function validateNode(state: UIGenerationStateType, config: any): Promise<Partial<UIGenerationStateType>> {
  logger.info('Validating generated code')
  
  const errors: string[] = []
  const warnings: string[] = []
  
  // Get template for validation if specified
  let template = null
  if (state.templateId) {
    try {
      const db = getDatabase()
      const templateRepo = new TemplateRepository(db)
      template = templateRepo.findById(state.templateId)
    } catch (error) {
      logger.warn('Failed to load template for validation', { templateId: state.templateId, error })
    }
  }
  
  // Run all validations in parallel
  const [tsResult, propsResult, mountResult, templateResult, designTokenResult, responsiveResult] = await Promise.all([
    validateTypeScript(state.tsxCode),
    validateSyncfusionProps(state.tsxCode),
    validateRuntimeMount(state.tsxCode),
    validateTemplateCompliance(state.tsxCode, template),
    validateDesignTokenUsage(state.tsxCode),
    validateResponsiveDesign(state.tsxCode),
  ])
  
  if (!tsResult.passed) errors.push(...tsResult.errors)
  if (!propsResult.passed) errors.push(...propsResult.errors)
  if (!mountResult.passed) errors.push(...mountResult.errors)
  if (!templateResult.passed) errors.push(...templateResult.errors)
  if (!designTokenResult.passed) errors.push(...designTokenResult.errors)
  if (!responsiveResult.passed) errors.push(...responsiveResult.errors)
  
  // Collect warnings
  if (templateResult.warnings) warnings.push(...templateResult.warnings)
  if (designTokenResult.warnings) warnings.push(...designTokenResult.warnings)
  if (responsiveResult.warnings) warnings.push(...responsiveResult.warnings)
  
  logger.info('Validation complete', { 
    errorCount: errors.length, 
    warningCount: warnings.length,
    hasTemplate: !!template,
    mobileScore: responsiveResult.mobileScore
  })
  
  // Always compile the component (even with validation warnings/errors)
  // This allows users to see the live result and decide if errors are critical
  let compiledUrl: string | undefined
  let remoteName: string | undefined
  let compilationError: string | undefined
  
  logger.info('Building Module Federation remote', { 
    componentName: state.componentName,
    hasValidationErrors: errors.length > 0,
    hasValidationWarnings: warnings.length > 0,
    isRefinement: state.isRefinement
  })
  
  // Use new remote builder with Module Federation
  // Force rebuild if this is a refinement (same component name, new code)
  const remoteResult = await buildRemote(state.componentName, state.tsxCode, {
    forceRebuild: state.isRefinement === true
  })
  
  if (remoteResult.success) {
    compiledUrl = remoteResult.remoteUrl
    remoteName = remoteResult.remoteName
    logger.info('Remote built successfully', { 
      componentName: state.componentName,
      remoteUrl: compiledUrl,
      remoteName
    })
  } else {
    compilationError = remoteResult.error
    logger.error('Remote build failed', { 
      componentName: state.componentName,
      error: compilationError 
    })
    // Add compilation error to validation errors for display
    errors.push(`Remote build failed: ${compilationError}`)
  }
  
  // Analyze the generated code to provide detailed description
  const codeAnalysis = analyzeGeneratedCode(state.tsxCode)
  
  // Determine if this is a refinement or new generation
  const isRefinement = state.isRefinement && state.previousTsxCode
  const previousAnalysis = isRefinement && state.previousTsxCode 
    ? analyzeGeneratedCode(state.previousTsxCode) 
    : null
  
  // Generate final explanation from LLM based on the results
  const llm = createLLM()
  
  // Build context about what changed for refinements
  let changesSummary = ''
  if (isRefinement && previousAnalysis) {
    const addedComponents = codeAnalysis.syncfusionComponents.filter(c => !previousAnalysis.syncfusionComponents.includes(c))
    const removedComponents = previousAnalysis.syncfusionComponents.filter(c => !codeAnalysis.syncfusionComponents.includes(c))
    const addedFeatures = codeAnalysis.features.filter(f => !previousAnalysis.features.includes(f))
    const removedFeatures = previousAnalysis.features.filter(f => !codeAnalysis.features.includes(f))
    
    changesSummary = `
**Changes Made (Refinement)**:
- Previous had: ${previousAnalysis.syncfusionComponents.join(', ') || 'basic layout'}
- Now has: ${codeAnalysis.syncfusionComponents.join(', ') || 'basic layout'}
- Components added: ${addedComponents.length > 0 ? addedComponents.join(', ') : 'None'}
- Components removed: ${removedComponents.length > 0 ? removedComponents.join(', ') : 'None'}
- Features added: ${addedFeatures.length > 0 ? addedFeatures.join(', ') : 'None'}
- Features removed: ${removedFeatures.length > 0 ? removedFeatures.join(', ') : 'None'}
- Grid changed: ${codeAnalysis.gridDetails !== previousAnalysis.gridDetails ? 'Yes' : 'No'}
- Chart changed: ${codeAnalysis.chartDetails !== previousAnalysis.chartDetails ? 'Yes' : 'No'}`
  }
  
  const explanationPrompt = `You are an AI assistant helping users ${isRefinement ? 'modify' : 'generate'} UI components. Analyze the ${isRefinement ? 'modification' : 'generation'} results and provide a detailed, friendly explanation to the user about what was ${isRefinement ? 'changed' : 'created'}.

**User's ${isRefinement ? 'Modification' : 'Original'} Request**: "${state.prompt}"
${isRefinement && state.originalPrompt ? `**Original Component Request**: "${state.originalPrompt}"` : ''}

**${isRefinement ? 'Updated' : 'Generated'} Component Analysis**:
- Component Name: ${state.componentName}
- Syncfusion Components Used: ${codeAnalysis.syncfusionComponents.length > 0 ? codeAnalysis.syncfusionComponents.join(', ') : 'None detected'}
- Grid/Table Details: ${codeAnalysis.gridDetails || 'No data grid'}
- Chart Details: ${codeAnalysis.chartDetails || 'No charts'}
- Form Elements: ${codeAnalysis.formElements.length > 0 ? codeAnalysis.formElements.join(', ') : 'None'}
- Data Sources: ${codeAnalysis.dataSources.length > 0 ? codeAnalysis.dataSources.join(', ') : 'Static/mock data'}
- Features Detected: ${codeAnalysis.features.length > 0 ? codeAnalysis.features.join(', ') : 'Basic layout'}
${changesSummary}

**Build Status**:
- Compilation: ${compilationError ? 'FAILED' : 'SUCCESS'}
${compilationError ? `- Compilation Error: ${compilationError}` : ''}
- Validation Errors: ${errors.length}
${errors.length > 0 ? `- Error Details: ${errors.slice(0, 3).join('; ')}${errors.length > 3 ? ` and ${errors.length - 3} more...` : ''}` : ''}
- Validation Warnings: ${warnings.length}
${warnings.length > 0 ? `- Warning Details: ${warnings.slice(0, 2).join('; ')}${warnings.length > 2 ? ` and ${warnings.length - 2} more...` : ''}` : ''}

**Instructions for your response**:
${isRefinement ? `
1. Start by acknowledging the modification request was successful (or failed)
2. Specifically describe what was changed based on the user's request
3. Mention any new components added or removed
4. Describe the current state of the component (what it now shows)
5. If there are warnings, briefly mention them but reassure that the component still works
6. Keep it conversational but informative (3-5 sentences)
7. Do NOT mention "clicking to view" - the preview automatically updates

Example refinement response:
"Done! I've updated your component as requested. I added a pie chart showing the distribution of work order priorities alongside your existing data grid. The grid now also filters to show only 'Open' status work orders as you asked. The updated component is now visible in the preview panel."
` : `
1. Start with a brief success/failure statement
2. Describe what UI components were generated (be specific about grids, charts, forms, etc.)
3. Mention the data being displayed (columns, chart categories, form fields)
4. If there are any features like sorting, filtering, pagination - mention them
5. If there are warnings, briefly mention them but reassure that the component still works
6. If compilation failed, explain what went wrong and suggest trying again
7. Keep it conversational but informative (3-5 sentences)
8. Do NOT mention "clicking to view" - the preview automatically renders in the panel

Example good response:
"Great news — your component was generated successfully and is now visible in the preview panel! I've created a data grid displaying work orders with columns for ID, Title, Status, Priority, Assignee, and Due Date. The grid includes sorting and pagination features for easier navigation. I also added a pie chart showing the distribution of work order priorities. Everything looks good!"
`}

Provide only the explanation text, no additional formatting.`

  const explanationResponse = await llm.invoke([
    { role: 'user', content: explanationPrompt }
  ])
  
  const explanation = (explanationResponse.content as string).trim()
  
  // Use typedUi to emit UI message following official LangGraph pattern
  // Extract run_id from config (required by typedUi)
  const runId = config?.metadata?.run_id || config?.configurable?.run_id
  
  logger.info('About to call typedUi', { 
    hasConfig: !!config,
    runId,
    typeOfRunId: typeof runId,
    runIdLength: runId?.length,
  })
  
  // typedUi checks config.metadata?.run_id ?? config.runId (not config.run_id!)
  const ui = typedUi<typeof ComponentMap>({ 
    runId: runId,  // Note: property is "runId" not "run_id"
    metadata: config?.metadata,
    tags: config?.tags,
    runName: config?.runName,
  })
  
  ui.push({
    name: 'generatedScreen',
    props: {
      componentName: state.componentName,
      tsxCode: state.tsxCode,
      validationErrors: errors,
      validationWarnings: warnings,
      compiledUrl,
      remoteName,
      compilationError,
      explanation,  // LLM-generated explanation for chat
    },
  })
  
  logger.info('Emitted UI message via typedUi', { 
    componentName: state.componentName,
    errorCount: errors.length,
    warningCount: warnings.length,
    uiItemsCount: ui.items.length,
  })
  
  return {
    validationErrors: errors,
    validationWarnings: warnings,
    compiledUrl,
    remoteName,
    compilationError,
    explanation,  // Include LLM explanation
    completed: errors.length === 0,
    ui: ui.items,  // Return the UI messages in state
  }
}

// Router: Decide next step based on validation
function router(state: UIGenerationStateType): string {
  if (state.completed) {
    return END
  }
  
  // For POC: if validation fails, still end (don't retry)
  // A production system might retry generation with validation feedback
  return END
}

// Router: Decide whether to generate new or refine existing
function entryRouter(state: UIGenerationStateType): 'generate' | 'refine' {
  if (state.isRefinement && state.previousTsxCode) {
    logger.info('Routing to refinement node', { 
      hasIsRefinement: state.isRefinement,
      hasPreviousCode: !!state.previousTsxCode
    })
    return 'refine'
  }
  logger.info('Routing to generation node')
  return 'generate'
}

// Build the graph with conditional entry routing
const workflow = new StateGraph(UIGenerationState)
  .addNode('generate', generateUINode)
  .addNode('refine', refineUINode)
  .addNode('validate', validateNode)
  .addConditionalEdges('__start__', entryRouter, {
    generate: 'generate',
    refine: 'refine',
  })
  .addEdge('generate', 'validate')
  .addEdge('refine', 'validate')
  .addConditionalEdges('validate', router)

export const graph = workflow.compile()

// Helper function to analyze generated code and extract meaningful information
interface CodeAnalysis {
  syncfusionComponents: string[]
  gridDetails: string | null
  chartDetails: string | null
  formElements: string[]
  dataSources: string[]
  features: string[]
}

function analyzeGeneratedCode(code: string): CodeAnalysis {
  const analysis: CodeAnalysis = {
    syncfusionComponents: [],
    gridDetails: null,
    chartDetails: null,
    formElements: [],
    dataSources: [],
    features: [],
  }
  
  // Extract Syncfusion component imports
  const syncfusionImportMatch = code.match(/import\s+\{([^}]+)\}\s+from\s+['"]@syncfusion\/ej2-react-[^'"]+['"]/g)
  if (syncfusionImportMatch) {
    syncfusionImportMatch.forEach(importLine => {
      const components = importLine.match(/\{([^}]+)\}/)?.[1]
      if (components) {
        const componentNames = components
          .split(',')
          .map(c => c.trim())
          .filter(c => c.endsWith('Component') || c.endsWith('Directive'))
          .map(c => c.replace('Component', '').replace('Directive', ''))
        analysis.syncfusionComponents.push(...componentNames)
      }
    })
  }
  
  // Detect Grid/DataGrid and extract column info
  const gridMatch = code.match(/GridComponent[\s\S]*?<\/GridComponent>/s)
  if (gridMatch) {
    const gridCode = gridMatch[0]
    
    // Extract column fields/headers
    const columns: string[] = []
    const columnMatches = gridCode.matchAll(/(?:field|headerText)=["']([^"']+)["']/g)
    const seenHeaders = new Set<string>()
    for (const match of columnMatches) {
      const header = match[1]
      if (!seenHeaders.has(header.toLowerCase())) {
        seenHeaders.add(header.toLowerCase())
        columns.push(header)
      }
    }
    
    // Detect grid features
    const gridFeatures: string[] = []
    if (gridCode.includes('allowSorting={true}') || gridCode.includes('allowSorting=')) gridFeatures.push('sorting')
    if (gridCode.includes('allowPaging={true}') || gridCode.includes('allowPaging=')) gridFeatures.push('pagination')
    if (gridCode.includes('allowFiltering={true}') || gridCode.includes('allowFiltering=')) gridFeatures.push('filtering')
    if (gridCode.includes('allowGrouping={true}') || gridCode.includes('allowGrouping=')) gridFeatures.push('grouping')
    if (gridCode.includes('allowExcelExport') || gridCode.includes('allowPdfExport')) gridFeatures.push('export')
    
    analysis.gridDetails = `Data grid with columns: ${columns.slice(0, 8).join(', ')}${columns.length > 8 ? ` and ${columns.length - 8} more` : ''}${gridFeatures.length > 0 ? `. Features: ${gridFeatures.join(', ')}` : ''}`
    analysis.features.push(...gridFeatures)
  }
  
  // Detect Charts and extract type/categories
  const chartPatterns = [
    { pattern: /AccumulationChartComponent|PieSeriesDirective/s, type: 'Pie/Donut chart' },
    { pattern: /ChartComponent[\s\S]*?ColumnSeriesDirective/s, type: 'Column/Bar chart' },
    { pattern: /ChartComponent[\s\S]*?LineSeriesDirective/s, type: 'Line chart' },
    { pattern: /ChartComponent[\s\S]*?AreaSeriesDirective/s, type: 'Area chart' },
    { pattern: /ChartComponent[\s\S]*?SplineSeriesDirective/s, type: 'Spline chart' },
    { pattern: /ChartComponent[\s\S]*?ScatterSeriesDirective/s, type: 'Scatter chart' },
  ]
  
  const detectedCharts: string[] = []
  chartPatterns.forEach(({ pattern, type }) => {
    if (pattern.test(code)) {
      detectedCharts.push(type)
    }
  })
  
  if (detectedCharts.length > 0) {
    // Try to extract what the chart shows
    const xNameMatch = code.match(/xName=["']([^"']+)["']/)?.[1]
    const yNameMatch = code.match(/yName=["']([^"']+)["']/)?.[1]
    const chartInfo = detectedCharts.join(', ')
    const dataInfo = xNameMatch || yNameMatch 
      ? ` showing ${xNameMatch || ''}${xNameMatch && yNameMatch ? ' vs ' : ''}${yNameMatch || ''}`
      : ''
    analysis.chartDetails = `${chartInfo}${dataInfo}`
  }
  
  // Detect form elements
  const formElements: string[] = []
  if (code.includes('TextBoxComponent')) formElements.push('text input')
  if (code.includes('NumericTextBoxComponent')) formElements.push('numeric input')
  if (code.includes('DatePickerComponent') || code.includes('DateTimePickerComponent')) formElements.push('date picker')
  if (code.includes('DropDownListComponent') || code.includes('ComboBoxComponent')) formElements.push('dropdown')
  if (code.includes('CheckBoxComponent')) formElements.push('checkbox')
  if (code.includes('RadioButtonComponent')) formElements.push('radio button')
  if (code.includes('SwitchComponent')) formElements.push('toggle switch')
  if (code.includes('SliderComponent')) formElements.push('slider')
  if (code.includes('UploaderComponent')) formElements.push('file upload')
  if (code.includes('RichTextEditorComponent')) formElements.push('rich text editor')
  analysis.formElements = formElements
  
  // Detect data sources
  const dataSources: string[] = []
  if (code.includes('/api/')) dataSources.push('API endpoint')
  if (code.includes('fetch(') || code.includes('axios')) dataSources.push('HTTP request')
  if (code.includes('work_orders') || code.includes('workOrders')) dataSources.push('work orders data')
  if (code.includes('customers') || code.includes('customer_')) dataSources.push('customers data')
  if (code.includes('products') || code.includes('product_')) dataSources.push('products data')
  if (code.includes('employees') || code.includes('employee_')) dataSources.push('employees data')
  if (code.includes('orders') && !code.includes('work_orders')) dataSources.push('orders data')
  if (code.includes('inventory')) dataSources.push('inventory data')
  analysis.dataSources = dataSources
  
  // Detect additional UI features
  if (code.includes('ButtonComponent')) analysis.features.push('action buttons')
  if (code.includes('TabComponent')) analysis.features.push('tabbed navigation')
  if (code.includes('AccordionComponent')) analysis.features.push('accordion sections')
  if (code.includes('CardComponent') || code.includes('ds-card')) analysis.features.push('card layout')
  if (code.includes('DialogComponent')) analysis.features.push('modal dialogs')
  if (code.includes('ToastComponent') || code.includes('useToast')) analysis.features.push('notifications')
  if (code.includes('ToolbarComponent')) analysis.features.push('toolbar')
  if (code.includes('SidebarComponent')) analysis.features.push('sidebar navigation')
  if (code.includes('TreeViewComponent')) analysis.features.push('tree view')
  if (code.includes('ScheduleComponent')) analysis.features.push('scheduler/calendar')
  if (code.includes('KanbanComponent')) analysis.features.push('kanban board')
  if (code.includes('GanttComponent')) analysis.features.push('gantt chart')
  
  // Remove duplicates
  analysis.syncfusionComponents = [...new Set(analysis.syncfusionComponents)]
  analysis.features = [...new Set(analysis.features)]
  
  return analysis
}

// Helper functions
function extractCodeFromResponse(response: string): string {
  // Extract code from markdown code blocks
  const codeBlockMatch = response.match(/```(?:tsx|typescript|jsx)?\n([\s\S]*?)\n```/)
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim()
  }
  return response.trim()
}

function extractImportsFromCode(code: string): string[] {
  const importPattern = /^import\s+.*?from\s+['"].*?['"];?$/gm
  const matches = code.match(importPattern) || []
  return matches
}
