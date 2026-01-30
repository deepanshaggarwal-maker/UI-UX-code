/**
 * UI Component Abstraction - Main Export
 * 
 * This is the single point where you can switch UI library implementations.
 * 
 * To switch from Syncfusion to another library:
 * 1. Create a new implementation folder (e.g., ui/material-ui/)
 * 2. Implement the same component interfaces
 * 3. Change the import below
 * 
 * All consuming code remains unchanged.
 */

import type { UIComponents } from './types'

// CURRENT IMPLEMENTATION: Syncfusion
// To switch libraries, change this import:
import * as SyncfusionComponents from './syncfusion'

// Export components
export const UI: UIComponents = {
  Input: SyncfusionComponents.Input,
  Button: SyncfusionComponents.Button,
  Select: SyncfusionComponents.Select,
  Form: SyncfusionComponents.Form,
  Textarea: SyncfusionComponents.Textarea,
  Checkbox: SyncfusionComponents.Checkbox,
}

// Re-export types for convenience
export type {
  InputProps,
  ButtonProps,
  SelectProps,
  FormProps,
  TextareaProps,
  CheckboxProps,
  SelectOption,
} from './types'
