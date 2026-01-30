import { LLMConfig, LLMProvider, DEFAULT_MODELS } from '@/models/llmConfig'
import { env } from './env'

class LLMConfigStore {
  private currentConfig: LLMConfig

  constructor() {
    this.currentConfig = this.loadFromEnv()
  }

  private loadFromEnv(): LLMConfig {
    const provider = env.LLM_PROVIDER as LLMProvider
    const model = env.LLM_MODEL || DEFAULT_MODELS[provider]
    
    return {
      provider,
      model,
      // API keys are loaded separately per provider
    }
  }

  getCurrentConfig(): LLMConfig {
    return { ...this.currentConfig }
  }

  updateConfig(updates: Partial<LLMConfig>): void {
    this.currentConfig = {
      ...this.currentConfig,
      ...updates,
    }
  }

  resetToEnv(): void {
    this.currentConfig = this.loadFromEnv()
  }
}

export const llmConfigStore = new LLMConfigStore()
