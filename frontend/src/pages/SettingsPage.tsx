import { useState, useEffect } from 'react'
import { httpClient } from '@/services/httpClient'
import { useToast } from '@/hooks/useToast'
import styles from './SettingsPage.module.css'

interface LLMConfig {
  provider: 'openai' | 'gemini' | 'foundry'
  model: string
}

export default function SettingsPage() {
  const [config, setConfig] = useState<LLMConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const { showToast } = useToast()

  useEffect(() => {
    loadConfig()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadConfig() {
    try {
      setLoading(true)
      const data = await httpClient.get<LLMConfig>('/api/llm-config')
      setConfig(data)
    } catch (_error) {
      showToast('Failed to load LLM config', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function updateProvider(provider: 'openai' | 'gemini' | 'foundry') {
    try {
      const modelMap = {
        openai: 'gpt-4o',
        gemini: 'gemini-2.0-flash-exp',
        foundry: 'gpt-4o', // Default Foundry model, can be configured
      }
      
      const updated = await httpClient.put<{ config: LLMConfig }>('/api/llm-config', {
        provider,
        model: modelMap[provider],
      })
      setConfig(updated.config)
      showToast(`Switched to ${provider}`, 'success')
    } catch (_error) {
      showToast('Failed to update provider', 'error')
    }
  }

  if (loading) {
    return <div className={styles.loading}>Loading settings...</div>
  }

  return (
    <div className={styles.container}>
      <h1>LLM Settings</h1>
      <p>Configure the language model provider and model for UI generation.</p>
      
      <div className={styles.configSection}>
        <h3>Current Configuration</h3>
        {config && (
          <div className={styles.currentConfig}>
            <p><strong>Provider:</strong> {config.provider}</p>
            <p><strong>Model:</strong> {config.model}</p>
          </div>
        )}
        
        <h3>Select Provider</h3>
        <div className={styles.buttonGroup}>
          <button
            onClick={() => updateProvider('openai')}
            className={`${styles.providerButton} ${config?.provider === 'openai' ? styles.active : ''}`}
          >
            OpenAI (GPT-4o)
          </button>
          <button
            onClick={() => updateProvider('gemini')}
            className={`${styles.providerButton} ${config?.provider === 'gemini' ? styles.active : ''}`}
          >
            Google Gemini
          </button>
          <button
            onClick={() => updateProvider('foundry')}
            className={`${styles.providerButton} ${config?.provider === 'foundry' ? styles.active : ''}`}
          >
            Foundry LLM
          </button>
        </div>
        
        <div className={styles.noteBox}>
          <strong>⚠️ Note:</strong> Make sure the appropriate API keys are configured in the backend .env file:
          <ul>
            <li>OpenAI: OPENAI_API_KEY</li>
            <li>Gemini: GOOGLE_API_KEY</li>
            <li>Foundry: FOUNDRY_API_KEY and FOUNDRY_BASE_URL</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
