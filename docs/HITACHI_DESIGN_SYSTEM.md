# Hitachi Next Design System Integration

This project integrates the **Hitachi Next Design System** (NEXT UI Kit) for consistent, enterprise-grade UI component generation.

## Overview

The design system configuration is stored in a JSON file that can be edited both manually (text editor) and visually (browser UI), allowing designers to take full control of styling guidelines without requiring code changes.

## Design System Configuration

**Location**: `backend/src/data/design-system/hitachi-design-system.json`

This JSON file contains all design system rules that govern how AI generates React components:

- **Color Tokens**: Semantic colors (primary, positive, warning, negative, info, accent, text, background, border)
- **Spacing System**: 8px-based spacing units (xxs, xs, sm, md, lg, xl)
- **Breakpoints**: Responsive layout breakpoints (xs, sm, md, lg, xl)
- **Icons**: Icon library configuration and available icons
- **Layout Components**: HvGrid, HvContainer, HvSimpleGrid usage patterns
- **Styling Approach**: UnoCSS utility classes (primary), Emotion CSS-in-JS (alternative)
- **Component Styling**: Rules for HvButton, HvCard, HvTypography, etc.
- **Code Generation Rules**: Data fetching, styling, layout, accessibility requirements
- **Validation Rules**: Allowed tokens and patterns

## Editing the Design System

### Method 1: Text Editor (Manual)

1. Open `backend/src/data/design-system/hitachi-design-system.json` in your preferred text editor
2. Make changes following the JSON schema structure
3. Save the file
4. Changes take effect immediately for new component generations

**Example: Adding a new color**

```json
{
  "colorTokens": {
    "custom": {
      "customPrimary": "#FF5722",
      "customSecondary": "#FFC107",
      "description": "Custom brand colors"
    }
  }
}
```

### Method 2: Browser UI (Visual)

1. Start the backend server: `cd Backend && npm run dev`
2. Start the frontend: `cd Frontend && npm run dev`
3. Navigate to **http://localhost:5173/design-system**
4. Click **"Edit Configuration"** to modify settings
5. Make changes in the JSON editor or use the overview cards
6. Click **"Save Changes"** to persist updates

**Features**:
- Visual overview of color tokens, spacing, icons, breakpoints
- JSON editor with syntax highlighting
- Copy to clipboard for backup
- Validation before saving
- Real-time preview of current configuration

## Design System API

For programmatic access:

### Get Full Configuration
```bash
GET http://localhost:2024/api/design-system
```

### Update Configuration
```bash
PUT http://localhost:2024/api/design-system
Content-Type: application/json

{
  "colorTokens": {
    "primary": {
      "primary": "#3B82F6"
    }
  }
}
```

### Get Color Tokens Only
```bash
GET http://localhost:2024/api/design-system/colors
```

### Update Color Tokens
```bash
PUT http://localhost:2024/api/design-system/colors
Content-Type: application/json

{
  "primary": {
    "primary": "#FF0000",
    "primaryDeep": "#CC0000"
  }
}
```

### Get Spacing Configuration
```bash
GET http://localhost:2024/api/design-system/spacing
```

### Get Icons Configuration
```bash
GET http://localhost:2024/api/design-system/icons
```

## Color System

### Color Token Categories

**Primary**: Core brand colors for main actions and buttons
- `primary`, `primaryDeep`, `primaryStrong`, `primarySubtle`, `primaryDimmed`

**Positive**: Success, confirmation, progress states
- `positive`, `positiveDeep`, `positiveStrong`, `positiveDimmed`, `positiveSubtle`, `positiveBorder`

**Warning**: Caution, potential issues, important notices
- `warning`, `warningDeep`, `warningStrong`, `warningDimmed`, `warningSubtle`, `warningBorder`

**Negative**: Errors, critical alerts, destructive actions
- `negative`, `negativeDeep`, `negativeStrong`, `negativeDimmed`, `negativeSubtle`, `negativeBorder`

**Info**: Tips, contextual content, non-critical messages
- `info`, `infoDeep`, `infoStrong`, `infoDimmed`, `infoSubtle`, `infoBorder`

**Accent**: Highlights, decorative elements, emphasis
- `accent`, `accentDeep`, `accentStrong`, `accentSubtle`, `accentDimmed`, `accentBorder`

**Text**: Body text, headings, captions
- `text`, `textSubtle`, `textDisabled`, `textDimmed`, `textLight`, `textDark`

**Background**: Page and container surfaces
- `bgPage`, `bgContainer`, `bgPageSecondary`, `bgContainerSecondary`, `bgHover`, `bgDisabled`, `bgOverlay`

