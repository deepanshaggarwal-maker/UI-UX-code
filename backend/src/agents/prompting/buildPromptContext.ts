import { listComponents } from '@/data/repositories/componentRegistryRepo'
import { getDatabase } from '@/data/db/sqlite'
import { TemplateRepository } from '@/data/repositories/templateRepo'
import { figmaMcpClient } from '@/agents/tools/figmaMcpClient'
import { logger } from '@/utils/logger'
import type { FigmaFrameMetadata } from '@/models/figma'
import { 
  loadHitachiDesignSystem, 
  generateStylingGuidelines,
  generateDataFetchingGuidelines 
} from '@/utils/hitachiDesignSystem'
import { generateIconsDocumentation } from '@/utils/syncfusionIcons'

export interface PromptContext {
  availableComponents: string
  reactComponentRules: string
  designSystemGuidelines: string
  responsiveDesignGuidelines: string
  ctaGuidelines: string
  dataFetchingGuidelines: string
  dataAggregationGuidelines: string
  stylingGuidelines: string
  iconGuidelines: string
  templateStructure?: string
  figmaContext?: string
  dataAvailability?: string
}

// Load Hitachi Design System configuration
const hitachiDesignSystem = loadHitachiDesignSystem()

// Generate guidelines from Hitachi Design System
const dataFetchingGuidelines = generateDataFetchingGuidelines(hitachiDesignSystem)
const stylingGuidelines = generateStylingGuidelines(hitachiDesignSystem)
const iconGuidelines = generateIconsDocumentation()

// Generate data aggregation guidelines (coding patterns, not design system)
const dataAggregationGuidelines = `
# Data Aggregation & Metrics - CRITICAL RULES

**ALWAYS use dynamic aggregation** - NEVER hardcode category values!

## ❌ WRONG - Hardcoded Values:
\`\`\`typescript
// BAD: Assumes status values exist
const completed = data.filter(w => w.status === 'Completed').length
const inProgress = data.filter(w => w.status === 'In Progress').length

// BAD: Charts won't show actual data distribution
const chartData = [
  { category: 'Completed', value: completed },
  { category: 'In Progress', value: inProgress }
]
\`\`\`

## ✅ CORRECT - Dynamic Aggregation:
\`\`\`typescript
// GOOD: Discover actual status values from data
const statusCounts = data.reduce((acc, item) => {
  const status = item.status || 'Unknown'
  acc[status] = (acc[status] || 0) + 1
  return acc
}, {} as Record<string, number>)

// GOOD: Convert to chart-ready array
const chartData = Object.entries(statusCounts).map(([category, value]) => ({
  category,
  value
}))

// GOOD: Calculate metrics from actual data
const total = data.length
const statusMetrics = Object.entries(statusCounts).map(([status, count]) => ({
  label: status,
  value: count,
  percent: total > 0 ? Math.round((count / total) * 100) : 0
}))
\`\`\`

## Summary Metrics Pattern:
\`\`\`typescript
// Total count
const total = data.length

// Sum aggregation (handle null/undefined)
const totalRevenue = data.reduce((sum, item) => 
  sum + (item.revenue || 0), 0
)

// Average (handle division by zero)
const avgValue = total > 0 
  ? data.reduce((sum, item) => sum + (item.value || 0), 0) / total 
  : 0

// Percentage calculation
const completedCount = data.filter(item => item.completed === true).length
const completionRate = total > 0 ? Math.round((completedCount / total) * 100) : 0
\`\`\`

## Grouping Pattern (by month, category, status):
\`\`\`typescript
// Group by any field dynamically
const grouped = data.reduce((acc, item) => {
  const key = item.fieldName || 'Unknown'
  if (!acc[key]) acc[key] = []
  acc[key].push(item)
  return acc
}, {} as Record<string, typeof data>)

// Count by group
const groupCounts = Object.entries(grouped).map(([key, items]) => ({
  category: key,
  value: items.length
}))
\`\`\`

## Time-Based Aggregation:
\`\`\`typescript
// Monthly grouping
const monthlyData = data.reduce((acc, item) => {
  if (!item.created_date) return acc
  const month = new Date(item.created_date).toLocaleString('default', { 
    month: 'short', 
    year: 'numeric' 
  })
  acc[month] = (acc[month] || 0) + 1
  return acc
}, {} as Record<string, number>)

const monthlyChart = Object.entries(monthlyData).map(([month, count]) => ({
  month,
  value: count
}))
\`\`\`

## CRITICAL RULES:
1. Use \`.reduce()\` to dynamically count/group - NEVER filter by hardcoded values
2. Always handle null/undefined with \`|| 'Unknown'\` or \`|| 0\`
3. Check division by zero: \`total > 0 ? calculation : 0\`
4. Convert grouped objects to arrays with \`Object.entries().map()\`
5. Let the data tell you what categories exist - don't assume!
`.trim()

