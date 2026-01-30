import { useRef, useCallback, useEffect, useState } from 'react'
import { AIAssistViewComponent, PromptRequestEventArgs } from '@syncfusion/ej2-react-interactive-chat'
import { useToast } from '@/hooks/useToast'
import { useUiStream, detectRefinementIntent, RefinementEntry } from '@/hooks/useUiStream'
import { useNavigationStore, type ScreenState } from '@/hooks/navigationStore'
import { DynamicComponentLoader } from '@/components/DynamicComponentLoader'
import { NavigationControls } from '@/components/NavigationControls'
import { type CTAEventPayload } from '@/components/GeneratedCtas'
import styles from './GenerateScreenPage.module.css'

// Track if a screen has been pushed to avoid duplicates
let lastPushedRemoteName: string | null = null

interface ChatMessage {
  id: string
  type: 'prompt' | 'response'
  text: string
  timestamp: Date
  component?: {
    componentName: string
    tsxCode: string
    validationErrors: string[]
    validationWarnings: string[]
    compiledUrl?: string
    remoteName?: string
    compilationError?: string
    explanation?: string  // LLM-generated explanation from backend
    loadingMessage?: string  // LLM-generated loading message
  }
}

// Active component context for refinement
interface ActiveComponentContext {
  componentName: string
  tsxCode: string
  compiledUrl: string
  remoteName: string
  originalPrompt: string
}

