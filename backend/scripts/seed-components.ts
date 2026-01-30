import { getDatabase } from '../src/data/db/sqlite'

const sampleComponents = [
  // === DATA MANAGEMENT ===
  {
    libraryKey: 'syncfusion',
    componentName: 'GridComponent',
    importPath: '@syncfusion/ej2-react-grids',
    propsSchema: {
      dataSource: { type: 'array', required: true, description: 'The data source for the grid' },
      columns: { type: 'array', required: false, description: 'Column definitions' },
      allowPaging: { type: 'boolean', required: false, description: 'Enable pagination' },
      allowSorting: { type: 'boolean', required: false, description: 'Enable sorting' },
      allowFiltering: { type: 'boolean', required: false, description: 'Enable filtering' },
      editSettings: { type: 'object', required: false, description: 'Edit mode configuration' },
      toolbar: { type: 'array', required: false, description: 'Toolbar items' },
    },
    usageGuidelines: 'A powerful data grid component with features like sorting, filtering, grouping, and editing. Use for displaying tabular data with advanced features.',
    examples: [
      '<GridComponent dataSource={data} allowPaging={true} allowSorting={true}><ColumnsDirective><ColumnDirective field="id" headerText="ID" /><ColumnDirective field="name" headerText="Name" /></ColumnsDirective></GridComponent>',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'ListViewComponent',
    importPath: '@syncfusion/ej2-react-lists',
    propsSchema: {
      dataSource: { type: 'array', required: true, description: 'List data source' },
      fields: { type: 'object', required: false, description: 'Field mappings for text and id' },
      headerTitle: { type: 'string', required: false, description: 'List header text' },
      showHeader: { type: 'boolean', required: false, description: 'Show header' },
      select: { type: 'function', required: false, description: 'Item select handler' },
    },
    usageGuidelines: 'Display list of items with selection and grouping capabilities. Use for menus, file lists, and item selections.',
    examples: [
      '<ListViewComponent dataSource={items} fields={{ text: "name", id: "id" }} headerTitle="Menu" showHeader={true} />',
    ],
  },

  // === INPUTS & FORMS ===
  {
    libraryKey: 'syncfusion',
    componentName: 'TextBoxComponent',
    importPath: '@syncfusion/ej2-react-inputs',
    propsSchema: {
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      value: { type: 'string', required: false, description: 'Input value' },
      type: { type: 'string', required: false, description: 'Input type (text, password, email, etc.)' },
      floatLabelType: { type: 'string', required: false, description: 'Floating label behavior (Auto, Always, Never)' },
      change: { type: 'function', required: false, description: 'Change event handler' },
      multiline: { type: 'boolean', required: false, description: 'Enable multiline textarea' },
    },
    usageGuidelines: 'An input field component with validation and formatting capabilities. Use for text input fields in forms.',
    examples: [
      '<TextBoxComponent placeholder="Enter your name" floatLabelType="Auto" />',
      '<TextBoxComponent type="email" placeholder="Email address" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'NumericTextBoxComponent',
    importPath: '@syncfusion/ej2-react-inputs',
    propsSchema: {
      value: { type: 'number', required: false, description: 'Numeric value' },
      format: { type: 'string', required: false, description: 'Number format (e.g., "c2" for currency)' },
      min: { type: 'number', required: false, description: 'Minimum value' },
      max: { type: 'number', required: false, description: 'Maximum value' },
      step: { type: 'number', required: false, description: 'Increment/decrement step' },
    },
    usageGuidelines: 'Numeric input with formatting, min/max validation, and spin buttons. Use for numbers, currency, percentages.',
    examples: [
      '<NumericTextBoxComponent value={100} format="c2" min={0} max={1000} />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'CheckBoxComponent',
    importPath: '@syncfusion/ej2-react-buttons',
    propsSchema: {
      label: { type: 'string', required: false, description: 'Checkbox label' },
      checked: { type: 'boolean', required: false, description: 'Checked state' },
      disabled: { type: 'boolean', required: false, description: 'Disable checkbox' },
      change: { type: 'function', required: false, description: 'Change event handler' },
    },
    usageGuidelines: 'Checkbox for boolean selections. Use for toggles, agreements, and multi-select options.',
    examples: [
      '<CheckBoxComponent label="I agree to terms" checked={agreed} />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'RadioButtonComponent',
    importPath: '@syncfusion/ej2-react-buttons',
    propsSchema: {
      label: { type: 'string', required: false, description: 'Radio button label' },
      name: { type: 'string', required: false, description: 'Group name for radio buttons' },
      value: { type: 'string', required: false, description: 'Radio button value' },
      checked: { type: 'boolean', required: false, description: 'Checked state' },
      change: { type: 'function', required: false, description: 'Change event handler' },
    },
    usageGuidelines: 'Radio button for single selection from multiple options. Use grouped radio buttons for exclusive choices.',
    examples: [
      '<RadioButtonComponent label="Option A" name="group1" value="a" checked={selected === "a"} />',
    ],
  },

  // === BUTTONS ===
  {
    libraryKey: 'syncfusion',
    componentName: 'ButtonComponent',
    importPath: '@syncfusion/ej2-react-buttons',
    propsSchema: {
      content: { type: 'string', required: false, description: 'Button text content' },
      isPrimary: { type: 'boolean', required: false, description: 'Primary button style' },
      disabled: { type: 'boolean', required: false, description: 'Disable the button' },
      iconCss: { type: 'string', required: false, description: 'Icon CSS class' },
      onClick: { type: 'function', required: false, description: 'Click event handler' },
    },
    usageGuidelines: 'A versatile button component with various styles and states. Use for user actions and form submissions.',
    examples: [
      '<ButtonComponent isPrimary={true}>Submit</ButtonComponent>',
      '<ButtonComponent iconCss="e-icons e-add">Add Item</ButtonComponent>',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'DropDownButtonComponent',
    importPath: '@syncfusion/ej2-react-splitbuttons',
    propsSchema: {
      content: { type: 'string', required: false, description: 'Button text' },
      items: { type: 'array', required: true, description: 'Dropdown menu items' },
      select: { type: 'function', required: false, description: 'Item select handler' },
    },
    usageGuidelines: 'Button with dropdown menu. Use for actions with multiple options (e.g., Export, Share).',
    examples: [
      '<DropDownButtonComponent content="Export" items={[{text: "PDF"}, {text: "Excel"}]} />',
    ],
  },

  // === DROPDOWNS & PICKERS ===
  {
    libraryKey: 'syncfusion',
    componentName: 'DropDownListComponent',
    importPath: '@syncfusion/ej2-react-dropdowns',
    propsSchema: {
      dataSource: { type: 'array', required: true, description: 'The data source for options' },
      fields: { type: 'object', required: false, description: 'Mapping of text and value fields' },
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      value: { type: 'any', required: false, description: 'Selected value' },
      change: { type: 'function', required: false, description: 'Change event handler' },
    },
    usageGuidelines: 'A dropdown list component for selecting from predefined options. Use for single-selection dropdowns.',
    examples: [
      '<DropDownListComponent dataSource={countries} fields={{ text: "name", value: "code" }} placeholder="Select a country" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'MultiSelectComponent',
    importPath: '@syncfusion/ej2-react-dropdowns',
    propsSchema: {
      dataSource: { type: 'array', required: true, description: 'Data source for options' },
      fields: { type: 'object', required: false, description: 'Field mappings' },
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      value: { type: 'array', required: false, description: 'Selected values array' },
      mode: { type: 'string', required: false, description: 'Display mode (Default, Box, Delimiter)' },
    },
    usageGuidelines: 'Multi-select dropdown for selecting multiple items. Use for tags, categories, multi-option filters.',
    examples: [
      '<MultiSelectComponent dataSource={skills} fields={{ text: "name", value: "id" }} mode="Box" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'ComboBoxComponent',
    importPath: '@syncfusion/ej2-react-dropdowns',
    propsSchema: {
      dataSource: { type: 'array', required: true, description: 'Data source' },
      fields: { type: 'object', required: false, description: 'Field mappings' },
      allowCustom: { type: 'boolean', required: false, description: 'Allow custom values' },
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
    },
    usageGuidelines: 'Dropdown with auto-complete and custom value support. Use when users need to type or select.',
    examples: [
      '<ComboBoxComponent dataSource={cities} allowCustom={true} placeholder="City" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'AutoCompleteComponent',
    importPath: '@syncfusion/ej2-react-dropdowns',
    propsSchema: {
      dataSource: { type: 'array', required: true, description: 'Data source for suggestions' },
      fields: { type: 'object', required: false, description: 'Field mappings' },
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      minLength: { type: 'number', required: false, description: 'Minimum characters before suggestions' },
    },
    usageGuidelines: 'Text input with auto-complete suggestions. Use for search boxes and text fields with suggestions.',
    examples: [
      '<AutoCompleteComponent dataSource={searchTerms} placeholder="Search..." minLength={2} />',
    ],
  },

  // === DATE & TIME ===
  {
    libraryKey: 'syncfusion',
    componentName: 'DatePickerComponent',
    importPath: '@syncfusion/ej2-react-calendars',
    propsSchema: {
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      value: { type: 'date', required: false, description: 'Selected date value' },
      format: { type: 'string', required: false, description: 'Date format string' },
      min: { type: 'date', required: false, description: 'Minimum selectable date' },
      max: { type: 'date', required: false, description: 'Maximum selectable date' },
    },
    usageGuidelines: 'A date picker component for selecting dates. Use for date selection in forms and filters.',
    examples: [
      '<DatePickerComponent placeholder="Select a date" format="yyyy-MM-dd" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'DateRangePickerComponent',
    importPath: '@syncfusion/ej2-react-calendars',
    propsSchema: {
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      startDate: { type: 'date', required: false, description: 'Range start date' },
      endDate: { type: 'date', required: false, description: 'Range end date' },
      format: { type: 'string', required: false, description: 'Date format' },
    },
    usageGuidelines: 'Pick a date range (start and end dates). Use for date range filters and reporting periods.',
    examples: [
      '<DateRangePickerComponent placeholder="Select date range" format="yyyy-MM-dd" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'TimePickerComponent',
    importPath: '@syncfusion/ej2-react-calendars',
    propsSchema: {
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      value: { type: 'date', required: false, description: 'Selected time' },
      format: { type: 'string', required: false, description: 'Time format (e.g., "HH:mm")' },
      step: { type: 'number', required: false, description: 'Time interval in minutes' },
    },
    usageGuidelines: 'Time picker for selecting time of day. Use for scheduling, appointments, and time-based forms.',
    examples: [
      '<TimePickerComponent placeholder="Select time" format="HH:mm" step={30} />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'DateTimePickerComponent',
    importPath: '@syncfusion/ej2-react-calendars',
    propsSchema: {
      placeholder: { type: 'string', required: false, description: 'Placeholder text' },
      value: { type: 'date', required: false, description: 'Selected date and time' },
      format: { type: 'string', required: false, description: 'DateTime format' },
    },
    usageGuidelines: 'Combined date and time picker. Use for event scheduling and precise datetime selection.',
    examples: [
      '<DateTimePickerComponent placeholder="Select date and time" format="yyyy-MM-dd HH:mm" />',
    ],
  },

  // === CHARTS & VISUALIZATION ===
  {
    libraryKey: 'syncfusion',
    componentName: 'ChartComponent',
    importPath: '@syncfusion/ej2-react-charts',
    propsSchema: {
      primaryXAxis: { type: 'object', required: false, description: 'X-axis configuration' },
      primaryYAxis: { type: 'object', required: false, description: 'Y-axis configuration' },
      title: { type: 'string', required: false, description: 'Chart title' },
      legendSettings: { type: 'object', required: false, description: 'Legend configuration' },
    },
    usageGuidelines: 'A comprehensive charting component with multiple chart types. Use for data visualization with various chart types (line, bar, pie, etc.). CRITICAL: Always inject required services - axis type services (Category, DateTime, etc.) and series type services (ColumnSeries, LineSeries, etc.).',
    examples: [
      '<ChartComponent primaryXAxis={{ valueType: "Category" }} title="Sales Report"><Inject services={[Category, LineSeries, Legend]} /><SeriesCollectionDirective><SeriesDirective dataSource={data} xName="month" yName="sales" type="Line" /></SeriesCollectionDirective></ChartComponent>',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'AccumulationChartComponent',
    importPath: '@syncfusion/ej2-react-charts',
    propsSchema: {
      title: { type: 'string', required: false, description: 'Chart title' },
      legendSettings: { type: 'object', required: false, description: 'Legend settings' },
      tooltip: { type: 'object', required: false, description: 'Tooltip settings - MUST be on AccumulationChartComponent, NOT on AccumulationSeriesDirective. Example: tooltip={{ enable: true }}' },
    },
    usageGuidelines: 'Pie, doughnut, pyramid, and funnel charts. Use for part-to-whole visualizations and conversion funnels. CRITICAL: Always inject required services - PieSeries (for pie charts), AccumulationLegend (for legend), AccumulationDataLabel (for labels), AccumulationTooltip (for tooltips). NOTE: The tooltip prop goes on AccumulationChartComponent, NOT on AccumulationSeriesDirective.',
    examples: [
      '<AccumulationChartComponent title="Market Share" tooltip={{ enable: true }}><Inject services={[PieSeries, AccumulationLegend, AccumulationDataLabel, AccumulationTooltip]} /><AccumulationSeriesCollectionDirective><AccumulationSeriesDirective dataSource={data} xName="category" yName="value" type="Pie" dataLabel={{ visible: true, name: "category", position: "Inside" }} /></AccumulationSeriesCollectionDirective></AccumulationChartComponent>',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'ProgressBarComponent',
    importPath: '@syncfusion/ej2-react-progressbar',
    propsSchema: {
      value: { type: 'number', required: true, description: 'Current progress value (0-100)' },
      type: { type: 'string', required: false, description: 'Progress bar type (Linear, Circular)' },
      showProgressValue: { type: 'boolean', required: false, description: 'Show progress percentage' },
    },
    usageGuidelines: 'Display progress of tasks or operations. Use for loading states, file uploads, task completion.',
    examples: [
      '<ProgressBarComponent value={65} type="Linear" showProgressValue={true} />',
    ],
  },

  // === LAYOUTS ===
  {
    libraryKey: 'syncfusion',
    componentName: 'DashboardLayoutComponent',
    importPath: '@syncfusion/ej2-react-layouts',
    propsSchema: {
      columns: { type: 'number', required: false, description: 'Number of columns' },
      cellSpacing: { type: 'array', required: false, description: 'Cell spacing [x, y]' },
      allowResizing: { type: 'boolean', required: false, description: 'Allow panel resizing' },
      allowDragging: { type: 'boolean', required: false, description: 'Allow panel dragging' },
    },
    usageGuidelines: 'Drag-and-drop dashboard layout with resizable panels. Use for customizable dashboards and widget layouts.',
    examples: [
      '<DashboardLayoutComponent columns={6} allowDragging={true} allowResizing={true} />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'TimelineComponent',
    importPath: '@syncfusion/ej2-react-layouts',
    propsSchema: {
      items: { type: 'array', required: true, description: 'Timeline items with content and date' },
      orientation: { type: 'string', required: false, description: 'Horizontal or Vertical timeline' },
      align: { type: 'string', required: false, description: 'Timeline alignment' },
    },
    usageGuidelines: 'Timeline component for displaying chronological events. Use for activity feeds, project milestones, and event histories.',
    examples: [
      '<TimelineComponent items={timelineData} orientation="Vertical" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'SplitterComponent',
    importPath: '@syncfusion/ej2-react-layouts',
    propsSchema: {
      orientation: { type: 'string', required: false, description: 'Horizontal or Vertical' },
      separatorSize: { type: 'number', required: false, description: 'Separator width in pixels' },
    },
    usageGuidelines: 'Resizable split panels. Use for side-by-side layouts with adjustable sizes.',
    examples: [
      '<SplitterComponent orientation="Horizontal"><PanesDirective><PaneDirective size="50%" /><PaneDirective size="50%" /></PanesDirective></SplitterComponent>',
    ],
  },

  // === NAVIGATION ===
  {
    libraryKey: 'syncfusion',
    componentName: 'TabComponent',
    importPath: '@syncfusion/ej2-react-navigations',
    propsSchema: {
      items: { type: 'array', required: false, description: 'Tab items with header and content' },
      selectedItem: { type: 'number', required: false, description: 'Active tab index' },
    },
    usageGuidelines: 'Tabbed navigation for organizing content. Use for multi-section forms and content organization.',
    examples: [
      '<TabComponent><TabItemsDirective><TabItemDirective header={{ text: "Tab 1" }} content="Content 1" /><TabItemDirective header={{ text: "Tab 2" }} content="Content 2" /></TabItemsDirective></TabComponent>',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'AccordionComponent',
    importPath: '@syncfusion/ej2-react-navigations',
    propsSchema: {
      items: { type: 'array', required: false, description: 'Accordion items' },
      expandMode: { type: 'string', required: false, description: 'Single or Multiple expansion' },
    },
    usageGuidelines: 'Collapsible accordion panels. Use for FAQs, settings panels, and expandable sections.',
    examples: [
      '<AccordionComponent><AccordionItemsDirective><AccordionItemDirective header="Section 1" content="Content 1" /><AccordionItemDirective header="Section 2" content="Content 2" /></AccordionItemsDirective></AccordionComponent>',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'MenuComponent',
    importPath: '@syncfusion/ej2-react-navigations',
    propsSchema: {
      items: { type: 'array', required: true, description: 'Menu items with text and url' },
      orientation: { type: 'string', required: false, description: 'Horizontal or Vertical' },
    },
    usageGuidelines: 'Hierarchical menu component. Use for navigation menus and context menus.',
    examples: [
      '<MenuComponent items={menuItems} orientation="Horizontal" />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'ToolbarComponent',
    importPath: '@syncfusion/ej2-react-navigations',
    propsSchema: {
      items: { type: 'array', required: true, description: 'Toolbar button items' },
      overflowMode: { type: 'string', required: false, description: 'Overflow behavior' },
    },
    usageGuidelines: 'Toolbar with buttons and overflow support. Use for action bars and command toolbars.',
    examples: [
      '<ToolbarComponent items={[{text: "Cut"}, {text: "Copy"}, {text: "Paste"}]} />',
    ],
  },

  // === POPUPS & DIALOGS ===
  {
    libraryKey: 'syncfusion',
    componentName: 'DialogComponent',
    importPath: '@syncfusion/ej2-react-popups',
    propsSchema: {
      header: { type: 'string', required: false, description: 'Dialog header text' },
      content: { type: 'string', required: false, description: 'Dialog content' },
      visible: { type: 'boolean', required: false, description: 'Dialog visibility' },
      showCloseIcon: { type: 'boolean', required: false, description: 'Show close button' },
      width: { type: 'string', required: false, description: 'Dialog width' },
      buttons: { type: 'array', required: false, description: 'Dialog action buttons' },
    },
    usageGuidelines: 'A modal dialog component for displaying content overlays. Use for modal dialogs, confirmations, and forms.',
    examples: [
      '<DialogComponent header="Confirmation" content="Are you sure?" visible={isOpen} showCloseIcon={true} />',
    ],
  },
  {
    libraryKey: 'syncfusion',
    componentName: 'TooltipComponent',
    importPath: '@syncfusion/ej2-react-popups',
    propsSchema: {
      content: { type: 'string', required: true, description: 'Tooltip text' },
      position: { type: 'string', required: false, description: 'Tooltip position (TopCenter, BottomCenter, etc.)' },
    },
    usageGuidelines: 'Tooltip for displaying hints on hover. Use for providing contextual help and additional information.',
    examples: [
      '<TooltipComponent content="Click to edit"><ButtonComponent>Edit</ButtonComponent></TooltipComponent>',
    ],
  },

  // === NOTIFICATIONS ===
  {
    libraryKey: 'syncfusion',
    componentName: 'ToastComponent',
    importPath: '@syncfusion/ej2-react-notifications',
    propsSchema: {
      title: { type: 'string', required: false, description: 'Toast title' },
      content: { type: 'string', required: false, description: 'Toast message' },
      position: { type: 'object', required: false, description: 'Toast position (X, Y)' },
      timeOut: { type: 'number', required: false, description: 'Auto-dismiss time in ms' },
    },
    usageGuidelines: 'Toast notifications for temporary messages. Use for success/error messages and system notifications.',
    examples: [
      '<ToastComponent title="Success" content="Operation completed" position={{ X: "Right", Y: "Top" }} timeOut={3000} />',
    ],
  },
  // Note: BadgeComponent does not exist in Syncfusion React. Badges are CSS-based using e-badge classes.
  // See: https://ej2.syncfusion.com/react/documentation/badge/getting-started
]

async function seedComponents() {
  const db = getDatabase()

  console.log('🌱 Seeding component registry...')

  for (const component of sampleComponents) {
    try {
      const stmt = db.prepare(`
        INSERT INTO component_registry (
          id,
          library_key,
          component_name,
          import_path,
          props_schema,
          usage_guidelines,
          design_tokens,
          examples,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)

      stmt.run(
        `${component.libraryKey}-${component.componentName}-${Date.now()}`,
        component.libraryKey,
        component.componentName,
        component.importPath,
        JSON.stringify(component.propsSchema),
        component.usageGuidelines,
        JSON.stringify({}), // Empty design tokens for now
        JSON.stringify(component.examples)
      )

      console.log(`  ✓ Added ${component.componentName}`)
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (message.includes('UNIQUE constraint failed')) {
        console.log(`  ⊙ ${component.componentName} already exists, skipping`)
      } else {
        console.error(`  ✗ Error adding ${component.componentName}:`, message)
      }
    }
  }

  const count = db.prepare('SELECT COUNT(*) as count FROM component_registry').get() as {
    count: number
  }
  console.log(`\n✅ Component registry seeded! Total components: ${count.count}`)
}

seedComponents().catch(console.error)
