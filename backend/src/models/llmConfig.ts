import { z } from 'zod'

export const LLMProviderSchema = z.enum(['openai', 'gemini', 'foundry'])

export const LLMConfigSchema = z.object({
  provider: LLMProviderSchema,
  model: z.string(),
  apiKey: z.string().optional(), // Optional in schema, but required at runtime
  baseURL: z.string().optional(), // For Foundry and custom endpoints
})

export type LLMProvider = z.infer<typeof LLMProviderSchema>
export type LLMConfig = z.infer<typeof LLMConfigSchema>

// Provider-specific model defaults
export const DEFAULT_MODELS: Record<LLMProvider, string> = {
  openai: 'gpt-4o',
  gemini: 'gemini-2.0-flash-exp',
  foundry: 'gpt-4o', // Default model for Foundry, configurable
}
