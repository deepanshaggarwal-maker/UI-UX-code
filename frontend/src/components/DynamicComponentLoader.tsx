import React, { useState, useEffect, useRef, useCallback } from 'react'
import { loadRemote, init, registerRemotes } from '@module-federation/runtime'
import styles from './DynamicComponentLoader.module.css'

interface DynamicComponentLoaderProps {
  remoteUrl: string
  remoteName: string
  /** Version for cache busting - change this to force reload of the remote */
  version?: number
  /** Data to pass to the component - used for CTA-driven screens */
  data?: Record<string, unknown>[] | null
  onError?: (error: Error) => void
  onLoad?: () => void
}

// Initialize Module Federation runtime once
let federationInitialized = false
if (!federationInitialized) {
  init({
    name: 'genui-host',
    remotes: [],
  })
  federationInitialized = true
}

/**
 * Poll the backend to check if the remote is ready
 */
async function waitForRemoteReady(
  componentId: string,
  maxAttempts: number = 60,
  intervalMs: number = 500
): Promise<boolean> {
  const apiUrl = import.meta.env.VITE_API_URL
  if (!apiUrl) {
    console.error('[DynamicComponentLoader] VITE_API_URL not configured')
    return false
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const response = await fetch(`${apiUrl}/api/generate/remotes/${componentId}/ready`)
      if (response.ok) {
        const data = await response.json()
        if (data.ready) {
          console.log(`[DynamicComponentLoader] Remote ready after ${attempt} attempts`)
          return true
        }
      }
    } catch (err) {
      console.warn('[DynamicComponentLoader] Error checking remote readiness:', err)
    }

    // Wait before next attempt
    await new Promise(resolve => setTimeout(resolve, intervalMs))
  }

  return false
}

// Props type for generated components - they may accept data from CTA context
interface GeneratedComponentProps {
  data?: Record<string, unknown>[]
}

/**
 * Dynamically loads and renders a Module Federation remote component
 * Uses @module-federation/runtime to load remotes at runtime
 */
export function DynamicComponentLoader({
  remoteUrl,
  remoteName,
  version = 1,
  data = null,
  onError,
  onLoad,
}: DynamicComponentLoaderProps) {
  const [Component, setComponent] = useState<React.ComponentType<GeneratedComponentProps> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [status, setStatus] = useState<string>('Waiting for remote to build...')
  const mountedRef = useRef(true)
  const onErrorRef = useRef(onError)
  const onLoadRef = useRef(onLoad)

  // Keep refs updated
  useEffect(() => {
    onErrorRef.current = onError
    onLoadRef.current = onLoad
  }, [onError, onLoad])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const loadComponent = useCallback(async () => {
    if (!remoteUrl || !remoteName) {
      setError(new Error('Remote URL and name are required'))
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    setStatus('Waiting for remote build to complete...')

    try {
      // First, wait for remote to be ready
      const ready = await waitForRemoteReady(remoteName, 60, 500)
      if (!ready) {
        throw new Error('Remote build timed out after 30 seconds')
      }

      if (!mountedRef.current) return

      setStatus('Loading component...')

      const baseUrl = import.meta.env.VITE_REMOTE_BASE_URL || 'http://localhost:3002'
      const remoteEntry = remoteUrl.startsWith('http') 
        ? remoteUrl 
        : `${baseUrl}${remoteUrl}`
      
      // Add cache busting query param for refinements
      const cacheBustedEntry = `${remoteEntry}?v=${version}`
      
      // Use versioned name to bypass Module Federation cache for refinements
      // This ensures each refinement loads fresh code instead of cached module
      const versionedRemoteName = `${remoteName}_v${version}`

      // Register the remote dynamically with ES module format
      registerRemotes([{
        name: versionedRemoteName,
        entry: cacheBustedEntry,
        type: 'esm', // Specify it's an ES module
      }], { force: true })

      // Load the component from the remote
      const module = await loadRemote<{ default: React.ComponentType<GeneratedComponentProps> }>(`${versionedRemoteName}/Component`)
      
      if (!mountedRef.current) return

      const LoadedComponent = module?.default

      if (!LoadedComponent) {
        throw new Error(
          `Component not found in remote "${versionedRemoteName}". Expected default export.`
        )
      }

      setComponent(() => LoadedComponent)
      setLoading(false)
      setStatus('')
      onLoadRef.current?.()
    } catch (err) {
      if (!mountedRef.current) return

      console.error('Failed to load remote component:', err)
      const error = err instanceof Error ? err : new Error(String(err))
      setError(error)
      setLoading(false)
      setStatus('')
      onErrorRef.current?.(error)
    }
  }, [remoteUrl, remoteName, version])

  useEffect(() => {
    loadComponent()
  }, [loadComponent])

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingContent}>
          <div className={styles.spinner}></div>
          <p className={styles.loadingText}>{status || 'Loading component...'}</p>
          {status.includes('build') && (
            <p className={styles.loadingSubtext}>This may take a few seconds...</p>
          )}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <h4 className={styles.errorTitle}>Failed to load component</h4>
        <p className={styles.errorMessage}>{error.message}</p>
        <details className={styles.errorDetails}>
          <summary className={styles.errorSummary}>Error details</summary>
          <pre className={styles.errorStack}>{error.stack}</pre>
        </details>
      </div>
    )
  }

  if (!Component) {
    return (
      <div className={styles.warningContainer}>
        <p className={styles.warningText}>Component loaded but not ready to render</p>
      </div>
    )
  }

  try {
    // If data is provided (from CTA context), pass it to the component
    // Otherwise the component will fetch its own data from the backend
    console.log('[DynamicComponentLoader] Rendering component with data:', data ? 'yes' : 'no', data)
    return (
      <div className={styles.componentContainer}>
        {data ? <Component data={data} /> : <Component />}
      </div>
    )
  } catch (renderError) {
    const error = renderError instanceof Error ? renderError : new Error(String(renderError))
    return (
      <div className={styles.errorContainer}>
        <h4 className={styles.errorTitle}>Component render error</h4>
        <p className={styles.errorMessage}>{error.message}</p>
        <details className={styles.errorDetails}>
          <summary className={styles.errorSummary}>Error details</summary>
          <pre className={styles.errorStack}>{error.stack}</pre>
        </details>
      </div>
    )
  }
}
