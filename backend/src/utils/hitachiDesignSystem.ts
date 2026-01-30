import fs from 'fs';
import path from 'path';
import { logger } from './logger';

export interface HitachiDesignSystem {
  version: string;
  lastUpdated: string;
  designSystem: {
    name: string;
    description: string;
    documentation?: string;
  };
  activeTheme?: string; // "light" or "dark"
  themes?: {
    dark?: {
      colorTokens: Record<string, Record<string, string>>;
    };
    light?: {
      colorTokens: Record<string, Record<string, string>>;
    };
  };
  colorTokens: Record<string, Record<string, string>>; // backward compatibility
  spacing: {
    description: string;
    units: Record<string, string>;
  };
  breakpoints: {
    description: string;
    values: Record<string, {
      minWidth: string;
      gutter: string;
      columns: number;
    }>;
  };
  icons: {
    description: string;
    package: string;
    sizes: Record<string, string>;
    usage?: string;
    availableIcons: string[];
    customSvg?: {
      enabled: boolean;
      description: string;
      example: string;
    };
  };
  layoutComponents: {
    description?: string;
  } & Record<string, {
    element?: string;
    description: string;
    props?: Record<string, unknown>;
    classes?: string[];
    responsive?: string[];
    customClasses?: Record<string, string>;
    example: string;
  }>;
  stylingApproach: {
    primary: string;
    description: string;
    alternative?: string;
    syncfusionIntegration?: {
      cssClass: string;
      example: string;
    };
    prohibitions: string[];
  };
  utilityClasses: {
    description: string;
    prefix?: string;
    examples: Record<string, Record<string, string>>;
    cssVariables?: {
      description: string;
      examples: Record<string, string>;
    };
  };
  componentStyling: Record<string, {
    component?: string;
    element?: string;
    description?: string;
    elements?: string[];
    props?: Record<string, unknown>;
    customClasses?: Record<string, string>;
    example: string;
  }>;
  codeGenerationRules: {
    dataFetching: unknown;
    styling: unknown;
    layout: unknown;
    colorUsage: unknown;
    accessibility: unknown;
  };
  validationRules: {
    colorValidation: {
      allowed: string[];
      pattern: string;
    };
    spacingValidation: {
      allowed: string[];
      pattern: string;
    };
    breakpointValidation: {
      allowed: string[];
      pattern: string;
    };
  };
}

/**
 * Load the Hitachi Design System configuration from JSON file
 * This configuration can be edited manually or via browser UI
 */
export function loadHitachiDesignSystem(): HitachiDesignSystem {
  try {
    const configPath = path.resolve(process.cwd(), 'src', 'data', 'design-system', 'hitachi-design-system.json');
    
    if (!fs.existsSync(configPath)) {
      logger.error('Hitachi Design System configuration not found', { configPath });
      throw new Error(`Design system config not found at ${configPath}`);
    }
    
    const configData = fs.readFileSync(configPath, 'utf-8');
    const config: HitachiDesignSystem = JSON.parse(configData);
    
    logger.info('Hitachi Design System configuration loaded', { 
      version: config.version,
      lastUpdated: config.lastUpdated 
    });
    
    return config;
  } catch (error) {
    logger.error('Failed to load Hitachi Design System configuration', { error });
    throw error;
  }
}

/**
 * Save updated Hitachi Design System configuration
 * Allows designers to edit the configuration via browser UI
 */
export function saveHitachiDesignSystem(config: HitachiDesignSystem): void {
  try {
    const configPath = path.resolve(process.cwd(), 'src', 'data', 'design-system', 'hitachi-design-system.json');
    
    // Update lastUpdated timestamp
    config.lastUpdated = new Date().toISOString().split('T')[0];
    
    // Write with pretty formatting for readability
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf-8');
    
    logger.info('Hitachi Design System configuration saved', { 
      version: config.version,
      lastUpdated: config.lastUpdated 
    });
  } catch (error) {
    logger.error('Failed to save Hitachi Design System configuration', { error });
    throw error;
  }
}

/**
 * Get active color tokens based on activeTheme
 */
export function getActiveColorTokens(config: HitachiDesignSystem): Record<string, Record<string, string>> {
  // If themes exist and activeTheme is set, use theme-specific tokens
  if (config.themes && config.activeTheme) {
    const themeTokens = config.activeTheme === 'light' 
      ? config.themes.light?.colorTokens 
      : config.themes.dark?.colorTokens;
    
    if (themeTokens) {
      return themeTokens;
    }
  }
  
  // Fallback to root colorTokens for backward compatibility
  return config.colorTokens;
}

