import { z } from 'zod'

/**
 * Template - Reusable UI patterns for generation
 * 
 * Templates define common UI patterns (list-detail, dashboard, form)
 * that the agent can use as structural guidance during generation.
 */

// Zod Schemas
export const TemplateLayoutSchema = z.enum([
  'list-detail',
  'dashboard',
  'form',
  'wizard',
  'master-detail',
  'kanban',
  'calendar',
  'custom',
])

export const TemplateComponentSlotSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500),
  componentTypes: z.array(z.string()).optional(), // Suggested Syncfusion components
  required: z.boolean().default(false),
})

export const TemplateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  description: z.string().max(1000),
  layout: TemplateLayoutSchema,
  structure: z.object({
    slots: z.array(TemplateComponentSlotSchema),
    containerLayout: z.enum(['vertical', 'horizontal', 'grid', 'flex']).optional(),
    designTokens: z.record(z.string(), z.any()).optional(),
  }),
  prompt: z.string().max(2000), // System prompt fragment for this template
  exampleCode: z.string().optional(), // Few-shot example showing correct structure
  responsiveGuidelines: z.string().max(1000).optional(), // Responsive design guidance (breakpoints, mobile-first)
  tags: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
})

export const CreateTemplateSchema = TemplateSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})

export const UpdateTemplateSchema = CreateTemplateSchema.partial()

// TypeScript Types
export type TemplateLayout = z.infer<typeof TemplateLayoutSchema>
export type TemplateComponentSlot = z.infer<typeof TemplateComponentSlotSchema>
export type Template = z.infer<typeof TemplateSchema>
export type CreateTemplateRequest = z.infer<typeof CreateTemplateSchema>
export type UpdateTemplateRequest = z.infer<typeof UpdateTemplateSchema>

