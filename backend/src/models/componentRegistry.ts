import {
  ComponentRegistryEntrySchema,
  RegisterComponentSchema,
  ComponentRegistryEntry,
  RegisterComponent,
} from './schemas'

// Re-export from schemas
export type { ComponentRegistryEntry, RegisterComponent }

// Syncfusion-only enforcement
const ALLOWED_LIBRARIES = ['syncfusion'] as const

export function validateSyncfusionOnly(libraryKey: string): void {
  if (!ALLOWED_LIBRARIES.includes(libraryKey as any)) {
    throw new Error(
      `Only Syncfusion component library is supported. ` +
      `Attempted to use: ${libraryKey}. ` +
      `Please register components from the Syncfusion library only.`
    )
  }
}

export function validateComponent(data: unknown): ComponentRegistryEntry {
  const component = ComponentRegistryEntrySchema.parse(data)
  validateSyncfusionOnly(component.libraryKey)
  return component
}

export function validateRegisterRequest(data: unknown): RegisterComponent {
  const validated = RegisterComponentSchema.parse(data)
  validateSyncfusionOnly(validated.libraryKey)
  return validated
}
