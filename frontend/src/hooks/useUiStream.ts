import { useState, useCallback } from 'react'

export interface CTAEventPayload {
  eventType: 'navigate' | 'refine' | 'data'
  targetIntent: string
  contextData: Record<string, unknown>
  componentName: string
  metadata?: {
    timestamp?: string
    traceId?: string
    source?: string
  }
}

export interface RefinementEntry {
  timestamp: string
  originalPrompt: string
  refinementPrompt: string
  previousCode: string
  newCode: string
}

export interface RefinementInput {
  refinementPrompt: string
  previousTsxCode: string
  previousComponentName: string
  originalPrompt?: string
  refinementHistory?: RefinementEntry[]
  templateId?: string
}

export interface UseUiStreamOptions {
  onCTAEvent?: (payload: CTAEventPayload) => void
  assistantId?: string
}

interface StreamState {
  values: Record<string, any>
  isLoading: boolean
  error: Error | null
  isRefinement?: boolean
  refinementHistory?: RefinementEntry[]
}

/**
 * Patterns that indicate the user wants to modify the existing component
 */
const REFINEMENT_INTENT_PATTERNS = [
  /^(change|modify|update|edit|adjust|alter|tweak|fix|revise)\s/i,
  /^(add|include|insert|put|place|create)\s+(a\s+)?(new\s+)?(filter|button|column|row|chart|card|header|footer|section|field|input|dropdown|modal|sidebar|tab|menu|icon|badge|label|title|subtitle)/i,
  /^(remove|delete|hide|drop|take out|get rid of)\s/i,
  /^(make|set)\s+(the\s+)?(it|this|that|header|footer|background|text|button|card|chart)?\s*(red|blue|green|yellow|orange|purple|pink|gray|grey|black|white|darker|lighter|bigger|smaller|bold|italic)/i,
  /color|colour|background|font|size|spacing|margin|padding|border|shadow/i,
  /^(move|swap|reorder|rearrange|align|center|left|right)/i,
  /^(can you|could you|please|would you)\s+(change|modify|update|add|remove|fix|make)/i,
  /(the|this|that|current|existing)\s+(component|screen|dashboard|page|view|chart|table|grid|card)/i,
  /(header|footer|sidebar|navbar|menu|title|subtitle|label|button|icon|badge|chart|graph|table|grid|card|panel|section)\s+(should|needs to|must|could)\s+(be|have|show|display)/i,
  /(increase|decrease|enlarge|shrink|expand|collapse|widen|narrow)/i,
  /^(replace|switch|swap)\s/i,
  /instead of/i,
  /^(sort|filter|group|order)\s+(by|the)/i,
]

/**
 * Check if a prompt indicates refinement intent vs new generation
 */
export function detectRefinementIntent(prompt: string, hasActiveComponent: boolean): boolean {
  if (!hasActiveComponent) {
    return false
  }

  const normalizedPrompt = prompt.trim().toLowerCase()
  
  for (const pattern of REFINEMENT_INTENT_PATTERNS) {
    if (pattern.test(normalizedPrompt)) {
      console.log('Detected refinement intent:', { prompt: prompt.substring(0, 50), pattern: pattern.toString() })
      return true
    }
  }

  // Short prompts with an active component are likely refinements
  if (normalizedPrompt.length < 50 && hasActiveComponent) {
    const shortRefinementWords = ['add', 'remove', 'change', 'make', 'update', 'fix', 'move', 'swap', 'hide', 'show']
    const firstWord = normalizedPrompt.split(/\s+/)[0]
    if (shortRefinementWords.includes(firstWord)) {
      console.log('Detected short refinement prompt:', { prompt: prompt.substring(0, 50) })
      return true
    }
  }

  return false
}

/**
 * Simple stream hook that uses EventSource for SSE streaming
 * Replaces LangGraph SDK's useStream
 */