export default function GenerateScreenPage() {
  const assistViewRef = useRef<AIAssistViewComponent>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [currentPrompt, setCurrentPrompt] = useState<string>('')
  const [selectedComponent, setSelectedComponent] = useState<ChatMessage['component'] | null>(null)
  const [promptSuggestions, setPromptSuggestions] = useState<string[]>([])
  const [chatVisible, setChatVisible] = useState<boolean>(true)
  
  // Refinement state
  const [activeContext, setActiveContext] = useState<ActiveComponentContext | null>(null)
  const [refinementHistory, setRefinementHistory] = useState<RefinementEntry[]>([])
  const [isRefinementMode, setIsRefinementMode] = useState<boolean>(false)
  
  // CTA context data - passed to component when navigating via CTA
  const [ctaData, setCtaData] = useState<Record<string, unknown>[] | null>(null)
  // Use ref to immediately capture ctaData for the current navigation
  // This avoids race condition where setState hasn't propagated yet
  const ctaDataRef = useRef<Record<string, unknown>[] | null>(null)
  
  // Helper to update both ref and state synchronously
  const updateCtaData = useCallback((data: Record<string, unknown>[] | null) => {
    ctaDataRef.current = data
    setCtaData(data)
  }, [])
  
  // Navigation store for screen history
  const { 
    pushScreen, 
    screenStack, 
    canGoBack,
    clearScreenStack,
  } = useNavigationStore()
  
  const { showToast } = useToast()

  const streamData = useUiStream({
    assistantId: 'ui_generation',
  })

  // Track if we've already shown the completion message for current prompt
  const [lastCompletedPrompt, setLastCompletedPrompt] = useState<string>('')

  // Fetch prompt suggestions from backend on mount
  useEffect(() => {
    const fetchSuggestions = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL
        const response = await fetch(`${apiUrl}/api/suggestions`)
        if (response.ok) {
          const data = await response.json()
          if (data.suggestions && Array.isArray(data.suggestions)) {
            setPromptSuggestions(data.suggestions)
          }
        }
      } catch (error) {
        console.error('Failed to fetch prompt suggestions:', error)
        // Keep default suggestions on error
      }
    }
    
    fetchSuggestions()
  }, [])

  // CTA Event Listener for navigation between screens
  useEffect(() => {
    const handleCTAEvent = (event: CustomEvent<CTAEventPayload>) => {
      const { eventType, targetIntent, contextData, componentName } = event.detail
      
      console.log('🎯 CTA Event received:', { eventType, targetIntent, componentName, contextData })
      
      if (eventType === 'navigate') {
        // Handle back navigation
        if (targetIntent.toLowerCase().includes('go back') || targetIntent.toLowerCase().includes('return to')) {
          if (canGoBack()) {
            const previousScreen = useNavigationStore.getState().goBackScreen()
            if (previousScreen) {
              // Restore the previous screen
              setSelectedComponent({
                componentName: previousScreen.componentName,
                tsxCode: previousScreen.tsxCode || '',
                validationErrors: [],
                validationWarnings: [],
                compiledUrl: previousScreen.remoteUrl,
                remoteName: previousScreen.remoteName,
              })
              
              // Update active context for refinement
              setActiveContext({
                componentName: previousScreen.componentName,
                tsxCode: previousScreen.tsxCode || '',
                compiledUrl: previousScreen.remoteUrl,
                remoteName: previousScreen.remoteName,
                originalPrompt: previousScreen.prompt,
              })
              
              // Restore CTA data from the previous screen's context
              // If the screen has rowData in context, use it as the data prop
              const previousCtaData = previousScreen.contextData?.rowData 
                ? [previousScreen.contextData.rowData as Record<string, unknown>]
                : null
              updateCtaData(previousCtaData)
              
              showToast(`Returned to ${previousScreen.componentName}`, 'info')
              return
            }
          }
          showToast('No previous screen to return to', 'warning')
          return
        }
        
        // Handle forward navigation (drill-down)
        // Build a prompt from the target intent and context
        let navigationPrompt = targetIntent
        
        // Store the rowData from context for the new screen
        // This will be passed as the data prop to the generated component
        if (contextData.rowData) {
          console.log('📦 Setting ctaData from rowData:', contextData.rowData)
          updateCtaData([contextData.rowData as Record<string, unknown>])
        } else {
          console.log('📦 Clearing ctaData (no rowData)')
          // Clear CTA data if not a row-based navigation (e.g., create form)
          updateCtaData(null)
        }
        
        // If context has specific data, include it in the prompt
        if (contextData.parentScreen) {
          navigationPrompt = `${targetIntent} (navigating from ${contextData.parentScreen})`
        }
        
        // Add context data reference for the LLM
        if (Object.keys(contextData).length > 0) {
          const contextSummary = Object.entries(contextData)
            .filter(([key]) => key !== 'parentScreen' && key !== 'rowData')
            .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
            .slice(0, 5) // Limit context items
            .join(', ')
          
          if (contextSummary) {
            navigationPrompt = `${targetIntent}. Context: ${contextSummary}`
          }
        }
        
        // Add the navigation prompt to chat and trigger generation
        showToast(`Navigating: ${targetIntent.substring(0, 50)}...`, 'info')
        
        // Store the context for the generation
        useNavigationStore.getState().mergeContext(contextData)
        
        // Trigger the prompt through the chat UI
        handlePromptRequest({ prompt: navigationPrompt } as PromptRequestEventArgs)
        
      } else if (eventType === 'refine') {
        // Handle refinement CTA
        handlePromptRequest({ prompt: targetIntent } as PromptRequestEventArgs)
        
      } else if (eventType === 'data') {
        // Handle data action CTA (future: API calls, etc.)
        console.log('Data CTA not yet implemented:', targetIntent)
        showToast('Data actions coming soon', 'info')
      }
    }
    
    // Listen for CTA events
    window.addEventListener('cta-event', handleCTAEvent as EventListener)
    
    return () => {
      window.removeEventListener('cta-event', handleCTAEvent as EventListener)
    }
  }, [canGoBack, showToast]) // Note: handlePromptRequest is added below after it's defined

  // Handle streaming updates - update the last response message
  useEffect(() => {
    const values = streamData.values as { ui?: Array<{ props?: Record<string, unknown> }> }
    const uiComponents = values?.ui || []
    
    if (uiComponents.length > 0 && currentPrompt) {
      const latestComponent = uiComponents[uiComponents.length - 1]
      const props = latestComponent.props || {}
      
      const componentData: ChatMessage['component'] = {
        componentName: (props.componentName as string) || 'Unknown',
        tsxCode: (props.tsxCode as string) || '',
        validationErrors: (props.validationErrors as string[]) || [],
        validationWarnings: (props.validationWarnings as string[]) || [],
        compiledUrl: props.compiledUrl as string | undefined,
        remoteName: props.remoteName as string | undefined,
        compilationError: props.compilationError as string | undefined,
        explanation: props.explanation as string | undefined,  // Get explanation from backend
      }
      
      // Use explanation from backend, or fallback to a generic message
      const explanation = componentData.explanation || '⏳ Processing your request...'
      
      // Check if we have a loading message (before completion) to update the initial response
      const hasLoadingMessage = componentData.explanation && !componentData.compiledUrl && !componentData.compilationError
      if (hasLoadingMessage && assistViewRef.current && currentPrompt !== lastCompletedPrompt && componentData.explanation) {
        // Update with LLM-generated loading message
        assistViewRef.current.addPromptResponse(componentData.explanation)
      }
      
      // Update or add response message
      setMessages(prev => {
        const promptPrefix = currentPrompt.substring(0, 20)
        const lastResponseIndex = prev.findIndex(m => m.type === 'response' && m.id.includes(promptPrefix))
        
        if (lastResponseIndex >= 0) {
          // Update existing response
          const updated = [...prev]
          updated[lastResponseIndex] = {
            ...updated[lastResponseIndex],
            text: explanation,
            component: componentData,
          }
          return updated
        } else {
          // Add new response
          return [...prev, {
            id: 'response-' + promptPrefix + '-' + Date.now(),
            type: 'response',
            text: explanation,
            timestamp: new Date(),
            component: componentData,
          }]
        }
      })
      
      // Auto-select the component for preview
      if (componentData.compiledUrl) {
        setSelectedComponent(componentData)
        
        // Update active context for refinement support
        if (componentData.tsxCode && componentData.remoteName) {
          setActiveContext({
            componentName: componentData.componentName,
            tsxCode: componentData.tsxCode,
            compiledUrl: componentData.compiledUrl,
            remoteName: componentData.remoteName,
            originalPrompt: currentPrompt,
          })
          setIsRefinementMode(true)
          console.log('Refinement mode enabled', { componentName: componentData.componentName })
          
          // Push to navigation stack for back/forward support
          // ONLY push if this is a NEW remote (not a duplicate or refinement of same screen)
          if (componentData.remoteName !== lastPushedRemoteName) {
            lastPushedRemoteName = componentData.remoteName
            pushScreen({
              remoteName: componentData.remoteName,
              remoteUrl: componentData.compiledUrl,
              componentName: componentData.componentName,
              prompt: currentPrompt,
              contextData: useNavigationStore.getState().accumulatedContext,
              tsxCode: componentData.tsxCode,
            })
          }
        }
      }
      
      // Update refinement history from stream response
      if (streamData.refinementHistory) {
        setRefinementHistory(streamData.refinementHistory)
      }

      // Update the AIAssistView with the final explanation when generation is complete
      // Only do this once per prompt when we have a final result (compiledUrl or compilationError)
      const isComplete = componentData.compiledUrl || componentData.compilationError
      if (isComplete && assistViewRef.current && currentPrompt !== lastCompletedPrompt && componentData.explanation) {
        setLastCompletedPrompt(currentPrompt)
        // Add the completion response from LLM to the chat view
        assistViewRef.current.addPromptResponse(componentData.explanation)
      }
    }
  }, [streamData.values, streamData.refinementHistory, currentPrompt, lastCompletedPrompt])

  // Handle exiting refinement mode to start fresh
  const handleStartNew = useCallback(() => {
    setActiveContext(null)
    setIsRefinementMode(false)
    setRefinementHistory([])
    setSelectedComponent(null)
    updateCtaData(null) // Clear CTA data
    clearScreenStack() // Clear navigation history
    lastPushedRemoteName = null // Reset the duplicate tracking
    showToast('Starting fresh - describe a new component to generate', 'info')
  }, [showToast, clearScreenStack, updateCtaData])

  // Handle prompt submission - automatically detects refinement vs new generation
  const handlePromptRequest = useCallback(async (args: PromptRequestEventArgs) => {
    const prompt = args.prompt
    
    // Prevent submissions while generation is in progress
    if (streamData.isLoading) {
      showToast('Please wait for the current generation to complete', 'warning')
      return
    }
    
    if (!prompt?.trim()) {
      showToast('Please enter a prompt', 'warning')
      return
    }

    setCurrentPrompt(prompt)
    
    // Detect if this is a refinement request
    const shouldRefine = detectRefinementIntent(prompt, !!activeContext)
    
    // Add the user's prompt to messages
    const promptMessage: ChatMessage = {
      id: 'prompt-' + Date.now(),
      type: 'prompt',
      text: prompt,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, promptMessage])
    
    // Add a "thinking" response with typing indicator
    const thinkingMessage: ChatMessage = {
      id: 'response-' + prompt.substring(0, 20) + '-' + Date.now(),
      type: 'response',
      text: shouldRefine ? '🔄 Refining your component...' : '🔄 Generating your UI component...',
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, thinkingMessage])

    // Show initial thinking message with animation in the AIAssistView
    if (assistViewRef.current) {
      assistViewRef.current.addPromptResponse(
        shouldRefine 
          ? '🔄 Preparing to modify your component...' 
          : '🔄 Preparing to generate your component...'
      )
    }
    
    try {
      if (shouldRefine && activeContext) {
        // Refinement request
        console.log('Submitting refinement request', {
          refinementPrompt: prompt.substring(0, 50),
          previousComponentName: activeContext.componentName,
          historyLength: refinementHistory.length
        })
        
        streamData.submitRefinement({
          refinementPrompt: prompt,
          previousTsxCode: activeContext.tsxCode,
          previousComponentName: activeContext.componentName,
          originalPrompt: activeContext.originalPrompt,
          refinementHistory: refinementHistory,
        })
      } else {
        // New generation request
        if (isRefinementMode) {
          // User explicitly wants new generation, reset refinement state
          setActiveContext(null)
          setIsRefinementMode(false)
          setRefinementHistory([])
        }
        streamData.submit({ prompt })
      }
    } catch (_error) {
      showToast('Failed to start generation', 'error')
      // Update the thinking message to error
      setMessages(prev => prev.map(m => 
        m.id === thinkingMessage.id 
          ? { ...m, text: '❌ Failed to start generation. Please try again.' }
          : m
      ))
    }
  }, [showToast, streamData, activeContext, isRefinementMode, refinementHistory])

  // Handle suggestion click
  const handleSuggestionClick = useCallback((suggestion: string) => {
    if (!streamData.isLoading) {
      handlePromptRequest({ prompt: suggestion } as PromptRequestEventArgs)
    }
  }, [handlePromptRequest, streamData.isLoading, showToast])

  // Handle navigation from NavigationControls
  const handleNavigationBack = useCallback((screen: ScreenState) => {
    setSelectedComponent({
      componentName: screen.componentName,
      tsxCode: screen.tsxCode || '',
      validationErrors: [],
      validationWarnings: [],
      compiledUrl: screen.remoteUrl,
      remoteName: screen.remoteName,
    })
    
    // Update active context
    setActiveContext({
      componentName: screen.componentName,
      tsxCode: screen.tsxCode || '',
      compiledUrl: screen.remoteUrl,
      remoteName: screen.remoteName,
      originalPrompt: screen.prompt,
    })
    
    // Restore CTA data from screen context
    const screenCtaData = screen.contextData?.rowData 
      ? [screen.contextData.rowData as Record<string, unknown>]
      : null
    updateCtaData(screenCtaData)
    
    showToast(`Back to ${screen.componentName}`, 'info')
  }, [showToast, updateCtaData])
  
  const handleNavigationForward = useCallback((screen: ScreenState) => {
    setSelectedComponent({
      componentName: screen.componentName,
      tsxCode: screen.tsxCode || '',
      validationErrors: [],
      validationWarnings: [],
      compiledUrl: screen.remoteUrl,
      remoteName: screen.remoteName,
    })
    
    // Update active context
    setActiveContext({
      componentName: screen.componentName,
      tsxCode: screen.tsxCode || '',
      compiledUrl: screen.remoteUrl,
      remoteName: screen.remoteName,
      originalPrompt: screen.prompt,
    })
    
    // Restore CTA data from screen context
    const screenCtaData = screen.contextData?.rowData 
      ? [screen.contextData.rowData as Record<string, unknown>]
      : null
    updateCtaData(screenCtaData)
    
    showToast(`Forward to ${screen.componentName}`, 'info')
  }, [showToast, updateCtaData])
  
  const handleBreadcrumbClick = useCallback((screen: ScreenState, _index: number) => {
    setSelectedComponent({
      componentName: screen.componentName,
      tsxCode: screen.tsxCode || '',
      validationErrors: [],
      validationWarnings: [],
      compiledUrl: screen.remoteUrl,
      remoteName: screen.remoteName,
    })
    
    // Update active context
    setActiveContext({
      componentName: screen.componentName,
      tsxCode: screen.tsxCode || '',
      compiledUrl: screen.remoteUrl,
      remoteName: screen.remoteName,
      originalPrompt: screen.prompt,
    })
    
    // Restore CTA data from screen context
    const screenCtaData = screen.contextData?.rowData 
      ? [screen.contextData.rowData as Record<string, unknown>]
      : null
    updateCtaData(screenCtaData)
  }, [updateCtaData])

  // Banner template for welcome message
  const bannerTemplate = () => (
    <div className={styles.bannerContainer}>
      <div className={styles.bannerIcon}>🎨</div>
      <h2 className={styles.bannerTitle}>AI UI Generator</h2>
      <p className={styles.bannerDescription}>
        Describe the screen you want to create, and I'll generate a fully functional 
        React component using Syncfusion's component library.
      </p>
      <div className={styles.suggestionsContainer}>
        <p className={styles.suggestionsLabel}>Try one of these:</p>
        <div className={styles.suggestionsList}>
          {promptSuggestions.slice(0, 3).map((suggestion, index) => (
            <button
              key={index}
              className={styles.suggestionChip}
              onClick={() => handleSuggestionClick(suggestion)}
              disabled={streamData.isLoading}
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  return (
    <div className={styles.pageContainer}>
      {selectedComponent ? (
        <div className={styles.previewPanel}>
          {/* Navigation Controls - Back/Forward/Breadcrumbs */}
          {screenStack.length > 0 && (
            <NavigationControls
              onBack={handleNavigationBack}
              onForward={handleNavigationForward}
              onBreadcrumbClick={handleBreadcrumbClick}
              showBreadcrumbs={true}
              maxBreadcrumbs={5}
            />
          )}
          
          {streamData.isLoading && (
            <div className={styles.loadingIndicator}>
              <div className={styles.loadingSpinner} />
              <span style={{ position: 'relative', zIndex: 1 }}>Generating component...</span>
            </div>
          )}
          <div className={styles.previewHeader}>
            <h3>Component Preview: {selectedComponent.componentName}</h3>
            <button 
              className={styles.closeButton}
              onClick={() => setSelectedComponent(null)}
              aria-label="Close preview"
            >
              ✕
            </button>
          </div>
          
          {selectedComponent.validationErrors.length > 0 && (
            <div className={styles.validationWarningBanner}>
              ⚠️ Component has {selectedComponent.validationErrors.length} validation issue(s)
            </div>
          )}

          {selectedComponent.validationWarnings.length > 0 && (
            <div className={styles.warningBox}>
              <strong>Suggestions:</strong>
              <ul>
                {selectedComponent.validationWarnings.slice(0, 3).map((warn, i) => (
                  <li key={i}>{warn}</li>
                ))}
              </ul>
            </div>
          )}
          
          <details className={styles.codeDetails}>
            <summary>View Generated Code</summary>
            <pre className={styles.codePreview}>
              {selectedComponent.tsxCode}
            </pre>
          </details>
          
          <div className={styles.liveComponentContainer}>
            {selectedComponent.compiledUrl && selectedComponent.remoteName ? (
              <DynamicComponentLoader
                key={`${selectedComponent.remoteName}-${ctaDataRef.current ? JSON.stringify(ctaDataRef.current[0]?.id) : 'none'}`}
                remoteUrl={selectedComponent.compiledUrl}
                remoteName={selectedComponent.remoteName}
                version={refinementHistory.length + 1}
                data={ctaDataRef.current || ctaData}
                onError={(error) => {
                  console.error('Component render error:', error)
                  showToast(`Failed to render: ${error.message}`, 'error')
                }}
                onLoad={() => {
                  console.log('Component loaded successfully')
                }}
              />
            ) : (
              <div className={styles.componentNotAvailable}>
                <p>Component preview not available</p>
              </div>
            )}
          </div>
        </div>
      ) : messages.length > 0 ? (
        <div className={styles.historyPanel}>
          {streamData.isLoading && (
            <div className={styles.loadingIndicator}>
              <div className={styles.loadingSpinner} />
              <span style={{ position: 'relative', zIndex: 1 }}>Generating component...</span>
            </div>
          )}
          <h3>Generation History</h3>
          <div className={styles.historyList}>
            {messages.filter(m => m.type === 'response' && m.component?.compiledUrl).map((msg, idx) => (
              <div 
                key={msg.id || idx} 
                className={styles.historyItem}
                onClick={() => msg.component && setSelectedComponent(msg.component)}
              >
                <span className={styles.historyIcon}>📦</span>
                <span className={styles.historyName}>{msg.component?.componentName}</span>
                {msg.component?.validationErrors?.length ? (
                  <span className={styles.historyBadge}>⚠️</span>
                ) : (
                  <span className={styles.historyBadgeSuccess}>✓</span>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className={styles.historyPanel}>
          {streamData.isLoading && (
            <div className={styles.loadingIndicator}>
              <div className={styles.loadingSpinner} />
              <span style={{ position: 'relative', zIndex: 1 }}>Generating component...</span>
            </div>
          )}
          <h3>Welcome</h3>
          <p style={{ padding: '1rem', color: 'rgb(var(--color-sf-on-surface-variant))' }}>
            Start by describing a UI component you'd like to generate in the chat on the right.
            Your generated components will appear here.
          </p>
        </div>
      )}
      
      {/* Chat Toggle Button */}
      <button
        className={styles.chatToggle}
        onClick={() => setChatVisible(!chatVisible)}
        aria-label={chatVisible ? "Hide AI Chat" : "Show AI Chat"}
        title={chatVisible ? "Hide AI Chat" : "Show AI Chat"}
      >
        {chatVisible ? '›' : '‹'}
      </button>
      
      <div className={`${styles.chatPanel} ${!chatVisible ? styles.chatPanelHidden : ''} ${streamData.isLoading ? styles.generating : ''}`}>
        {/* Refinement Mode Indicator */}
        {isRefinementMode && activeContext && (
          <div className={styles.refinementBanner}>
            <span className={styles.refinementIcon}>🔄</span>
            <span className={styles.refinementText}>
              Refining: <strong>{activeContext.componentName.substring(0, 25)}...</strong>
            </span>
            {refinementHistory.length > 0 && (
              <span className={styles.refinementCount}>
                ({refinementHistory.length} change{refinementHistory.length > 1 ? 's' : ''})
              </span>
            )}
            <button 
              onClick={handleStartNew}
              className={styles.startNewButton}
              title="Start a new component"
            >
              Start New
            </button>
          </div>
        )}
        
        <AIAssistViewComponent
          ref={assistViewRef}
          promptPlaceholder={
            streamData.isLoading 
              ? "Generating component, please wait..." 
              : isRefinementMode 
                ? "Describe what to change (e.g., 'add filters', 'change colors')..." 
                : "Describe the UI you want to create..."
          }
          promptSuggestions={promptSuggestions}
          bannerTemplate={bannerTemplate}
          promptRequest={handlePromptRequest}
          cssClass="e-ai-assist-view"
        />
      </div>
    </div>
  )
}
