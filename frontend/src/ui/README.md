# UI Component Abstraction Layer

## Overview

This abstraction layer allows the project to switch between UI component libraries (Syncfusion, Material-UI, Ant Design, etc.) without changing application code.

## Architecture

```
frontend/src/ui/
├── types.ts              # Component interfaces (UI library-agnostic)
├── syncfusion/
│   └── index.ts          # Syncfusion implementations
├── material-ui/          # Future: Material-UI implementations
│   └── index.ts
└── index.ts              # Main export - switch implementations here
```

## Current Implementation

**Active Library**: Syncfusion (@syncfusion/ej2-react-*)

Components implemented:
- `UI.Input` - Text input (TextBoxComponent)
- `UI.Button` - Button (ButtonComponent)
- `UI.Select` - Dropdown (DropDownListComponent)
- `UI.Form` - Form wrapper
- `UI.Textarea` - Multiline text input (TextBoxComponent multiline)
- `UI.Checkbox` - Checkbox

## Usage

```tsx
import { UI } from '@/ui'

function MyComponent() {
  const [name, setName] = useState('')

  return (
    <UI.Form onSubmit={handleSubmit}>
      <UI.Input
        label="Name"
        value={name}
        onChange={setName}
        required
      />
      <UI.Button type="submit" variant="primary">
        Submit
      </UI.Button>
    </UI.Form>
  )
}
```

## Switching UI Libraries

### To switch from Syncfusion to Material-UI:

1. **Create Material-UI implementation**:
   ```bash
   mkdir frontend/src/ui/material-ui
   ```

2. **Implement components** in `frontend/src/ui/material-ui/index.ts`:
   ```tsx
   import { TextField, Button as MuiButton } from '@mui/material'
   import type { InputProps, ButtonProps } from '../types'

   export const Input: React.FC<InputProps> = ({ label, value, onChange, ...props }) => (
     <TextField
       label={label}
       value={value}
       onChange={(e) => onChange(e.target.value)}
       {...props}
     />
   )

   export const Button: React.FC<ButtonProps> = ({ children, variant, ...props }) => (
     <MuiButton variant={variant === 'primary' ? 'contained' : 'outlined'} {...props}>
       {children}
     </MuiButton>
   )
   ```

3. **Switch implementation** in `frontend/src/ui/index.ts`:
   ```tsx
   // Change this line:
   // import * as SyncfusionComponents from './syncfusion'
   import * as MaterialUIComponents from './material-ui'

   export const UI: UIComponents = {
     Input: MaterialUIComponents.Input,
     Button: MaterialUIComponents.Button,
     // ...
   }
   ```

4. **Update dependencies**:
   ```bash
   npm uninstall @syncfusion/ej2-react-*
   npm install @mui/material @emotion/react @emotion/styled
   ```

**All application code remains unchanged!**

## Refactored Components

The following admin pages now use the abstraction layer:
- ✅ `FigmaRefForm.tsx` - Figma reference input form
- ✅ `TemplatesPage.tsx` - Template CRUD interface

Old versions backed up as `*.old.tsx`

## Benefits

1. **Flexibility**: Switch UI libraries without rewriting app code
2. **Consistency**: Single implementation point ensures uniform UI
3. **Testability**: Mock UI components easily for testing
4. **Future-proof**: Easy migration path when libraries change
5. **Constitution Compliant**: Currently enforces Syncfusion-only requirement

## Constitutional Enforcement

The current implementation uses Syncfusion exclusively, satisfying the "Syncfusion-only" constitutional requirement for generated components. The abstraction layer provides flexibility for the future while maintaining current standards.