**Border**: Component edges, dividers, input boundaries
- `border`, `borderSubtle`, `borderStrong`, `borderDisabled`

### Usage in Generated Components

```tsx
// Using color tokens with HvButton
<HvButton color="positive">Save</HvButton>

// Using color tokens with utility classes
<div className="bg-primary text-white border-borderStrong">
  Content
</div>

// Using color tokens with HvCard
<HvCard bgcolor="bgContainer" statusColor="warning">
  Card content
</HvCard>
```

## Spacing System

Based on 8px grid:

- `xxs`: 4px
- `xs`: 8px
- `sm`: 16px
- `md`: 24px
- `lg`: 32px
- `xl`: 40px

### Usage with Utility Classes

```tsx
// Padding
<div className="p-sm">16px padding</div>
<div className="pb-md">24px padding bottom</div>

// Margin
<div className="my-lg">32px margin top and bottom</div>

// Gap
<div className="flex gap-xs">8px gap between items</div>
```

## Icon System

Icons are sourced from `@hitachivantara/uikit-react-icons`.

### Available Icons

Alert, Add, Check, Close, Search, User, Settings, Calendar, BarChart, Table, Edit, Delete, Download, Upload, Filter, and more...

### Usage

```tsx
// Method 1: Import icon component
import { Alert, User, Settings } from "@hitachivantara/uikit-react-icons"

<HvIconContainer size="md" color="warning">
  <Alert />
</HvIconContainer>

// Method 2: Use SVG sprite
<HvIconSprite 
  spriteUrl="/assets/icons.svg"
  iconName="Alert"
  size="md"
  color="warning"
/>
```

### Adding Custom Icons

1. Edit `backend/src/data/design-system/hitachi-design-system.json`
2. Add icon name to `icons.availableIcons` array
3. (Optional) Add SVG path definition to `Backend/src/lib/hitachiIcons.ts`

## Layout System

### Breakpoints

| Name | Min Width | Gutter | Columns |
|------|-----------|--------|---------|
| xs   | 0px       | 16px   | 4       |
| sm   | 600px     | 16px   | 8       |
| md   | 960px     | 32px   | 12      |
| lg   | 1270px    | 32px   | 12      |
| xl   | 1920px    | 32px   | 12      |

### Layout Components

**HvGrid**: Responsive 12-column grid
```tsx
<HvGrid container columns="auto">
  <HvGrid item xs={4} sm={8} md={12}>
    Content
  </HvGrid>
</HvGrid>
```

**HvContainer**: Center content with max-width
```tsx
<HvContainer maxWidth="md">
  Centered content
</HvContainer>
```

**HvSimpleGrid**: Equal-sized grid items
```tsx
<HvSimpleGrid cols={3} breakpoints={[{ maxWidth: 600, cols: 2 }]}>
  {items.map(item => <div key={item.id}>{item.name}</div>)}
</HvSimpleGrid>
```

## Styling Approach

### Primary: UnoCSS Utility Classes

**Recommended** for performance, portability, and theme integration.

```tsx
<div className="flex items-center gap-sm bg-primary text-white p-md rounded">
  <HvIconContainer size="xs" className="text-warning">
    <Alert />
  </HvIconContainer>
  <span>Message</span>
</div>
```

### Alternative: Emotion CSS-in-JS

For complex overrides or dynamic styles:

```tsx
import { css } from "@emotion/css"
import { theme } from "@hitachivantara/uikit-react-core"

const buttonClass = css({
  backgroundColor: theme.colors.negative,
  '&:hover': {
    backgroundColor: theme.colors.negativeDimmed,
  },
})
```

### Prohibitions

❌ **NO** inline styles (`style={{...}}`)
❌ **NO** raw hex colors (`#3B82F6`)
❌ **NO** hardcoded spacing (`padding: 16px`)
❌ **NO** raw palette access (`theme.palette.blue[500]`)

✅ Use color tokens (`primary`, `warning`, etc.)
✅ Use spacing tokens (`sm`, `md`, `lg`)
✅ Use utility classes (`p-sm`, `bg-primary`)
✅ Use `theme.colors` for programmatic access

## Code Generation Rules

### Data Fetching

**Required Pattern**: Components must fetch their own data using `useState` + `useEffect` + `fetch('/api/data/query')`

```tsx
const [data, setData] = useState<DataType[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)

useEffect(() => {
  async function fetchData() {
    try {
      const response = await fetch('/api/data/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableName: 'your_table', limit: 100 })
      })
      const result = await response.json()
      setData(result.rows || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  fetchData()
}, [])
```

### Styling

**Required**: Use UnoCSS utility classes exclusively. NO inline styles.