export function useUiStream(_options?: UseUiStreamOptions) {
  const [state, setState] = useState<StreamState>({
    values: {},
    isLoading: false,
    error: null,
  })

  const apiUrl = import.meta.env.VITE_API_URL
  
  if (!apiUrl) {
    throw new Error('VITE_API_URL environment variable is not set')
  }
  
  const submit = useCallback(async (input: any) => {
    setState(prev => ({ ...prev, isLoading: true, error: null, values: {} }))

    try {
      // Create a thread first
      const threadRes = await fetch(`${apiUrl}/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      
      if (!threadRes.ok) {
        throw new Error('Failed to create thread')
      }
      
      const { thread_id } = await threadRes.json()

      // Use fetch with ReadableStream for SSE
      const response = await fetch(`${apiUrl}/threads/${thread_id}/runs/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input }),
      })
      
      if (!response.ok) {
        throw new Error(`Stream failed: ${response.status}`)
      }
      
      if (!response.body) {
        throw new Error('Response body is null')
      }
      
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let allUiMessages: any[] = []
      
      try {
        while (true) {
          const { done, value } = await reader.read()
          
          if (done) {
            console.log('Stream finished - setting isLoading to false')
            setState(prev => ({ ...prev, isLoading: false }))
            break
          }
          
          // Decode the chunk and add to buffer
          buffer += decoder.decode(value, { stream: true })
        
          // Process complete SSE messages (separated by \n\n)
          const messages = buffer.split('\n\n')
          
          // Keep the last incomplete message in the buffer
          buffer = messages.pop() || ''
          
          for (const message of messages) {
            if (!message.trim()) continue
            
            const lines = message.split('\n')
            let eventType = 'message'
            let eventData = ''
            
            for (const line of lines) {
              if (line.startsWith('event: ')) {
                eventType = line.slice(7).trim()
              } else if (line.startsWith('data: ')) {
                eventData = line.slice(6)
              }
            }
            
            if (eventData) {
              try {
                const data = JSON.parse(eventData)
                console.log('SSE Event received:', { eventType, data })
                
                if (eventType === 'updates') {
                  // Updates event contains the full state with UI array
                  setState(prev => ({
                    ...prev,
                    values: data,
                  }))
                  if (data.ui && Array.isArray(data.ui)) {
                    allUiMessages = data.ui
                  }
                  // Check for completion - either explicit flag or UI with compiledUrl
                  const hasCompletedUI = data.ui?.some((msg: any) => 
                    msg.props?.compiledUrl || msg.props?.compilationError
                  )
                  if (data.completed === true || hasCompletedUI) {
                    console.log('Stream completed via updates event', { 
                      explicitFlag: data.completed, 
                      hasCompletedUI 
                    })
                    setState(prev => ({ ...prev, isLoading: false }))
                    reader.cancel()
                    return
                  }
                } else if (eventType === 'custom') {
                  // Custom events are individual UI messages - only add if not already in updates
                  const existingIds = new Set(allUiMessages.map((msg: any) => msg.id))
                  if (!existingIds.has(data.id)) {
                    allUiMessages.push(data)
                    setState(prev => ({
                      ...prev,
                      values: { ...prev.values, ui: [...allUiMessages] },
                    }))
                  }
                  // Check if this custom event has a compiled component (signals completion)
                  if (data.props?.compiledUrl || data.props?.compilationError) {
                    console.log('Stream completed via custom event with compiled component')
                    setState(prev => ({ ...prev, isLoading: false }))
                    reader.cancel()
                    return
                  }
                } else if (eventType === 'progress') {
                  // Progress updates from graph nodes
                  console.log('Progress:', data)
                } else if (eventType === 'end') {
                  console.log('Stream ended event received:', data)
                  setState(prev => ({ ...prev, isLoading: false }))
                  // Break out of the loop since stream has ended
                  reader.cancel()
                  return
                } else if (eventType === 'error') {
                  console.error('Stream error:', data)
                  setState(prev => ({
                    ...prev,
                    isLoading: false,
                    error: new Error(data.error || 'Generation failed'),
                  }))
                }
              } catch (err) {
                console.error('Failed to parse SSE data:', err, 'Data:', eventData)
              }
            }
          }
        }
      } finally {
        // Ensure isLoading is always reset when stream processing ends
        console.log('Stream processing completed, ensuring isLoading is false')
        setState(prev => ({ ...prev, isLoading: false }))
      }
      
    } catch (err) {
      console.error('Stream error:', err)
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err : new Error(String(err)),
      }))
    }
  }, [apiUrl])

  /**
   * Submit a refinement request to modify an existing component
   */
  const submitRefinement = useCallback(async (input: RefinementInput) => {
    setState(prev => ({ 
      ...prev, 
      isLoading: true, 
      error: null, 
      values: {},
      isRefinement: true 
    }))

    try {
      // Create a thread for the refinement
      const threadRes = await fetch(`${apiUrl}/threads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      
      if (!threadRes.ok) {
        throw new Error('Failed to create thread for refinement')
      }
      
      const { thread_id } = await threadRes.json()

      console.log('Starting refinement request', {
        threadId: thread_id,
        refinementPrompt: input.refinementPrompt.substring(0, 50),
        previousComponentName: input.previousComponentName,
      })

      // Use the refinement endpoint
      const response = await fetch(`${apiUrl}/threads/${thread_id}/refine`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      })
      
      if (!response.ok) {
        throw new Error(`Refinement failed: ${response.status}`)
      }
      
      if (!response.body) {
        throw new Error('Response body is null')
      }
      
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let allUiMessages: any[] = []
      
      try {
        while (true) {
          const { done, value } = await reader.read()
          
          if (done) {
            console.log('Refinement stream finished')
            setState(prev => ({ ...prev, isLoading: false }))
            break
          }
          
          buffer += decoder.decode(value, { stream: true })
          const messages = buffer.split('\n\n')
          buffer = messages.pop() || ''
          
          for (const message of messages) {
            if (!message.trim()) continue
            
            const lines = message.split('\n')
            let eventType = 'message'
            let eventData = ''
            
            for (const line of lines) {
              if (line.startsWith('event: ')) {
                eventType = line.slice(7).trim()
              } else if (line.startsWith('data: ')) {
                eventData = line.slice(6)
              }
            }
            
            if (eventData) {
              try {
                const data = JSON.parse(eventData)
                console.log('Refinement SSE Event:', { eventType, data })
                
                if (eventType === 'updates') {
                  setState(prev => ({
                    ...prev,
                    values: data,
                    isRefinement: true,
                    refinementHistory: data.refinementHistory,
                  }))
                  if (data.ui && Array.isArray(data.ui)) {
                    allUiMessages = data.ui
                  }
                  const hasCompletedUI = data.ui?.some((msg: any) => 
                    msg.props?.compiledUrl || msg.props?.compilationError
                  )
                  if (data.completed === true || hasCompletedUI) {
                    console.log('Refinement completed via updates event')
                    setState(prev => ({ ...prev, isLoading: false }))
                    reader.cancel()
                    return
                  }
                } else if (eventType === 'custom') {
                  const existingIds = new Set(allUiMessages.map((msg: any) => msg.id))
                  if (!existingIds.has(data.id)) {
                    allUiMessages.push(data)
                    setState(prev => ({
                      ...prev,
                      values: { ...prev.values, ui: [...allUiMessages] },
                      isRefinement: true,
                    }))
                  }
                  if (data.props?.compiledUrl || data.props?.compilationError) {
                    console.log('Refinement completed via custom event')
                    setState(prev => ({ ...prev, isLoading: false }))
                    reader.cancel()
                    return
                  }
                } else if (eventType === 'end') {
                  console.log('Refinement stream ended:', data)
                  setState(prev => ({ 
                    ...prev, 
                    isLoading: false,
                    refinementHistory: data.refinementHistory,
                  }))
                  reader.cancel()
                  return
                } else if (eventType === 'error') {
                  console.error('Refinement error:', data)
                  setState(prev => ({
                    ...prev,
                    isLoading: false,
                    error: new Error(data.error || 'Refinement failed'),
                  }))
                }
              } catch (err) {
                console.error('Failed to parse refinement SSE data:', err, 'Data:', eventData)
              }
            }
          }
        }
      } finally {
        console.log('Refinement stream processing completed')
        setState(prev => ({ ...prev, isLoading: false }))
      }
      
    } catch (err) {
      console.error('Refinement error:', err)
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err instanceof Error ? err : new Error(String(err)),
      }))
    }
  }, [apiUrl])

  return {
    ...state,
    submit,
    submitRefinement,
    detectRefinementIntent,
  }
}