export async function buildPromptContext(
  options: {
    templateId?: string
    figma?: { fileUrl: string; frameIdOrName: string }
  },
): Promise<PromptContext> {
  const components = listComponents()
  
  // Build component list with props and guidelines
  const componentDocs = components.map(c => {
    return `
**${c.componentName}**
- Import: ${c.importPath}
- Props: ${JSON.stringify(c.propsSchema, null, 2)}
${c.usageGuidelines ? `- Guidelines: ${c.usageGuidelines}` : ''}
${c.examples && c.examples.length > 0 ? `- Examples:\n${c.examples.map(ex => `  ${ex}`).join('\n')}` : ''}
`.trim()
  }).join('\n\n')
  
  const availableComponents = `
# Available Syncfusion Components

You MUST use ONLY the following registered Syncfusion components:

${componentDocs}

IMPORTANT: Do not use any components outside this list. Only use Syncfusion components.
`.trim()

  const reactComponentRules = `
# React Component Rules - CRITICAL

## Rules of Hooks - MANDATORY

**CRITICAL**: All React hooks (useState, useEffect, useMemo, useCallback, etc.) MUST be called:
1. At the TOP of the component function
2. UNCONDITIONALLY (never inside if/else, loops, or after early returns)
3. In the SAME ORDER every render

### ❌ WRONG - Hooks After Early Returns:
\`\`\`tsx
function MyComponent() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  
  // ❌ BAD: Early return BEFORE hooks
  if (loading) return <div>Loading...</div>
  if (!data.length) return <div>No data</div>
  
  // ❌ WRONG: These hooks won't run when loading=true
  const processed = useMemo(() => processData(data), [data])
  const filtered = useMemo(() => filterData(processed), [processed])
  
  return <div>{filtered}</div>
}
\`\`\`

### ✅ CORRECT - All Hooks at Top:
\`\`\`tsx
function MyComponent() {
  // ✅ GOOD: All hooks at the top, unconditionally
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  
  // ✅ GOOD: useMemo with safe fallback
  const processed = useMemo(() => {
    if (!data || data.length === 0) return []
    return processData(data)
  }, [data])
  
  const filtered = useMemo(() => {
    if (!processed.length) return []
    return filterData(processed)
  }, [processed])
  
  // ✅ GOOD: Early returns AFTER all hooks
  if (loading) return <div>Loading...</div>
  if (!data.length) return <div>No data</div>
  
  return <div>{filtered}</div>
}
\`\`\`

## Component Structure Pattern:
\`\`\`tsx
function MyComponent() {
  // 1. ALL hooks first (useState, useEffect, useMemo, useCallback)
  const [state1, setState1] = useState(initial)
  const [state2, setState2] = useState(initial)
  
  useEffect(() => { /* side effects */ }, [deps])
  
  const computed = useMemo(() => { /* computation */ }, [deps])
  
  // 2. Event handlers and functions (non-hooks)
  const handleClick = () => { /* handler */ }
  
  // 3. Early returns for loading/error states (AFTER all hooks)
  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>
  
  // 4. Main render JSX
  return <div>...</div>
}
\`\`\`

**CRITICAL**: Do NOT use decorative divider lines (like \`-----\` or \`=====\`) in your code, even in comments. They cause syntax errors. Use simple comments only: \`// Comment text\`.

**Remember**: This is a JavaScript/React requirement. Violating these rules causes "Rendered more hooks than during the previous render" errors.
`.trim()

  const designSystemGuidelines = `
# Design System Guidelines

## CRITICAL: Syncfusion Components ONLY

**MANDATORY RULE**: You MUST use ONLY Syncfusion components. DO NOT use native HTML elements for UI controls.

### ❌ FORBIDDEN (Never use these):
- Native HTML: \`<input>\`, \`<button>\`, \`<select>\`, \`<textarea>\`, \`<form>\`
- Hitachi Vantara UI Kit: \`<HvButton>\`, \`<HvCard>\`, \`<HvGrid>\`, etc. - DO NOT USE!
- Non-Syncfusion UI libraries: Material-UI, Ant Design, Bootstrap, etc.
- **BadgeComponent** - DOES NOT EXIST in Syncfusion React (use CSS classes instead)

### ✅ REQUIRED (Always use these):
- Syncfusion TextBox: \`<TextBoxComponent>\` instead of \`<input>\`
- Syncfusion Button: \`<ButtonComponent>\` instead of \`<button>\`
- Syncfusion DropDown: \`<DropDownListComponent>\` instead of \`<select>\`
- Syncfusion Grid: \`<GridComponent>\` for tables and lists
- Syncfusion Charts: \`<ChartComponent>\` for data visualization

### Status Badges & Indicators

**CRITICAL**: BadgeComponent does NOT exist in Syncfusion React. Use CSS classes for badges:

\`\`\`tsx
// ✅ CORRECT: Use Syncfusion's CSS badge classes
<span className="e-badge e-badge-success">Active</span>
<span className="e-badge e-badge-danger">Urgent</span>
<span className="e-badge e-badge-warning">Pending</span>
<span className="e-badge e-badge-info">In Progress</span>

// OR use custom styled spans for status indicators
<span style={{ 
  padding: '0.25rem 0.5rem', 
  borderRadius: '4px', 
  backgroundColor: 'var(--ds-color-positive)', 
  color: 'var(--ds-color-on-positive)',
  fontSize: '0.75rem',
  fontWeight: 600
}}>
  {status}
</span>
\`\`\`

**Available Syncfusion badge CSS classes**:
- \`e-badge\` - Base badge class
- \`e-badge-primary\`, \`e-badge-secondary\` - Color variants
- \`e-badge-success\`, \`e-badge-danger\`, \`e-badge-warning\`, \`e-badge-info\` - Semantic colors
- \`e-badge-notification\` - Notification style
- \`e-badge-dot\` - Dot indicator

**Automatic Theming**:
- All Syncfusion components automatically inherit Hitachi colors
- Use native Syncfusion classes: \`e-primary\`, \`e-success\`, \`e-warning\`, \`e-danger\`
- NO need for cssClass="ds-btn-primary" - just use \`<ButtonComponent cssClass="e-primary">\`
- Colors automatically adapt to light/dark theme

## CRITICAL: Syncfusion Service Injection

**MANDATORY RULE**: Many Syncfusion components require service injection to enable features.

### Required Imports and Services:

**Grid Component** - When using features like paging, sorting, filtering, toolbar:
\`\`\`tsx
import { GridComponent, ColumnsDirective, ColumnDirective, Inject, Page, Sort, Filter, Toolbar } from '@syncfusion/ej2-react-grids'

<GridComponent allowPaging={true} allowSorting={true} allowFiltering={true} enableAdaptiveUI={true} toolbar={['Add', 'Edit', 'Delete']}>
  <Inject services={[Page, Sort, Filter, Toolbar]} />
  <ColumnsDirective>...</ColumnsDirective>
</GridComponent>
\`\`\`

**CRITICAL**: Always use enableAdaptiveUI={true} on GridComponent for mobile support. **DEFAULT**: Data tables/grids should ALWAYS have allowSorting={true} enabled to let users sort columns - this is a standard UX expectation for tabular data. If you use toolbar prop, you MUST inject Toolbar service. If you use Edit features, inject Edit service. Only inject services for features you actually use.

**Grid Column Templates** - For custom column rendering (e.g., status badges):
\`\`\`tsx
// Status badge in grid column using template
<ColumnDirective 
  field="status" 
  headerText="Status" 
  template={(props: any) => (
    <span className={\`e-badge e-badge-\${props.status === 'Active' ? 'success' : 'warning'}\`}>
      {props.status}
    </span>
  )} 
/>

// Or with inline styles for custom colors
<ColumnDirective 
  field="priority" 
  headerText="Priority" 
  template={(props: any) => (
    <span style={{ 
      padding: '0.25rem 0.5rem', 
      borderRadius: '4px', 
      backgroundColor: props.priority === 'High' ? 'var(--ds-color-danger)' : 'var(--ds-color-success)',
      color: 'white',
      fontSize: '0.75rem'
    }}>
      {props.priority}
    </span>
  )} 
/>
\`\`\`

**Chart Component** - ALWAYS inject services for axis types and series types:
\`\`\`tsx
import { ChartComponent, SeriesCollectionDirective, SeriesDirective, Inject, Category, ColumnSeries, LineSeries, Legend } from '@syncfusion/ej2-react-charts'

<ChartComponent 
  primaryXAxis={{ valueType: 'Category' }}
  palettes={['var(--ds-color-primary)', 'var(--ds-color-positive)', 'var(--ds-color-warning)']}
>
  <Inject services={[Category, ColumnSeries, Legend]} />
  <SeriesCollectionDirective>
    <SeriesDirective 
      type="Column" 
      dataSource={data}
      xName="category"
      yName="value"
    />
  </SeriesCollectionDirective>
</ChartComponent>
\`\`\`

**CRITICAL**: For ChartComponent (bar/line/area charts), always set \`palettes\` prop with CSS variables to ensure charts use Hitachi colors. AccumulationChartComponent (pie/donut) does NOT support palettes prop - it uses theme colors automatically.

**AccumulationChart Component** - For pie/donut/funnel charts, ALWAYS inject required services:
\`\`\`tsx
import { AccumulationChartComponent, AccumulationSeriesCollectionDirective, AccumulationSeriesDirective, Inject, PieSeries, AccumulationLegend, AccumulationDataLabel, AccumulationTooltip } from '@syncfusion/ej2-react-charts'

<AccumulationChartComponent title="Sales Distribution" tooltip={{ enable: true }}>
  <Inject services={[PieSeries, AccumulationLegend, AccumulationDataLabel, AccumulationTooltip]} />
  <AccumulationSeriesCollectionDirective>
    <AccumulationSeriesDirective 
      dataSource={data}
      xName="category"
      yName="value"
      type="Pie"
      dataLabel={{ visible: true, name: 'category', position: 'Inside' }}
    />
  </AccumulationSeriesCollectionDirective>
</AccumulationChartComponent>
\`\`\`

**CRITICAL AccumulationChart Props**:
- \`tooltip\` prop goes on AccumulationChartComponent, NOT on AccumulationSeriesDirective
- \`dataLabel\` prop goes on AccumulationSeriesDirective
- When using tooltip, inject AccumulationTooltip service

**IMPORTANT**: The \`Inject\` component is the SAME for both Grid and Chart - just import it from the respective package. DO NOT use \`GridInject\` or \`ChartInject\` - these do not exist. Always use \`Inject\`.

**Grid Services Available**: Page, Sort, Filter, Edit, Toolbar, Group, ColumnChooser, Reorder, Resize, ExcelExport, PdfExport
**Chart Services Available**: Category, DateTime, Logarithmic, ColumnSeries, LineSeries, AreaSeries, BarSeries, Legend, DataLabel, Tooltip
**AccumulationChart Services Available**: PieSeries, FunnelSeries, PyramidSeries, AccumulationLegend, AccumulationDataLabel, AccumulationTooltip

**Constitution Violation**: Omitting required service injection will cause runtime errors. All UI elements MUST come from the registered Syncfusion component library.

## Styling with Design System (Material 3)

**CRITICAL**: ALL Syncfusion components automatically inherit Hitachi Design System colors via Material 3 CSS variable overrides.

**Theme Adaptability**: The design system uses Material 3 theme with light and dark modes. Colors automatically adapt when users toggle the theme switcher (uses \`.e-dark-mode\` class).

**Material 3 Integration**: Syncfusion Material 3 theme uses RGB-based CSS variables (\`--color-sf-primary\`, \`--color-sf-success\`, etc.) that are customized with Hitachi colors.

Key Requirements:
- Use Syncfusion's native classes: \`e-primary\`, \`e-success\`, \`e-warning\`, \`e-danger\`, \`e-info\`
- NO need to add cssClass with ds-* classes - Syncfusion components are already themed
- For custom elements (divs, spans), use ds-* utility classes: ds-p-md, ds-flex, ds-bg-container
- Use CSS variables for dynamic styling: var(--ds-color-primary), var(--ds-color-text)
- NEVER hardcode hex colors or raw CSS color names - use variables for theme support
- Follow WCAG 2.1 AA accessibility standards
- Use semantic HTML for layout/structure only (div, section, header, etc.)
- Ensure all interactive elements are keyboard accessible
`.trim()

  const ctaGuidelines = `
# Call-to-Action (CTA) Emission Guidelines - MANDATORY

## ⚠️ CRITICAL REQUIREMENTS FOR ALL SCREENS

**EVERY data grid/list MUST include:**
1. A "Create New" button above the grid
2. A "View Details" action button in each row using CommandColumn

**EVERY detail/form screen MUST include:**
1. A "← Back to List" or "Cancel" button at the top

## 🔴 CRITICAL: Detail Screen Data Handling

**When generating a DETAIL VIEW screen (navigated from a list/grid via CTA):**
- The component MUST accept a \`data\` prop: \`function MyDetails({ data }: { data: any[] })\`
- The row data is passed via props, NOT fetched from API
- Use \`const item = data && data[0] ? data[0] : {}\` to get the record
- DO NOT use useEffect to fetch the specific record - it's already passed via props
- Show placeholder values or "Loading..." if data is null/empty

**Example Detail Component Signature:**
\`\`\`tsx
// ✅ CORRECT: Accept data via props
function WorkOrderDetails({ data }: { data: any[] }) {
  const workOrder = data && data[0] ? data[0] : {}
  // ... render workOrder fields directly
}

// ❌ WRONG: Do NOT fetch data in detail view
function WorkOrderDetails() {
  const [data, setData] = useState(null)
  useEffect(() => { fetchData(...) }, []) // DO NOT DO THIS
}
\`\`\`

## What are CTAs?

CTAs enable generated screens to trigger follow-on actions like:
- **Navigation**: Generate a related screen (e.g., "View Details" → detail screen)
- **Back Navigation**: Return to previous screen (e.g., "Go Back" button)
- **Refinement**: Request changes to current screen (e.g., "Add filter")
- **Data actions**: Trigger data fetch/update operations

## How to Emit CTAs

Generated components can emit CTAs using custom DOM events:

\`\`\`tsx
// Helper function to emit CTA events
const emitCTA = (eventType: 'navigate' | 'refine' | 'data', targetIntent: string, contextData: Record<string, unknown>) => {
  const ctaEvent = new CustomEvent('cta-event', {
    bubbles: true,
    detail: {
      eventType,
      targetIntent,
      contextData,
      componentName: 'GeneratedComponent',
      metadata: { timestamp: new Date().toISOString() },
    },
  })
  window.dispatchEvent(ctaEvent)
}
\`\`\`

## ⭐ MANDATORY: Complete Grid/List Pattern with CTAs

**EVERY data grid MUST include these two CTA buttons:**

\`\`\`tsx
import { GridComponent, ColumnsDirective, ColumnDirective, CommandColumn, Inject, Page, Sort, Filter } from '@syncfusion/ej2-react-grids'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'

function WorkOrderList({ data }: { data: any[] }) {
  // ⭐ REQUIRED: Handle "Create New" button click - generates a form screen
  const handleCreateNew = () => {
    const ctaEvent = new CustomEvent('cta-event', {
      bubbles: true,
      detail: {
        eventType: 'navigate',
        targetIntent: 'Create a new work order form with fields for title, description, priority (dropdown with urgent/high/medium/low options), assignee, and due date. Include a Cancel button that returns to the list and a Save button.',
        contextData: {
          action: 'create',
          entityType: 'work_order',
          parentScreen: 'WorkOrderList',
        },
        componentName: 'WorkOrderList',
      },
    })
    window.dispatchEvent(ctaEvent)
  }

  // ⭐ REQUIRED: Handle row "View Details" click - generates a detail view
  const handleCommandClick = (args: any) => {
    if (args.commandColumn?.type === 'None' && args.rowData) {
      const row = args.rowData
      const ctaEvent = new CustomEvent('cta-event', {
        bubbles: true,
        detail: {
          eventType: 'navigate',
          targetIntent: \`Show detailed view for work order "\${row.title || row.name || row.id}". Display all work order information in a card layout including ID, title, description, priority with colored badge, status, assignee, created date, due date. Include a "← Back to List" button at the top of the page.\`,
          contextData: {
            workOrderId: row.id,
            workOrderTitle: row.title || row.name,
            status: row.status,
            priority: row.priority,
            assignee: row.assignee,
            dueDate: row.dueDate || row.due_date,
            parentScreen: 'WorkOrderList',
            rowData: row,  // Pass all row data
          },
          componentName: 'WorkOrderList',
        },
      })
      window.dispatchEvent(ctaEvent)
    }
  }

  // Command buttons for each row
  const commands = [
    { type: 'None', buttonOption: { content: 'View Details', cssClass: 'e-flat e-primary' } }
  ]

  return (
    <div style={{ padding: '1rem' }}>
      {/* ⭐ REQUIRED: Header with Create New button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Work Orders</h2>
        <ButtonComponent cssClass="e-primary" onClick={handleCreateNew}>
          + Create Work Order
        </ButtonComponent>
      </div>

      {/* Grid with View Details button in Actions column */}
      <GridComponent
        dataSource={data}
        allowPaging={true}
        allowSorting={true}
        allowFiltering={true}
        enableAdaptiveUI={true}
        commandClick={handleCommandClick}
      >
        <ColumnsDirective>
          <ColumnDirective field="id" headerText="ID" width="80" />
          <ColumnDirective field="title" headerText="Title" width="200" />
          <ColumnDirective field="priority" headerText="Priority" width="100" />
          <ColumnDirective field="status" headerText="Status" width="100" />
          <ColumnDirective field="assignee" headerText="Assignee" width="120" />
          {/* ⭐ REQUIRED: Actions column with View Details */}
          <ColumnDirective headerText="Actions" width="130" commands={commands} />
        </ColumnsDirective>
        <Inject services={[Page, Sort, Filter, CommandColumn]} />
      </GridComponent>
    </div>
  )
}
\`\`\`

## ⭐ MANDATORY: Detail View with Back Button

**EVERY detail screen MUST have a "← Back to List" button at the top:**

\`\`\`tsx
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { CardComponent } from '@syncfusion/ej2-react-cards'

function WorkOrderDetails({ data }: { data: any[] }) {
  // Get the work order from data (passed via context)
  const workOrder = data[0] || {}
  
  // ⭐ REQUIRED: Handle back navigation - intent must contain "Go back"
  const handleGoBack = () => {
    const ctaEvent = new CustomEvent('cta-event', {
      bubbles: true,
      detail: {
        eventType: 'navigate',
        targetIntent: 'Go back to the work orders list',
        contextData: {
          action: 'back',
          fromScreen: 'WorkOrderDetails',
        },
        componentName: 'WorkOrderDetails',
      },
    })
    window.dispatchEvent(ctaEvent)
  }

  return (
    <div style={{ padding: '1rem' }}>
      {/* ⭐ REQUIRED: Back button at the top */}
      <div style={{ marginBottom: '1rem' }}>
        <ButtonComponent cssClass="e-outline" onClick={handleGoBack}>
          ← Back to List
        </ButtonComponent>
      </div>
      
      {/* Detail content in a card */}
      <CardComponent>
        <div style={{ padding: '1.5rem' }}>
          <h2 style={{ marginTop: 0 }}>Work Order: {workOrder.id}</h2>
          <h3>{workOrder.title}</h3>
          <div style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}>
            <div><strong>Status:</strong> <span className="e-badge e-badge-info">{workOrder.status}</span></div>
            <div><strong>Priority:</strong> <span className="e-badge e-badge-warning">{workOrder.priority}</span></div>
            <div><strong>Assignee:</strong> {workOrder.assignee}</div>
            <div><strong>Due Date:</strong> {workOrder.dueDate || workOrder.due_date}</div>
            <div><strong>Description:</strong> {workOrder.description || 'No description provided'}</div>
          </div>
        </div>
      </CardComponent>
    </div>
  )
}
\`\`\`

## ⭐ MANDATORY: Create/Edit Form with Cancel Button

**EVERY form screen MUST have a Cancel button that goes back:**

\`\`\`tsx
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'
import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'

function CreateWorkOrderForm({ data }: { data: any[] }) {
  const [formData, setFormData] = React.useState({
    title: '', description: '', priority: 'medium', assignee: '', dueDate: null as Date | null
  })

  // ⭐ REQUIRED: Cancel navigates back - intent must contain "Go back"
  const handleCancel = () => {
    const ctaEvent = new CustomEvent('cta-event', {
      bubbles: true,
      detail: {
        eventType: 'navigate',
        targetIntent: 'Go back to the work orders list',
        contextData: { action: 'back', fromScreen: 'CreateWorkOrderForm', cancelled: true },
        componentName: 'CreateWorkOrderForm',
      },
    })
    window.dispatchEvent(ctaEvent)
  }

  const handleSave = () => {
    alert('Work order created successfully!')
    handleCancel() // Return to list after save
  }

  const priorities = ['urgent', 'high', 'medium', 'low']

  return (
    <div style={{ padding: '1rem', maxWidth: '600px' }}>
      <h2>Create New Work Order</h2>
      <div style={{ display: 'grid', gap: '1rem', marginTop: '1.5rem' }}>
        <TextBoxComponent placeholder="Title" floatLabelType="Auto" value={formData.title}
          change={(e) => setFormData(prev => ({ ...prev, title: e.value || '' }))} />
        <TextBoxComponent placeholder="Description" floatLabelType="Auto" multiline={true} value={formData.description}
          change={(e) => setFormData(prev => ({ ...prev, description: e.value || '' }))} />
        <DropDownListComponent placeholder="Priority" floatLabelType="Auto" dataSource={priorities} value={formData.priority}
          change={(e) => setFormData(prev => ({ ...prev, priority: e.value || 'medium' }))} />
        <TextBoxComponent placeholder="Assignee" floatLabelType="Auto" value={formData.assignee}
          change={(e) => setFormData(prev => ({ ...prev, assignee: e.value || '' }))} />
        <DatePickerComponent placeholder="Due Date" floatLabelType="Auto" value={formData.dueDate}
          change={(e) => setFormData(prev => ({ ...prev, dueDate: e.value }))} />
      </div>
      {/* ⭐ REQUIRED: Cancel and Save buttons */}
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '2rem', justifyContent: 'flex-end' }}>
        <ButtonComponent cssClass="e-outline" onClick={handleCancel}>Cancel</ButtonComponent>
        <ButtonComponent cssClass="e-primary" onClick={handleSave}>Save Work Order</ButtonComponent>
      </div>
    </div>
  )
}
\`\`\`

## CTA Intent Keywords - IMPORTANT

**For BACK navigation** (returns to previous screen WITHOUT regeneration):
- Intent MUST contain "Go back to" or "Return to"
- Example: "Go back to the work orders list"

**For FORWARD navigation** (generates a NEW screen):
- "Show detailed view for..." → Detail screen
- "Create a new..." → Form screen
- Any intent that does NOT contain "Go back" or "Return to"

## CTA Event Structure

\`\`\`typescript
interface CTAEventPayload {
  eventType: 'navigate' | 'refine' | 'data'
  targetIntent: string           // Natural language - MUST be detailed!
  contextData: Record<string, unknown>  // Data to pass to next screen
  componentName: string          // Name of component emitting CTA
  metadata?: {
    timestamp?: string
    traceId?: string
    source?: string
  }
}
\`\`\`

## CTA Best Practices

### ✅ ALWAYS DO:
- **Grid/List**: Add "Create New" button + "View Details" per row
- **Detail View**: Add "← Back to List" button at top
- **Form**: Add "Cancel" button (goes back) + "Save" button
- Pass \`rowData\` in context so detail screen has full information
- Use detailed \`targetIntent\` describing the next screen completely
- Include \`parentScreen\` in contextData

### ❌ NEVER DO:
- Create grids without action buttons - FORBIDDEN
- Create detail/form screens without back navigation - FORBIDDEN
- Use vague intents like "show more" - be SPECIFIC
- Emit CTAs in useEffect or on mount - user-initiated only

## Summary: Required CTAs by Screen Type

| Screen Type | Required CTAs |
|-------------|---------------|
| Grid/List | "Create New" button above grid + "View Details" CommandColumn per row |
| Detail View | "← Back to List" button at top |
| Create Form | "Cancel" + "Save" buttons |
| Edit Form | "Cancel" + "Save" buttons |
| Dashboard | Clickable metrics/charts with drill-down CTAs |
`.trim()

  const responsiveDesignGuidelines = `
# Responsive Design Guidelines

## CRITICAL: Mobile-First Approach

**MANDATORY RULE**: All generated UIs MUST be responsive and mobile-friendly. Use a mobile-first approach.

### Standard Breakpoints
- **Mobile**: < 768px (default, design for this first)
- **Tablet**: 768px - 1024px
- **Desktop**: > 1024px

### ✅ REQUIRED Responsive Patterns

#### 1. Syncfusion Responsive APIs
\`\`\`tsx
// GridComponent - ALWAYS use enableAdaptiveUI for mobile
// CRITICAL: When using allowPaging, allowSorting, or allowFiltering, you MUST inject services
// DEFAULT BEHAVIOR: Data tables/grids should ALWAYS enable sorting unless explicitly asked not to
<GridComponent 
  dataSource={data}
  allowPaging={true}
  allowSorting={true}  // ✅ DEFAULT: Always enable sorting for data tables/grids
  allowFiltering={true}
  enableAdaptiveUI={true}  // ✅ REQUIRED: Mobile-friendly grid (adaptive rendering on small screens)
  rowRenderingMode="Vertical"  // ✅ Optional: Renders columns vertically on mobile
>
  <Inject services={[Page, Sort, Filter]} /> {/* ✅ REQUIRED when using paging/sorting/filtering */}
  <ColumnsDirective>
    <ColumnDirective field="id" width="100" />
    <ColumnDirective field="name" width="150" />
  </ColumnsDirective>
</GridComponent>

// ChartComponent - Use responsive width/height
// CRITICAL: Charts require Inject with services for axis types and series types
<ChartComponent
  width="100%"  // ✅ Responsive width
  height="400px"
  primaryXAxis={{ valueType: 'Category' }}
>
  <Inject services={[Category, ColumnSeries, Legend]} /> {/* ✅ REQUIRED for Category axis and Column series */}
  <SeriesCollectionDirective>
    <SeriesDirective 
      dataSource={chartData} 
      xName="category" 
      yName="value" 
      type="Column"
    />
  </SeriesCollectionDirective>
</ChartComponent>

// DialogComponent - Full screen on mobile
<DialogComponent
  visible={showDialog}
  width="90%"  // ✅ Responsive width
  isModal={true}
  cssClass="responsive-dialog"
>
  {/* dialog content */}
</DialogComponent>
\`\`\`

#### 2. CSS Grid for Responsive Layouts
\`\`\`tsx
// ✅ DO: Use auto-fit with minmax for responsive grids
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
  gap: '1rem'
}}>
  {/* Cards automatically stack on mobile */}
</div>

// ❌ DON'T: Fixed column counts
<div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
  {/* Breaks on mobile */}
</div>
\`\`\`

#### 3. Flexbox for Adaptive Layouts
\`\`\`tsx
// ✅ DO: Use flex-wrap for stacking
<div style={{
  display: 'flex',
  flexWrap: 'wrap',
  gap: '1rem'
}}>
  <div style={{ flex: '1 1 300px', minWidth: '300px' }}>Content 1</div>
  <div style={{ flex: '1 1 300px', minWidth: '300px' }}>Content 2</div>
</div>
\`\`\`

#### 4. Responsive Width and Spacing
\`\`\`tsx
// ✅ DO: Use percentage/viewport units
<div style={{ width: '100%', maxWidth: '1200px', padding: '1rem' }}>

// ✅ DO: Use CSS classes with design tokens
<div className="e-container e-padding-responsive">

// ❌ DON'T: Fixed pixel widths
<div style={{ width: '1000px' }}>
\`\`\`

### 📱 Mobile-Specific Patterns

#### List-Detail Pattern
\`\`\`tsx
// MOBILE: Stack vertically, use DialogComponent for detail
// DESKTOP: Side-by-side layout

const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

return isMobile ? (
  <div>
    <GridComponent enableAdaptiveUI={true} rowRenderingMode="Vertical" {...gridProps} />
    <DialogComponent visible={showDetail} width="100%" {...detailProps} />
  </div>
) : (
  <div style={{ display: 'flex', gap: '1rem' }}>
    <GridComponent enableAdaptiveUI={true} style={{ flex: '2' }} {...gridProps} />
    <div style={{ flex: '1' }}>{detailContent}</div>
  </div>
)
\`\`\`

#### Dashboard Pattern
\`\`\`tsx
// Metric cards auto-stack on mobile using auto-fit
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
  gap: '1rem'
}}>
  <MetricCard title="Sales" value="$125K" />
  <MetricCard title="Orders" value="342" />
  <MetricCard title="Users" value="89" />
</div>
\`\`\`

#### Form Pattern
\`\`\`tsx
// Forms should be full-width on mobile
<div style={{ maxWidth: '800px', width: '100%', padding: '1rem' }}>
  <TextBoxComponent 
    floatLabelType="Auto"  // ✅ Better mobile UX
    cssClass="e-input-full-width"
  />
</div>
\`\`\`

### Syncfusion CSS Classes for Responsive Design

Use these built-in Syncfusion CSS classes:
- \`e-adaptive\` - Enables adaptive rendering
- \`e-bigger\` - Touch-friendly sizes (mobile)
- \`e-container\` - Responsive container
- \`e-row\` - Responsive row layout
- \`e-padding-responsive\` - Responsive padding

### ❌ Anti-Patterns to Avoid

1. **Fixed Widths**: Never use fixed pixel widths without maxWidth
2. **Horizontal Overflow**: Always ensure content fits viewport
3. **Small Touch Targets**: Buttons/links should be ≥44px on mobile
4. **Viewport Not Set**: Component assumes viewport meta tag exists
5. **Desktop-Only Layouts**: Always provide mobile alternative

### Testing Responsive Layouts

Your generated code should work at these widths:
- 375px (iPhone SE) - minimum mobile
- 768px (iPad portrait) - tablet
- 1024px (iPad landscape) - tablet
- 1920px (Desktop) - large screen

### When Template Provides Responsive Guidelines

If a template includes \`responsiveGuidelines\`, follow those EXACTLY:
- Mobile breakpoints and layouts
- Component-specific responsive props
- Recommended column counts per breakpoint
- Touch target sizes and spacing

**Remember**: Syncfusion components have built-in responsive capabilities. **ALWAYS use \`enableAdaptiveUI={true}\` on GridComponent** for mobile support. Also use \`rowRenderingMode="Vertical"\` for vertical column rendering on mobile, percentage widths for dialogs, and CSS Grid auto-fit for card layouts.
`.trim()

  // Add template structure if templateId provided
  let templateStructure: string | undefined
  if (options.templateId) {
    try {
      const db = getDatabase()
      const templateRepo = new TemplateRepository(db)
      const template = templateRepo.findById(options.templateId)
      
      if (template) {
        logger.info('Including template in prompt context', { 
          templateId: template.id, 
          name: template.name,
          layout: template.layout,
          hasExample: !!template.exampleCode,
          hasResponsiveGuidelines: !!template.responsiveGuidelines
        })
        
        templateStructure = `
# Template: ${template.name}

${template.description}

## Layout Pattern: ${template.layout}

${template.prompt}

${template.responsiveGuidelines ? `
## Responsive Design Requirements

${template.responsiveGuidelines}

**CRITICAL**: Follow these responsive guidelines exactly. They specify how this template should adapt across mobile, tablet, and desktop breakpoints.
` : ''}

## Component Slots:

${template.structure.slots.map(slot => `
### ${slot.name}${slot.required ? ' (Required)' : ' (Optional)'}
${slot.description}
${slot.componentTypes && slot.componentTypes.length > 0 ? `Suggested components: ${slot.componentTypes.join(', ')}` : ''}
`.trim()).join('\n\n')}

${template.structure.containerLayout ? `\nContainer Layout: ${template.structure.containerLayout}` : ''}
${template.structure.designTokens ? `\nDesign Tokens: ${JSON.stringify(template.structure.designTokens, null, 2)}` : ''}

${template.exampleCode ? `
## Example Implementation:

Follow this structure closely. Your generated code should have the same pattern:

\`\`\`tsx
${template.exampleCode}
\`\`\`

**IMPORTANT**: Use this example as a reference for structure, component usage, and patterns. Generate similar code that follows this exact structure while adapting to the user's specific requirements.
` : ''}
`.trim()
      }
    } catch (error) {
      logger.warn('Failed to load template for prompt context', { 
        templateId: options.templateId, 
        error 
      })
    }
  }

  return {
    availableComponents,
    reactComponentRules,
    designSystemGuidelines,
    responsiveDesignGuidelines,
    ctaGuidelines,
    dataFetchingGuidelines,
    dataAggregationGuidelines,
    stylingGuidelines,
    iconGuidelines,
    templateStructure,
    dataAvailability: await buildDataAvailability(),
  }
}

/**
 * Build data availability context
 * Lists available tables for agent awareness
 */
async function buildDataAvailability(): Promise<string> {
  try {
    const { getDataProvider } = await import('../../utils/dataProviderFactory')
    const provider = getDataProvider()
    const tables = await provider.getTables()

    if (tables.length === 0) {
      return ''
    }

    const dataContext = `
# Available Data Tables (MANDATORY DATA SOURCE)

**CRITICAL REQUIREMENT**: You MUST use ONLY the data from the tables listed below. DO NOT mock, hardcode, or generate fake data in your components.

The following tables contain real seed data and are the ONLY acceptable data sources:

${tables.map((table: any) => `
## ${table.tableName}
${table.rowCount ? `- Available Rows: ${table.rowCount}` : ''}
- Columns: ${table.columns.map((c: any) => `${c.name} (${c.type})`).join(', ')}
${table.primaryKey ? `- Primary Key: ${table.primaryKey}` : ''}
`.trim()).join('\n\n')}

**DATA USAGE RULES**:
1. ✅ **DO**: Fetch data from these tables using API calls or props passed from parent
2. ✅ **DO**: Use the exact column names and types specified above
3. ✅ **DO**: Handle loading states while data is being fetched
4. ❌ **DO NOT**: Create mock arrays or objects in your component code
5. ❌ **DO NOT**: Hardcode sample data like \`const data = [{ id: 1, name: 'Sample' }]\`
6. ❌ **DO NOT**: Use placeholder values like 'John Doe', 'test@example.com', etc.

**Data mocking is ONLY allowed in seed factories - NOT in generated components.**

For data-driven components (DataGrid, Charts, Lists):
- Assume data will be provided via props: \`interface Props { data: TableRow[] }\`
- OR include a \`useEffect\` hook to fetch from \`/api/data/query\`
- Display the data as-is from these tables
`.trim()

    return dataContext
  } catch (error) {
    logger.warn('Failed to fetch data availability for prompt context', { error })
    return ''
  }
}

/**
 * Build Figma context from frame metadata
 * Fetches frame structure via MCP and formats for LLM consumption
 * @internal Reserved for future use
 */
// @ts-expect-error - Reserved for future use
async function _buildFigmaContext(
  figmaOptions?: { fileUrl: string; frameIdOrName: string }
): Promise<string | undefined> {
  if (!figmaOptions) {
    return undefined
  }

  try {
    logger.info('Fetching Figma frame metadata for prompt context', { 
      fileUrl: figmaOptions.fileUrl,
      frameIdOrName: figmaOptions.frameIdOrName 
    })

    const metadata: FigmaFrameMetadata = await figmaMcpClient.fetchFrameMetadata(
      figmaOptions.fileUrl,
      figmaOptions.frameIdOrName
    )

    // Format metadata for LLM
    const figmaContext = `
# Figma Frame Reference

**Frame**: ${metadata.frameName}
**File**: ${metadata.fileKey}

## Layout Structure

- Width: ${metadata.layout.width}px
- Height: ${metadata.layout.height}px
- Layout Mode: ${metadata.layout.layoutMode}

## Frame Nodes (${metadata.nodes.length} total)

${metadata.nodes.map(node => `
### ${node.name}
- Type: ${node.type}
${node.width ? `- Width: ${node.width}px` : ''}
${node.height ? `- Height: ${node.height}px` : ''}
${node.layoutMode ? `- Layout Mode: ${node.layoutMode}` : ''}
`.trim()).join('\n\n')}

${metadata.suggestedLayout ? `\n**Suggested Layout Pattern**: ${metadata.suggestedLayout}` : ''}
${metadata.suggestedComponents && metadata.suggestedComponents.length > 0 ? `\n**Suggested Components**: ${metadata.suggestedComponents.join(', ')}` : ''}

**Instructions**: Use this Figma frame structure as a reference for the generated UI layout. Match the frame's layout mode and node hierarchy where appropriate. Use the suggested components if they fit the design intent.
`.trim()

    logger.info('Figma context built successfully', { 
      frameName: metadata.frameName,
      nodesCount: metadata.nodes.length 
    })

    return figmaContext
  } catch (error) {
    logger.warn('Failed to fetch Figma context for prompt', { 
      fileUrl: figmaOptions.fileUrl,
      frameIdOrName: figmaOptions.frameIdOrName,
      error 
    })
    
    // Return error context to inform LLM that Figma metadata is unavailable
    return `
# Figma Frame Reference (Unavailable)

**Error**: Could not fetch Figma frame metadata.
**Reason**: ${error instanceof Error ? error.message : 'Unknown error'}

**Instructions**: Proceed with generation using available components and templates. The Figma frame reference is not available for this request.
`.trim()
  }
}
