/**
 * UI Component Exports for Agent Generative UI
 * 
 * This file exports React components that can be rendered in the frontend.
 * Components are exported with unique keys for dynamic loading.
 */

import React from 'react'

/**
 * Style constants for generated screen component
 * Using style objects instead of CSS modules since this is backend code without a CSS bundler
 */
const styles = {
  container: {
    padding: '1.5rem',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    background: '#ffffff',
    fontFamily: 'system-ui, sans-serif',
  },
  title: {
    margin: '0 0 1rem 0',
    color: '#2563eb',
  },
  errorContainer: {
    padding: '0.75rem',
    marginBottom: '1rem',
    background: '#fee',
    border: '1px solid #fcc',
    borderRadius: '4px',
  },
  errorList: {
    margin: '0.5rem 0 0 0',
  },
  errorItem: {
    color: '#c00',
  },
  warningContainer: {
    padding: '0.75rem',
    marginBottom: '1rem',
    background: '#fffbea',
    border: '1px solid #ffd966',
    borderRadius: '4px',
  },
  warningList: {
    margin: '0.5rem 0 0 0',
  },
  warningItem: {
    color: '#856404',
  },
  codeSection: {
    marginTop: '1rem',
  },
  codeSummary: {
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  codeBlock: {
    marginTop: '0.5rem',
    padding: '1rem',
    background: '#f5f5f5',
    borderRadius: '4px',
    overflow: 'auto',
    fontSize: '0.875rem',
  },
} as const

/**
 * Placeholder component for generated UI screens
 * 
 * This will be replaced with actual generated components.
 * For the POC, we'll use a simple display component.
 */
interface GeneratedScreenProps {
  componentName: string
  tsxCode?: string
  validationErrors?: string[]
  validationWarnings?: string[]
  compiledUrl?: string
  remoteName?: string
  compilationError?: string
  explanation?: string  // LLM-generated explanation for chat interface
  loadingMessage?: string  // LLM-generated loading message during generation
}

const GeneratedScreen: React.FC<GeneratedScreenProps> = ({
  componentName,
  tsxCode,
  validationErrors = [],
  validationWarnings = [],
}) => {
  return (
    <div style={styles.container}>
      <h3 style={styles.title}>
        Generated Component: {componentName}
      </h3>
      
      {validationErrors.length > 0 && (
        <div style={styles.errorContainer}>
          <strong>Errors:</strong>
          <ul style={styles.errorList}>
            {validationErrors.map((error, i) => (
              <li key={i} style={styles.errorItem}>{error}</li>
            ))}
          </ul>
        </div>
      )}
      
      {validationWarnings.length > 0 && (
        <div style={styles.warningContainer}>
          <strong>Warnings:</strong>
          <ul style={styles.warningList}>
            {validationWarnings.map((warning, i) => (
              <li key={i} style={styles.warningItem}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
      
      {tsxCode && (
        <details style={styles.codeSection}>
          <summary style={styles.codeSummary}>
            View Generated Code
          </summary>
          <pre style={styles.codeBlock}>
            {tsxCode}
          </pre>
        </details>
      )}
    </div>
  )
}

/**
 * Export component map for agent UI
 * 
 * Keys in this object correspond to the component names referenced by the agent
 */
export default {
  generatedScreen: GeneratedScreen,
}

