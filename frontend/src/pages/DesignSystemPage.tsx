import { useEffect, useState } from 'react'
import {
  getDesignSystem,
  updateDesignSystem,
  type HitachiDesignSystem,
} from '../services/designSystemService'
import { useToast } from '../hooks/useToast'
import styles from './DesignSystemPage.module.css'

export function DesignSystemPage() {
  const [designSystem, setDesignSystem] = useState<HitachiDesignSystem | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editMode, setEditMode] = useState(false)
  const [jsonValue, setJsonValue] = useState('')
  const { showToast } = useToast()

  useEffect(() => {
    loadDesignSystem()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const loadDesignSystem = async () => {
    try {
      setLoading(true)
      const data = await getDesignSystem()
      setDesignSystem(data)
      setJsonValue(JSON.stringify(data, null, 2))
    } catch (error) {
      showToast('Failed to load design system', 'error')
      console.error('Failed to load design system:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const updates = JSON.parse(jsonValue)
      const updated = await updateDesignSystem(updates)
      setDesignSystem(updated)
      setJsonValue(JSON.stringify(updated, null, 2))
      setEditMode(false)
      showToast('Design system updated successfully', 'success')
    } catch (error) {
      showToast('Failed to save design system', 'error')
      console.error('Failed to save design system:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (designSystem) {
      setJsonValue(JSON.stringify(designSystem, null, 2))
    }
    setEditMode(false)
  }

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.textCenter}>
          <p className={styles.loadingText}>Loading design system...</p>
        </div>
      </div>
    )
  }

  if (!designSystem) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.textCenter}>
          <p className={styles.errorText}>Failed to load design system</p>
          <button
            onClick={loadDesignSystem}
            className={styles.retryButton}
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.pageContainer}>
      <div className={styles.contentWrapper}>
        {/* Header */}
        <div className={styles.headerCard}>
          <div className={styles.headerContent}>
            <div className={styles.headerInfo}>
              <h1 className={styles.pageTitle}>
                {designSystem.designSystem.name}
              </h1>
              <p className={styles.pageDescription}>
                {designSystem.designSystem.description}
              </p>
              <p className={styles.versionInfo}>
                Version: {designSystem.version} | Last Updated: {designSystem.lastUpdated}
              </p>
            </div>
            <div className={styles.buttonGroup}>
              {!editMode ? (
                <>
                  <button
                    onClick={() => setEditMode(true)}
                    className={styles.primaryButton}
                  >
                    Edit Configuration
                  </button>
                  <button
                    onClick={loadDesignSystem}
                    className={styles.secondaryButton}
                  >
                    Refresh
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className={styles.successButton}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </button>
                  <button
                    onClick={handleCancel}
                    disabled={saving}
                    className={styles.secondaryButton}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Overview Cards */}
        {!editMode && (
          <div className={styles.cardsGrid}>
            {/* Color Tokens */}
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Color Tokens</h3>
              <div className={styles.cardContent}>
                {Object.entries(designSystem.colorTokens).map(([category, colors]) => {
                  const colorCount = Object.keys(colors).length - (colors.description ? 1 : 0)
                  return (
                    <div key={category} className={styles.listItem}>
                      <span className={styles.itemLabelCapitalize}>{category}</span>
                      <span className={styles.itemValue}>{colorCount} colors</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Spacing */}
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Spacing System</h3>
              <p className={styles.cardDescription}>{designSystem.spacing.description}</p>
              <div className={styles.cardContent}>
                {Object.entries(designSystem.spacing.units).map(([name, value]) => (
                  <div key={name} className={styles.listItem}>
                    <span className={styles.itemLabel}>{name}</span>
                    <span className={styles.itemValueMono}>{value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Icons */}
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Icon Library</h3>
              <p className={styles.cardDescription}>{designSystem.icons.description}</p>
              <div className={styles.cardContent}>
                <div className={styles.listItem}>
                  <span className={styles.itemLabel}>Available Icons</span>
                  <span className={styles.itemValue}>
                    {designSystem.icons.availableIcons.length}
                  </span>
                </div>
                <div className={styles.listItem}>
                  <span className={styles.itemLabel}>Package</span>
                  <span className={styles.itemValueMonoSmall}>
                    {designSystem.icons.package}
                  </span>
                </div>
              </div>
            </div>

            {/* Breakpoints */}
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Breakpoints</h3>
              <div className={styles.cardContent}>
                {Object.entries(designSystem.breakpoints.values).map(([name, bp]) => (
                  <div key={name} className={styles.breakpointItem}>
                    <div className={styles.listItem}>
                      <span className={styles.itemLabelMedium}>{name}</span>
                      <span className={styles.itemValueMonoSmall}>{bp.minWidth}</span>
                    </div>
                    <div className={styles.breakpointDetails}>
                      {bp.columns} cols, {bp.gutter} gutter
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Styling Approach */}
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Styling Approach</h3>
              <div className={styles.stylingSection}>
                <div>
                  <span className={styles.stylingLabel}>Primary:</span>
                  <p className={styles.stylingValue}>{designSystem.stylingApproach.primary}</p>
                </div>
                {designSystem.stylingApproach.alternative && (
                  <div>
                    <span className={styles.stylingLabel}>Alternative:</span>
                    <p className={styles.stylingValue}>
                      {designSystem.stylingApproach.alternative}
                    </p>
                  </div>
                )}
                <div>
                  <span className={styles.stylingLabel}>Prohibitions:</span>
                  <p className={styles.prohibitionsText}>
                    {designSystem.stylingApproach.prohibitions.length} rules
                  </p>
                </div>
              </div>
            </div>

            {/* Code Generation Rules */}
            <div className={styles.card}>
              <h3 className={styles.cardTitle}>Code Generation</h3>
              <div className={styles.cardContent}>
                {Object.keys(designSystem.codeGenerationRules).map((rule) => (
                  <div key={rule} className={styles.ruleItem}>
                    <div className={styles.ruleDot}></div>
                    <span className={styles.ruleLabel}>
                      {rule.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* JSON Editor */}
        <div className={styles.editorCard}>
          <h2 className={styles.editorTitle}>
            {editMode ? 'Edit Configuration (JSON)' : 'Current Configuration'}
          </h2>
          <div className={styles.editorWrapper}>
            <textarea
              value={jsonValue}
              onChange={(e) => setJsonValue(e.target.value)}
              readOnly={!editMode}
              className={editMode ? styles.textareaEditable : styles.textareaReadOnly}
              spellCheck={false}
            />
            {!editMode && (
              <div className={styles.copyButtonWrapper}>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(jsonValue)
                    showToast('Configuration copied to clipboard', 'success')
                  }}
                  className={styles.copyButton}
                >
                  Copy JSON
                </button>
              </div>
            )}
          </div>
          {editMode && (
            <div className={styles.warningBanner}>
              <p className={styles.warningText}>
                <strong>⚠️ Warning:</strong> Editing JSON directly can break the configuration.
                Ensure proper syntax and structure before saving.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default DesignSystemPage
