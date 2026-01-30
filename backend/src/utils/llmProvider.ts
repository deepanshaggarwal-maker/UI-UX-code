import { ChatOpenAI } from '@langchain/openai'
import { ChatGoogleGenerativeAI } from '@langchain/google-genai'
import { LLMProvider, LLMConfig } from '@/models/llmConfig'
import { env } from './env'
import { logger } from './logger'
import { createHash } from 'crypto'

export type LLM = ChatOpenAI | ChatGoogleGenerativeAI

export interface LLMOptions {
  temperature?: number
  seed?: number
  promptForSeed?: string // Used to generate deterministic seed from prompt
}

/**
 * Generate deterministic seed from prompt for consistent outputs
 */
export function hashPromptToSeed(prompt: string): number {
  const hash = createHash('sha256').update(prompt).digest('hex')
  // Convert first 8 hex chars to number (32-bit integer)
  return parseInt(hash.substring(0, 8), 16)
}

export function createLLM(config?: Partial<LLMConfig>, options?: LLMOptions): LLM {
  const provider: LLMProvider = config?.provider || (env.LLM_PROVIDER as LLMProvider)
  const model = config?.model || env.LLM_MODEL
  
  // Temperature control for consistency
  // Lower temperature = more deterministic, higher = more creative
  // For UI generation, we want consistency, so default to 0.1
  const temperature = options?.temperature ?? 0.1
  
  // Seed for deterministic outputs (if prompt provided, hash it)
  const seed = options?.seed ?? 
    (options?.promptForSeed ? hashPromptToSeed(options.promptForSeed) : undefined)
  
  logger.info('Creating LLM instance', { 
    provider, 
    model, 
    temperature,
    hasSeed: !!seed
  })
  
  switch (provider) {
    case 'openai': {
      const apiKey = config?.apiKey || env.OPENAI_API_KEY
      if (!apiKey) {
        throw new Error('OPENAI_API_KEY is required for OpenAI provider')
      }
      const openai = new ChatOpenAI({
        model: model,
        apiKey: apiKey,
        temperature,
      })
      
      // Note: Seed is passed via modelKwargs for OpenAI
      if (seed !== undefined) {
        (openai as any).modelKwargs = { seed }
      }
      
      return openai
    }
    
    case 'gemini': {
      const apiKey = config?.apiKey || env.GOOGLE_API_KEY
      if (!apiKey) {
        throw new Error('GOOGLE_API_KEY is required for Gemini provider')
      }
      return new ChatGoogleGenerativeAI({
        model: model,
        apiKey: apiKey,
        temperature,
        // Note: Gemini may not support seed parameter
      })
    }
    
    case 'foundry': {
      const apiKey = config?.apiKey || env.FOUNDRY_API_KEY
      const baseURL = config?.baseURL || env.FOUNDRY_BASE_URL
      
      if (!apiKey) {
        throw new Error('FOUNDRY_API_KEY is required for Foundry provider')
      }
      if (!baseURL) {
        throw new Error('FOUNDRY_BASE_URL is required for Foundry provider')
      }
      
      const cleanBaseURL = baseURL.replace(/\/$/, '')
      
      // Construct Azure OpenAI URL manually
      // Format: https://{resource}.openai.azure.com/openai/deployments/{deployment}/chat/completions?api-version={version}
      const azureApiVersion = '2024-08-01-preview'
      const customBaseURL = `${cleanBaseURL}/openai/deployments/${model}`
      
      logger.info('Foundry Azure OpenAI config', { 
        customBaseURL,
        deploymentName: model,
        apiVersion: azureApiVersion
      })
      
      // Use standard OpenAI config with Azure URL and custom headers
      return new ChatOpenAI({
        model: model,
        apiKey: apiKey,
        temperature: 1, // GPT-5 only supports temperature=1
        configuration: {
          baseURL: customBaseURL,
          defaultHeaders: {
            'api-key': apiKey,
          },
          defaultQuery: {
            'api-version': azureApiVersion,
          },
        },
      })
    }
    
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`)
  }
}