// Template Examples/Presets
export const PRESET_TEMPLATES = {
  listDetail: {
    name: 'List-Detail',
    description: 'Master list with detail view - common for data browsing',
    layout: 'list-detail' as TemplateLayout,
    structure: {
      slots: [
        {
          name: 'list',
          description: 'Main data grid or list view',
          componentTypes: ['GridComponent'],
          required: true,
        },
        {
          name: 'detail',
          description: 'Detail panel showing selected item',
          componentTypes: ['DialogComponent', 'Form'],
          required: true,
        },
        {
          name: 'filters',
          description: 'Filter controls above list',
          componentTypes: ['DropDownListComponent', 'DatePickerComponent', 'TextBoxComponent'],
          required: false,
        },
      ],
      containerLayout: 'horizontal' as const,
    },
    prompt: `Use a list-detail layout pattern. The main area should contain a data grid for browsing items. When an item is selected, show detailed information in a side panel or dialog. Include filter controls above the grid if applicable.`,
    responsiveGuidelines: `MOBILE (<768px): Stack list above detail (vertical), use full-width GridComponent with enableAdaptiveUI={true}. Show detail in full-screen DialogComponent. TABLET (768-1024px): Horizontal split with 60/40 ratio. DESKTOP (>1024px): Horizontal split with 70/30 ratio, side panel for detail.`,
    exampleCode: `import React, { useState } from 'react'
import { GridComponent, ColumnsDirective, ColumnDirective } from '@syncfusion/ej2-react-grids'
import { DialogComponent } from '@syncfusion/ej2-react-popups'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'

interface DataItem {
  id: string
  name: string
  [key: string]: any
}

function GeneratedListDetail({ data }: { data: DataItem[] }) {
  const [selectedItem, setSelectedItem] = useState<DataItem | null>(null)
  const [showDialog, setShowDialog] = useState(false)

  const handleRowSelected = (args: any) => {
    setSelectedItem(args.data)
    setShowDialog(true)
  }

  return (
    <div style={{ display: 'flex', gap: '1rem' }}>
      <div style={{ flex: 1 }}>
        <GridComponent 
          dataSource={data}
          rowSelected={handleRowSelected}
          allowPaging={true}
          pageSettings={{ pageSize: 10 }}
        >
          <ColumnsDirective>
            <ColumnDirective field='id' headerText='ID' width='100' />
            <ColumnDirective field='name' headerText='Name' width='150' />
          </ColumnsDirective>
        </GridComponent>
      </div>
      
      <DialogComponent
        visible={showDialog}
        header="Details"
        width="400px"
        close={() => setShowDialog(false)}
      >
        {selectedItem && (
          <div>
            <h3>{selectedItem.name}</h3>
            <p>ID: {selectedItem.id}</p>
          </div>
        )}
      </DialogComponent>
    </div>
  )
}

export default GeneratedListDetail`,
    tags: ['data-browsing', 'crud'],
  },

  dashboard: {
    name: 'Dashboard',
    description: 'Overview dashboard with metrics and charts',
    layout: 'dashboard' as TemplateLayout,
    structure: {
      slots: [
        {
          name: 'metrics',
          description: 'Key metric cards',
          componentTypes: ['Card'],
          required: true,
        },
        {
          name: 'charts',
          description: 'Data visualization charts',
          componentTypes: ['ChartComponent'],
          required: true,
        },
        {
          name: 'dataGrid',
          description: 'Summary data table',
          componentTypes: ['GridComponent'],
          required: false,
        },
      ],
      containerLayout: 'grid' as const,
    },
    prompt: `Use a dashboard layout pattern. Display key metrics as cards at the top, followed by charts for data visualization. Use a grid layout to organize widgets. Include a summary data table if relevant.`,
    responsiveGuidelines: `MOBILE (<768px): Single column grid, stack all cards vertically, full-width charts. TABLET (768-1024px): 2-column grid for metric cards, full-width charts. DESKTOP (>1024px): 3-4 column grid using CSS Grid with auto-fit: gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))'. Use ChartComponent's responsive sizing.`,
    exampleCode: `import React from 'react'
import { ChartComponent, SeriesCollectionDirective, SeriesDirective } from '@syncfusion/ej2-react-charts'
import { GridComponent, ColumnsDirective, ColumnDirective, Inject, Page, Sort } from '@syncfusion/ej2-react-grids'

interface MetricCardProps {
  title: string
  value: string | number
  change?: string
}

function MetricCard({ title, value, change }: MetricCardProps) {
  return (
    <div className="e-card" style={{ padding: '1rem' }}>
      <h4>{title}</h4>
      <p style={{ fontSize: '2rem', fontWeight: 'bold' }}>{value}</p>
      {change && <span>{change}</span>}
    </div>
  )
}

function GeneratedDashboard({ data, chartData }: { data: any[], chartData: any[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
      <MetricCard title="Total Sales" value="$125,000" change="+12%" />
      <MetricCard title="Orders" value="342" change="+8%" />
      <MetricCard title="Customers" value="89" change="+15%" />
      
      <div style={{ gridColumn: 'span 2' }}>
        <ChartComponent primaryXAxis={{ valueType: 'Category' }}>
          <SeriesCollectionDirective>
            <SeriesDirective dataSource={chartData} xName='month' yName='sales' type='Column' />
          </SeriesCollectionDirective>
        </ChartComponent>
      </div>
      
      <div style={{ gridColumn: 'span 3' }}>
        <GridComponent dataSource={data} allowPaging={true} allowSorting={true} enableAdaptiveUI={true}>
          <Inject services={[Page, Sort]} />
          <ColumnsDirective>
            <ColumnDirective field='id' headerText='ID' width='100' />
            <ColumnDirective field='name' headerText='Name' width='150' />
          </ColumnsDirective>
        </GridComponent>
      </div>
    </div>
  )
}

export default GeneratedDashboard`,
    tags: ['analytics', 'overview'],
  },

  form: {
    name: 'Form',
    description: 'Data entry form with validation',
    layout: 'form' as TemplateLayout,
    structure: {
      slots: [
        {
          name: 'inputs',
          description: 'Form input fields',
          componentTypes: ['TextBoxComponent', 'DropDownListComponent', 'DatePickerComponent'],
          required: true,
        },
        {
          name: 'actions',
          description: 'Form action buttons',
          componentTypes: ['ButtonComponent'],
          required: true,
        },
        {
          name: 'validation',
          description: 'Validation messages',
          componentTypes: [],
          required: false,
        },
      ],
      containerLayout: 'vertical' as const,
    },
    prompt: `Use a form layout pattern. Organize input fields vertically with clear labels. Include validation feedback. Provide action buttons (Submit, Cancel) at the bottom.`,
    responsiveGuidelines: `MOBILE (<768px): Full-width form fields (width: 100%), stack all inputs vertically, full-width buttons. TABLET (768-1024px): 2-column grid for related fields, full-width text areas. DESKTOP (>1024px): Max form width 800px, centered. Use Syncfusion floatLabelType='Auto' for better mobile UX.`,
    exampleCode: `import React, { useState } from 'react'
import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'
import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'

function GeneratedForm({ onSubmit }: { onSubmit: (data: any) => void }) {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    date: null
  })

  const handleSubmit = () => {
    onSubmit(formData)
  }

  return (
    <div style={{ maxWidth: '500px', padding: '2rem' }}>
      <h2>Data Entry Form</h2>
      
      <div className="e-input-group" style={{ marginBottom: '1rem' }}>
        <label htmlFor="name">Name</label>
        <TextBoxComponent 
          id="name"
          placeholder="Enter name"
          value={formData.name}
          change={(e) => setFormData({ ...formData, name: e.value })}
        />
      </div>
      
      <div className="e-input-group" style={{ marginBottom: '1rem' }}>
        <label htmlFor="category">Category</label>
        <DropDownListComponent
          id="category"
          dataSource={['Option 1', 'Option 2', 'Option 3']}
          value={formData.category}
          change={(e) => setFormData({ ...formData, category: e.value })}
        />
      </div>
      
      <div className="e-input-group" style={{ marginBottom: '1rem' }}>
        <label htmlFor="date">Date</label>
        <DatePickerComponent
          id="date"
          value={formData.date}
          change={(e) => setFormData({ ...formData, date: e.value })}
        />
      </div>
      
      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '2rem' }}>
        <ButtonComponent cssClass="e-primary" onClick={handleSubmit}>Submit</ButtonComponent>
        <ButtonComponent cssClass="e-outline">Cancel</ButtonComponent>
      </div>
    </div>
  )
}

export default GeneratedForm`,
    tags: ['data-entry', 'crud'],
  },
} as const
