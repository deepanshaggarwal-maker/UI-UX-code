import { useState, useEffect } from 'react'
import { componentRegistryService, ComponentRegistryEntry } from '@/services/componentRegistryService'
import { useToast } from '@/hooks/useToast'
import styles from './ComponentRegistryPage.module.css'

export default function ComponentRegistryPage() {
  const [components, setComponents] = useState<ComponentRegistryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const { showToast } = useToast()

  useEffect(() => {
    loadComponents()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadComponents() {
    try {
      setLoading(true)
      const data = await componentRegistryService.list()
      setComponents(data)
    } catch (_error) {
      showToast('Failed to load components', 'error')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <div className={styles.loading}>Loading components...</div>
  }

  return (
    <div className={styles.container}>
      <h1>Component Registry</h1>
      <p>Registered Syncfusion components available for generation</p>
      
      {components.length === 0 ? (
        <div className={styles.emptyState}>
          <p>No components registered yet.</p>
          <p>Use the REST API to register components:</p>
          <pre className={styles.codeBlock}>
            {`POST /api/component-registry/components
{
  "libraryKey": "syncfusion",
  "componentName": "ButtonComponent",
  "importPath": "@syncfusion/ej2-react-buttons",
  "propsSchema": { ... },
  "usageGuidelines": "Use for primary actions"
}`}
          </pre>
        </div>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr className={styles.tableHeader}>
              <th>Component</th>
              <th>Import Path</th>
              <th>Library</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {components.map(c => (
              <tr key={c.id} className={styles.tableRow}>
                <td className={styles.tableCell}>{c.componentName}</td>
                <td className={styles.tableCellCode}>{c.importPath}</td>
                <td className={styles.tableCell}>{c.libraryKey}</td>
                <td className={styles.tableCellSmall}>{new Date(c.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
