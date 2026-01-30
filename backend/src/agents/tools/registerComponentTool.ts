import { tool } from '@langchain/core/tools'
import { RegisterComponentSchema } from '@/models/schemas'
import { validateRegisterRequest } from '@/models/componentRegistry'
import { createComponent } from '@/data/repositories/componentRegistryRepo'
import { toolSuccess, toolError } from './toolResult'

export const registerComponentTool = tool(
  async (input) => {
    try {
      const validated = validateRegisterRequest(input)
      const component = createComponent(validated)
      return toolSuccess(component)
    } catch (error) {
      return toolError('Failed to register component', error)
    }
  },
  {
    name: 'register_component',
    description: 'Register a new UI component in the registry with props schema and guidelines',
    schema: RegisterComponentSchema,
  }
)
