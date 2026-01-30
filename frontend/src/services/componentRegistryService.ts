import { httpClient } from './httpClient'

export interface ComponentRegistryEntry {
  id: string
  libraryKey: string
  componentName: string
  importPath: string
  propsSchema: Record<string, unknown>
  usageGuidelines?: string
  designTokens?: Record<string, unknown>
  examples?: string[]
  createdAt: string
  updatedAt: string
}

export interface RegisterComponentRequest {
  libraryKey: 'syncfusion'
  componentName: string
  importPath: string
  propsSchema: Record<string, unknown>
  usageGuidelines?: string
  designTokens?: Record<string, unknown>
  examples?: string[]
}

class ComponentRegistryService {
  async register(data: RegisterComponentRequest): Promise<ComponentRegistryEntry> {
    return httpClient.post<ComponentRegistryEntry>('/api/component-registry/components', data)
  }

  async list(): Promise<ComponentRegistryEntry[]> {
    return httpClient.get<ComponentRegistryEntry[]>('/api/component-registry/components')
  }
}

export const componentRegistryService = new ComponentRegistryService()