/**
 * Get all available color tokens as formatted list
 */
export function getColorTokensList(config: HitachiDesignSystem): string {
  const tokens: string[] = [];
  const activeTokens = getActiveColorTokens(config);
  
  // Add theme context if available
  if (config.activeTheme && config.themes) {
    tokens.push(`\n### Active Theme: ${config.activeTheme}\n`);
  }
  
  for (const [category, colors] of Object.entries(activeTokens)) {
    const { description, ...colorValues } = colors;
    tokens.push(`\n### ${category.charAt(0).toUpperCase() + category.slice(1)} Colors`);
    if (description) {
      tokens.push(`${description}`);
    }
    tokens.push('');
    for (const [name, value] of Object.entries(colorValues)) {
      tokens.push(`- \`${name}\`: ${value}`);
    }
  }
  
  return tokens.join('\n');
}

/**
 * Get all utility class examples as formatted list
 */
export function getUtilityClassesList(config: HitachiDesignSystem): string {
  const classes: string[] = [];
  
  for (const [category, examples] of Object.entries(config.utilityClasses.examples)) {
    classes.push(`\n### ${category.charAt(0).toUpperCase() + category.slice(1)}`);
    for (const [className, description] of Object.entries(examples)) {
      classes.push(`- \`${className}\`: ${description}`);
    }
  }
  
  return classes.join('\n');
}

/**
 * Generate markdown documentation for styling guidelines
 */
export function generateStylingGuidelines(config: HitachiDesignSystem): string {
  return `
# Hitachi Next Design System Styling Guidelines

${config.designSystem.description}

## Design System Overview

**Package**: ${config.icons.package}
**Documentation**: ${config.designSystem.documentation}

## Styling Approach

**Primary Method**: ${config.stylingApproach.primary}
${config.stylingApproach.description}

${config.stylingApproach.syncfusionIntegration ? `
### Syncfusion Integration

${config.stylingApproach.syncfusionIntegration.cssClass}

**Example**: \`${config.stylingApproach.syncfusionIntegration.example}\`
` : ''}

**Alternative**: ${config.stylingApproach.alternative || 'N/A'}

### Prohibitions

${config.stylingApproach.prohibitions.map(p => `- ${p}`).join('\n')}

## Color Tokens

### Automatic Component Theming (Material 3)

**ALL Syncfusion components automatically inherit Hitachi colors via Material 3 CSS variable overrides.** No custom classes needed!

Syncfusion Material 3 theme uses RGB-based CSS variables (\`--color-sf-primary\`, \`--color-sf-success\`, etc.) that are customized with Hitachi colors.

### Theme Support

The design system uses Material 3 theme with light and dark modes. Colors automatically adapt when users toggle the theme switcher (uses \`.e-dark-mode\` class).

\`\`\`tsx
// Correct - Use Syncfusion's native classes (automatically themed via Material 3)
<ButtonComponent cssClass="e-primary">Save</ButtonComponent>
<ButtonComponent cssClass="e-success">Confirm</ButtonComponent>
<ButtonComponent cssClass="e-warning">Warning</ButtonComponent>
<ButtonComponent cssClass="e-danger">Delete</ButtonComponent>

// Correct - For layout/custom elements, use utility classes
<div className="ds-p-md ds-flex ds-gap-sm">
  <span className="ds-text-primary">Themed text</span>
</div>

// Correct - CSS variables for dynamic styling
<div style={{ backgroundColor: 'var(--ds-color-primary)' }}>Dynamic color</div>

// Wrong - DO NOT USE
<HvButton color="positive">Save</HvButton> // ❌ No Hitachi Vantara components
<div style={{ background: "#3B82F6" }} /> // ❌ No hex colors
<div style={{ color: "blue" }} /> // ❌ No raw CSS colors
<ButtonComponent cssClass="ds-btn-primary">Save</ButtonComponent> // ❌ No custom ds-btn-* classes needed
\`\`\`

**IMPORTANT**: 
- Syncfusion components: Use native classes (e-primary, e-success, e-warning, e-danger)
- Material 3 handles theming automatically with RGB variables
- Custom elements: Use utility classes (ds-p-md, ds-flex, ds-text-primary) or CSS variables
- NEVER use hardcoded hex colors - they won't adapt to theme changes

${getColorTokensList(config)}

## Spacing System

Based on 8px grid. Use spacing tokens in utility classes:

${Object.entries(config.spacing.units).map(([name, value]) => `- \`${name}\`: ${value}`).join('\n')}