### Accessibility

All generated components must:
- Meet WCAG 2.1 AA standards
- Include proper ARIA labels
- Support keyboard navigation
- Maintain sufficient color contrast

## Validation Rules

Generated code is validated against these rules:

### Color Validation
Pattern: `^(primary|positive|warning|negative|info|accent|text|bg|border)`

Only semantic color tokens are allowed.

### Spacing Validation
Pattern: `^(p|m|gap)-(xxs|xs|sm|md|lg|xl)$`

Only predefined spacing tokens are allowed.

### Breakpoint Validation
Pattern: `^(xs|sm|md|lg|xl):`

Only standard breakpoints are allowed.

## Customization Guide for Designers

### 1. Update Brand Colors

Edit `colorTokens.primary` in `src/data/design-system/hitachi-design-system.json`:

```json
{
  "colorTokens": {
    "primary": {
      "primary": "#YOUR_BRAND_COLOR",
      "primaryDeep": "#DARKER_SHADE",
      "primaryStrong": "#MEDIUM_SHADE",
      "primarySubtle": "#LIGHT_SHADE",
      "primaryDimmed": "#DARKEST_SHADE"
    }
  }
}
```

### 2. Adjust Spacing Scale

Edit `spacing.units`:

```json
{
  "spacing": {
    "units": {
      "xxs": "2px",
      "xs": "4px",
      "sm": "8px",
      "md": "16px",
      "lg": "24px",
      "xl": "32px"
    }
  }
}
```

### 3. Modify Breakpoints

Edit `breakpoints.values`:

```json
{
  "breakpoints": {
    "values": {
      "sm": {
        "minWidth": "768px",
        "gutter": "24px",
        "columns": 12
      }
    }
  }
}
```

### 4. Add Style Prohibitions

Edit `stylingApproach.prohibitions`:

```json
{
  "stylingApproach": {
    "prohibitions": [
      "NO inline styles",
      "NO custom fonts outside design system",
      "NO hardcoded z-index values"
    ]
  }
}
```

### 5. Customize Component Rules

Edit `componentStyling.HvButton`:

```json
{
  "componentStyling": {
    "HvButton": {
      "props": {
        "color": "Must use semantic tokens only",
        "size": ["xs", "sm", "md", "lg"]
      },
      "example": "<HvButton color=\"primary\" size=\"md\">Click</HvButton>"
    }
  }
}
```

## File Structure

```
backend/
  src/
    data/
      design-system/
        hitachi-design-system.json         # Main configuration file
      schemas/
        hitachi-design-system-schema.json  # JSON schema for validation
    utils/
    lib/
      hitachiDesignSystem.ts             # Loader and utilities
      hitachiIcons.ts                    # Icon definitions
    api/
      routes/
        designSystem.ts                  # API endpoints
        
Frontend/
  src/
    services/
      designSystemService.ts             # Service client
    pages/
      DesignSystemPage.tsx               # Visual editor
```

## Troubleshooting

### Changes Not Reflected

**Issue**: Updated design system but components still use old rules

**Solution**: Restart the backend server to reload configuration

```bash
cd Backend
npm run dev
```

### Invalid JSON

**Issue**: Syntax error when saving changes

**Solution**: Use a JSON validator (https://jsonlint.com) to verify syntax

### Color Not Working

**Issue**: Custom color not appearing in generated components

**Solution**: Ensure color is added to both:
1. `colorTokens` in design system JSON
2. `validationRules.colorValidation.allowed` array

### API Errors

**Issue**: 500 error when fetching design system

**Solution**: Check Backend logs for detailed error messages

```bash
cd Backend
npm run dev
# Check terminal output for errors
```

## References

- [Hitachi Next Design System Documentation](https://pentaho.github.io/uikit-docs/master)
- [Color Tokens](https://pentaho.github.io/uikit-docs/master/docs/color-tokens)
- [Color Palette](https://pentaho.github.io/uikit-docs/master/docs/color-palette)
- [Icon Library](https://pentaho.github.io/uikit-docs/master/docs/icon-library)
- [Styling Guide](https://pentaho.github.io/uikit-docs/master/docs/styling)
- [Layout Components](https://pentaho.github.io/uikit-docs/master/docs/layout)
- [GitHub Repository](https://github.com/pentaho/hv-uikit-react)

## Support

For issues or questions:
1. Check the [Hitachi UI Kit Documentation](https://pentaho.github.io/uikit-docs/master)
2. Review the JSON schema in `hitachi-design-system-schema.json`
3. Check Backend logs for validation errors
4. Contact the development team

---

**Version**: 1.0.0
**Last Updated**: 2026-01-22
