import { env } from './env'
import { logger } from './logger'
import type { IDataProvider } from './dataProvider'
import { MockDataProvider } from './providers/MockDataProvider'
import { DataFabricProvider } from './providers/DataFabricProvider'

/**
 * Data Provider Factory
 * 
 * Creates appropriate data provider based on environment configuration.
 * Allows easy switching between mock data (SQLite) and production data sources.
 * 
 * Environment variables:
 * - DATA_SOURCE: 'mock' (default) | 'data-fabric'
 * - DATA_FABRIC_URL: URL for data fabric API (required if data-fabric)
 * - DATA_FABRIC_API_KEY: API key for data fabric (required if data-fabric)
 * - DATA_FABRIC_TENANT_ID: Tenant ID (optional)
 */

let dataProviderInstance: IDataProvider | null = null

export function getDataProvider(): IDataProvider {
  if (dataProviderInstance) {
    return dataProviderInstance
  }

  const dataSource = env.DATA_SOURCE || 'mock'

  logger.info('[DataProviderFactory] Creating data provider', { dataSource })

  switch (dataSource) {
    case 'data-fabric': {
      const url = env.DATA_FABRIC_URL
      const apiKey = env.DATA_FABRIC_API_KEY

      if (!url || !apiKey) {
        logger.error('[DataProviderFactory] Data fabric credentials missing, falling back to mock')
        dataProviderInstance = new MockDataProvider()
        break
      }

      dataProviderInstance = new DataFabricProvider({
        url,
        apiKey,
        tenantId: env.DATA_FABRIC_TENANT_ID,
      })
      break
    }

    case 'mock':
    default:
      dataProviderInstance = new MockDataProvider()
      break
  }

  logger.info('[DataProviderFactory] Data provider created', { 
    type: dataProviderInstance.constructor.name 
  })

  return dataProviderInstance
}

/**
 * Reset data provider instance (useful for testing)
 */
export function resetDataProvider(): void {
  dataProviderInstance = null
  logger.debug('[DataProviderFactory] Data provider instance reset')
}
