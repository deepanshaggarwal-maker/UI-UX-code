import { useState, useEffect } from 'react'
import { UI } from '@/ui'
import type { Template, CreateTemplateRequest, TemplateLayout } from '@/../../Backend/src/models/template'
import { useToast } from '@/hooks/useToast'
import { API_URL } from '@/constants'
import styles from './TemplatesPage.module.css'

const LAYOUT_OPTIONS = [
  { value: 'list-detail', label: 'List-Detail' },
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'form', label: 'Form' },
  { value: 'wizard', label: 'Wizard' },
  { value: 'master-detail', label: 'Master-Detail' },
  { value: 'kanban', label: 'Kanban' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'custom', label: 'Custom' },
]

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const { showToast } = useToast()

  const [formData, setFormData] = useState<Partial<CreateTemplateRequest>>({
    name: '',
    description: '',
    layout: 'list-detail',
    structure: {
      slots: [],
      containerLayout: 'vertical',
    },
    prompt: '',
    tags: [],
    isActive: true,
  })

  useEffect(() => {
    loadTemplates()
  }, [])

  async function loadTemplates() {
    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/templates`)
      const data = await response.json()
      setTemplates(data.templates || [])
    } catch (_error) {
      showToast('Failed to load templates', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    try {
      setLoading(true)
      
      const url = isEditing && selectedTemplate
        ? `${API_URL}/api/templates/${selectedTemplate.id}`
        : `${API_URL}/api/templates`
      
      const method = isEditing ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        throw new Error('Failed to save template')
      }

      showToast(
        isEditing ? 'Template updated successfully' : 'Template created successfully',
        'success'
      )
      
      resetForm()
      loadTemplates()
    } catch (_error) {
      showToast('Failed to save template', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Are you sure you want to delete this template?')) return

    try {
      setLoading(true)
      const response = await fetch(`${API_URL}/api/templates/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        throw new Error('Failed to delete template')
      }

      showToast('Template deleted successfully', 'success')
      loadTemplates()
    } catch (_error) {
      showToast('Failed to delete template', 'error')
    } finally {
      setLoading(false)
    }
  }

  function handleEdit(template: Template) {
    setSelectedTemplate(template)
    setIsEditing(true)
    setFormData({
      name: template.name,
      description: template.description,
      layout: template.layout,
      structure: template.structure,
      prompt: template.prompt,
      tags: template.tags,
      isActive: template.isActive,
    })
  }

  function resetForm() {
    setIsEditing(false)
    setSelectedTemplate(null)
    setFormData({
      name: '',
      description: '',
      layout: 'list-detail',
      structure: {
        slots: [],
        containerLayout: 'vertical',
      },
      prompt: '',
      tags: [],
      isActive: true,
    })
  }

  return (
    <div className={styles.pageContainer}>
      <h1>Template Management</h1>
      <p>Manage UI generation templates for common patterns like dashboards, forms, and list-detail views.</p>

      <div className={styles.gridLayout}>
        {/* Template List */}
        <div>
          <div className={styles.sectionHeader}>
            <h2>Templates ({templates.length})</h2>
            <UI.Button variant="primary" onClick={() => resetForm()}>
              New Template
            </UI.Button>
          </div>

          {loading && <p>Loading...</p>}

          <div className={styles.templateList}>
            {templates.map(template => (
              <div
                key={template.id}
                className={`${styles.templateCard} ${selectedTemplate?.id === template.id ? styles.selected : ''}`}
              >
                <div className={styles.templateCardContent}>
                  <div className={styles.templateInfo}>
                    <h3 className={styles.templateTitle}>{template.name}</h3>
                    <p className={styles.templateDescription}>
                      {template.description}
                    </p>
                    <div className={styles.templateMeta}>
                      <span className={styles.badge}>
                        {template.layout}
                      </span>
                      {template.tags.map(tag => (
                        <span
                          key={tag}
                          className={styles.chip}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className={styles.templateActions}>
                    <UI.Button variant="primary" onClick={() => handleEdit(template)}>
                      Edit
                    </UI.Button>
                    <UI.Button variant="danger" onClick={() => handleDelete(template.id)}>
                      Delete
                    </UI.Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Template Form */}
        <div>
          <h2>{isEditing ? 'Edit Template' : 'New Template'}</h2>
          <UI.Form onSubmit={handleSubmit}>
            <UI.Input
              label="Name"
              value={formData.name || ''}
              onChange={(value) => setFormData({ ...formData, name: value })}
              required
              disabled={loading}
            />

            <UI.Textarea
              label="Description"
              value={formData.description || ''}
              onChange={(value) => setFormData({ ...formData, description: value })}
              rows={3}
              disabled={loading}
            />

            <UI.Select
              label="Layout Pattern"
              value={formData.layout || 'list-detail'}
              onChange={(value) => setFormData({ ...formData, layout: value as TemplateLayout })}
              options={LAYOUT_OPTIONS}
              required
              disabled={loading}
            />

            <UI.Textarea
              label="System Prompt"
              value={formData.prompt || ''}
              onChange={(value) => setFormData({ ...formData, prompt: value })}
              rows={6}
              placeholder="Additional instructions for the LLM when using this template..."
              disabled={loading}
            />

            <UI.Input
              label="Tags (comma-separated)"
              value={formData.tags?.join(', ') || ''}
              onChange={(value) => setFormData({ 
                ...formData, 
                tags: value.split(',').map(t => t.trim()).filter(Boolean) 
              })}
              placeholder="dashboard, analytics, charts"
              disabled={loading}
            />

            <UI.Checkbox
              label="Active"
              checked={formData.isActive ?? true}
              onChange={(checked) => setFormData({ ...formData, isActive: checked })}
              disabled={loading}
            />

            <div className={styles.formActions}>
              <UI.Button type="submit" variant="primary" loading={loading}>
                {isEditing ? 'Update Template' : 'Create Template'}
              </UI.Button>
              {isEditing && (
                <UI.Button type="button" variant="secondary" onClick={resetForm} disabled={loading}>
                  Cancel
                </UI.Button>
              )}
            </div>
          </UI.Form>
        </div>
      </div>
    </div>
  )
}
