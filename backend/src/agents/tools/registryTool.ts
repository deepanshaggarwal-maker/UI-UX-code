import { z } from 'zod'
import { tool } from '@langchain/core/tools'
import { listComponents, getComponentById } from '@/data/repositories/componentRegistryRepo'
import { toolSuccess, toolError } from './toolResult'

// List all registered components
const ListComponentsSchema = z.object({})

export const listComponentsTool = tool(
  async (_input) => {
    try {
      const components = listComponents()
      return toolSuccess(components)
    } catch (error) {
      return toolError('Failed to list components', error)
    }
  },
  {
    name: 'list_components',
    description: 'List all registered UI components available for generation',
    schema: ListComponentsSchema,
  }
)

// Get component by ID
const GetComponentSchema = z.object({
  componentId: z.string().describe('Component ID'),
})

export const getComponentTool = tool(
  async (input) => {
    try {
      const component = getComponentById(input.componentId)
      if (!component) {
        return toolError('Component not found')
      }
      return toolSuccess(component)
    } catch (error) {
      return toolError('Failed to get component', error)
    }
  },
  {
    name: 'get_component',
    description: 'Get a specific component by ID with full details including props schema',
    schema: GetComponentSchema,
  }
)
