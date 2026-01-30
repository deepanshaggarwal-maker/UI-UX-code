import React, { useState } from 'react'
import { UI } from '@/ui'
import styles from './FigmaRefForm.module.css'

interface FigmaRefFormProps {
  onSubmit: (fileUrl: string, frameName: string) => void
  loading?: boolean
  error?: string | null
}

/**
 * FigmaRefForm Component
 * 
 * Form to capture Figma file URL and frame name for screen generation.
 * Validates URLs and provides error handling.
 * Uses UI abstraction layer (currently Syncfusion).
 */
export function FigmaRefForm({ onSubmit, loading = false, error = null }: FigmaRefFormProps) {
  const [fileUrl, setFileUrl] = useState('')
  const [frameName, setFrameName] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const validateFigmaUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url)
      const isFigmaUrl = urlObj.hostname === 'www.figma.com' || urlObj.hostname === 'figma.com'
      const hasFileOrDesign = urlObj.pathname.includes('/file/') || urlObj.pathname.includes('/design/')
      
      return isFigmaUrl && hasFileOrDesign
    } catch {
      return false
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)

    // Validate file URL
    if (!fileUrl.trim()) {
      setValidationError('Figma file URL is required')
      return
    }

    if (!validateFigmaUrl(fileUrl)) {
      setValidationError('Invalid Figma URL. Expected format: https://www.figma.com/file/{fileKey}/{fileName}')
      return
    }

    // Validate frame name
    if (!frameName.trim()) {
      setValidationError('Frame name is required')
      return
    }

    // Submit
    onSubmit(fileUrl.trim(), frameName.trim())
  }

  const handleReset = () => {
    setFileUrl('')
    setFrameName('')
    setValidationError(null)
  }

  return (
    <UI.Form onSubmit={handleSubmit} className="figma-ref-form">
      <div className={styles.formContainer}>
        <h3 className={styles.header}>
          Figma Frame Reference
        </h3>
        <p className={styles.description}>
          Generate UI from a Figma frame layout
        </p>
      </div>

      <UI.Input
        id="figma-url"
        label="Figma File URL"
        type="url"
        value={fileUrl}
        onChange={setFileUrl}
        placeholder="https://www.figma.com/file/ABC123/MyDesign"
        disabled={loading}
        required={true}
        error={validationError && !frameName ? validationError : undefined}
      />

      <UI.Input
        id="frame-name"
        label="Frame Name"
        type="text"
        value={frameName}
        onChange={setFrameName}
        placeholder="Dashboard"
        disabled={loading}
        required={true}
        error={validationError && frameName ? validationError : undefined}
      />

      {error && (
        <div className={styles.errorSection}>
          <span className={styles.errorText}>
            ⚠️ {error}
          </span>
        </div>
      )}

      <div className={styles.buttonGroup}>
        <UI.Button
          type="submit"
          variant="primary"
          disabled={loading}
          loading={loading}
        >
          Generate from Figma
        </UI.Button>
        <UI.Button
          type="button"
          variant="secondary"
          onClick={handleReset}
          disabled={loading}
        >
          Reset
        </UI.Button>
      </div>

      <div className={styles.infoBox}>
        <p className={styles.infoText}>
          💡 The Figma frame structure will be used to guide the generated UI layout and component selection.
        </p>
      </div>
    </UI.Form>
  )
}