## Utility Classes

${config.utilityClasses.description}

${getUtilityClassesList(config)}

## Responsive Design

Use responsive class suffixes for breakpoint-specific styles:

${Object.entries(config.breakpoints.values).map(([name, bp]) => 
  `- \`ds-*-${name}-*\` - min-width: ${bp.minWidth}, ${bp.columns} columns, ${bp.gutter} gutter`
).join('\n')}

Example:
\`\`\`tsx
<div className="ds-grid ds-grid-cols-2 ds-grid-cols-md-6 ds-gap-sm">
  {/* Responsive grid: 2 cols default, 6 cols at md breakpoint */}
</div>
\`\`\`

## Layout Components

${Object.entries(config.layoutComponents)
  .filter(([name]) => name !== 'description')
  .map(([name, comp]) => {
    if (typeof comp === 'string') return '';
    return `
### ${name}

${comp.description}

**Example**:
\`\`\`tsx
${comp.example}
\`\`\`
`;
  }).join('\n')}

## Component Styling

${Object.entries(config.componentStyling).map(([name, comp]) => `
### ${name}

**Example**:
\`\`\`tsx
${comp.example}
\`\`\`
`).join('\n')}

## Icons

${config.icons.description}

**Package**: \`${config.icons.package}\`
**Sizes**: ${Object.entries(config.icons.sizes).map(([k, v]) => `${k} (${v})`).join(', ')}
${config.icons.usage ? `\n**Usage**: ${config.icons.usage}` : ''}

### Icon Usage with Syncfusion

\`\`\`tsx
// Method 1: Syncfusion e-icons CSS classes (automatically themed)
<ButtonComponent cssClass="e-primary">
  <span className="e-icons e-add"></span> Add Item
</ButtonComponent>

// Method 2: Custom SVG inline (when Syncfusion icons insufficient)
<ButtonComponent cssClass="e-primary">
  <svg className="ds-icon-sm" viewBox="0 0 24 24">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
  </svg>
  Save
</ButtonComponent>

${config.icons.customSvg?.enabled ? `
// Custom SVG support enabled
${config.icons.customSvg.description}
Example: ${config.icons.customSvg.example}
` : ''}
\`\`\`

### Available Syncfusion e-icons

${config.icons.availableIcons.join(', ')}

## Code Generation Rules

### Data Fetching

${JSON.stringify(config.codeGenerationRules.dataFetching, null, 2)}

### Styling

${JSON.stringify(config.codeGenerationRules.styling, null, 2)}

### Layout

${JSON.stringify(config.codeGenerationRules.layout, null, 2)}

### Accessibility

${JSON.stringify(config.codeGenerationRules.accessibility, null, 2)}

## Validation Rules

### Allowed Color Tokens

${config.validationRules.colorValidation.allowed.join(', ')}

### Allowed Spacing Tokens

${config.validationRules.spacingValidation.allowed.join(', ')}

### Allowed Breakpoints

${config.validationRules.breakpointValidation.allowed.join(', ')}
`.trim();
}

/**
 * Generate data fetching guidelines from config
 */
export function generateDataFetchingGuidelines(config: HitachiDesignSystem): string {
  const rules = config.codeGenerationRules.dataFetching as {
    pattern: string;
    errorHandling: string;
    apiEndpoint: string;
    prohibitions: string[];
  };
  
  return `
# Data Fetching Guidelines

**Pattern**: ${rules.pattern}
**Error Handling**: ${rules.errorHandling}
**API Endpoint**: \`${rules.apiEndpoint}\`

## Required Pattern

\`\`\`typescript
const [data, setData] = useState<DataType[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)

useEffect(() => {
  async function fetchData() {
    try {
      setLoading(true)
      const response = await fetch('${rules.apiEndpoint}', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          tableName: 'your_table_name',
          limit: 100 
        })
      })
      
      if (!response.ok) {
        throw new Error(\`HTTP error! status: \${response.status}\`)
      }
      
      const result = await response.json()
      setData(result.rows || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data')
    } finally {
      setLoading(false)
    }
  }
  
  fetchData()
}, [])

// Always check states before rendering
if (loading) return <div className="ds-p-md">Loading...</div>
if (error) return <div className="ds-text-negative ds-p-md">{error}</div>
if (!data || data.length === 0) return <div className="ds-p-md">No data available</div>
\`\`\`

## Prohibitions

${rules.prohibitions.map((p: string) => `- ${p}`).join('\n')}
`.trim();
}
