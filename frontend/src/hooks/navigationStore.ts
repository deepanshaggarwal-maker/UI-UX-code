import { create } from 'zustand'

/**
 * Screen State Entry
 * 
 * Represents a fully rendered screen in the navigation stack
 * Contains everything needed to restore the screen without regeneration
 */
export interface ScreenState {
  id: string
  remoteName: string
  remoteUrl: string
  componentName: string
  prompt: string
  contextData: Record<string, unknown>
  timestamp: string
  tsxCode?: string
}

/**
 * Navigation Entry (legacy, kept for compatibility)
 * 
 * Represents a single screen in the navigation history
 */
export interface NavigationEntry {
  requestId: string
  componentName: string
  intent: string
  timestamp: string
  contextData: Record<string, unknown>
}

/**
 * Navigation Store State
 */
export interface NavigationState {
  // Screen stack for back/forward navigation
  screenStack: ScreenState[]
  currentScreenIndex: number
  
  // Navigation stack (history) - legacy
  stack: NavigationEntry[]
  
  // Current active screen - legacy
  currentEntry: NavigationEntry | null
  
  // CTA context accumulated from parent screens
  accumulatedContext: Record<string, unknown>
  
  // Screen stack actions
  pushScreen: (screen: Omit<ScreenState, 'id' | 'timestamp'>) => void
  goBackScreen: () => ScreenState | null
  goForwardScreen: () => ScreenState | null
  canGoBack: () => boolean
  canGoForward: () => boolean
  getCurrentScreen: () => ScreenState | null
  clearScreenStack: () => void
  
  // Legacy actions
  pushNavigation: (entry: Omit<NavigationEntry, 'timestamp'>) => void
  popNavigation: () => NavigationEntry | null
  clearNavigation: () => void
  setAccumulatedContext: (context: Record<string, unknown>) => void
  mergeContext: (context: Record<string, unknown>) => void
  goBack: () => NavigationEntry | null
  goToIndex: (index: number) => void
}

/**
 * Navigation Store
 * 
 * Manages navigation stack, screen history, and CTA-triggered generation context.
 * 
 * Usage:
 * ```tsx
 * const { pushScreen, goBackScreen, canGoBack, getCurrentScreen } = useNavigationStore()
 * 
 * // When a new screen is generated
 * pushScreen({
 *   remoteName: 'Generated_abc123_v1',
 *   remoteUrl: 'http://localhost:3002/Generated_abc123_v1/remoteEntry.js',
 *   componentName: 'WorkOrderDetails',
 *   prompt: 'Show details for work order WO-123',
 *   contextData: { workOrderId: 'WO-123', parentScreen: 'WorkOrderList' }
 * })
 * 
 * // When user clicks back
 * if (canGoBack()) {
 *   const previousScreen = goBackScreen()
 *   // Load previousScreen.remoteUrl
 * }
 * ```
 */
export const useNavigationStore = create<NavigationState>((set, get) => ({
  // Screen stack state
  screenStack: [],
  currentScreenIndex: -1,
  
  // Legacy state
  stack: [],
  currentEntry: null,
  accumulatedContext: {},
  
  /**
   * Push a new screen onto the stack
   * If we're in the middle of the stack (after going back), truncate forward history
   */
  pushScreen: (screen) => {
    const newScreen: ScreenState = {
      ...screen,
      id: `screen-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      timestamp: new Date().toISOString(),
    }
    
    set((state) => {
      // If we're not at the end of the stack, truncate forward history
      const truncatedStack = state.screenStack.slice(0, state.currentScreenIndex + 1)
      
      return {
        screenStack: [...truncatedStack, newScreen],
        currentScreenIndex: truncatedStack.length,
        // Merge context from this navigation
        accumulatedContext: {
          ...state.accumulatedContext,
          ...screen.contextData,
        },
      }
    })
    
    console.log('📱 Screen pushed:', newScreen.componentName, {
      stackSize: get().screenStack.length,
      currentIndex: get().currentScreenIndex,
    })
  },
  
  /**
   * Go back one screen in the stack
   * Returns the previous screen state without removing it from stack
   */
  goBackScreen: () => {
    const { screenStack, currentScreenIndex } = get()
    
    if (currentScreenIndex <= 0) {
      console.warn('Cannot go back: at beginning of stack')
      return null
    }
    
    const previousIndex = currentScreenIndex - 1
    const previousScreen = screenStack[previousIndex]
    
    set({ currentScreenIndex: previousIndex })
    
    console.log('⬅️ Going back to:', previousScreen.componentName, {
      newIndex: previousIndex,
      stackSize: screenStack.length,
    })
    
    return previousScreen
  },
  
  /**
   * Go forward one screen in the stack
   * Returns the next screen state
   */
  goForwardScreen: () => {
    const { screenStack, currentScreenIndex } = get()
    
    if (currentScreenIndex >= screenStack.length - 1) {
      console.warn('Cannot go forward: at end of stack')
      return null
    }
    
    const nextIndex = currentScreenIndex + 1
    const nextScreen = screenStack[nextIndex]
    
    set({ currentScreenIndex: nextIndex })
    
    console.log('➡️ Going forward to:', nextScreen.componentName, {
      newIndex: nextIndex,
      stackSize: screenStack.length,
    })
    
    return nextScreen
  },
  
  /**
   * Check if we can go back
   */
  canGoBack: () => {
    const { currentScreenIndex } = get()
    return currentScreenIndex > 0
  },
  
  /**
   * Check if we can go forward
   */
  canGoForward: () => {
    const { screenStack, currentScreenIndex } = get()
    return currentScreenIndex < screenStack.length - 1
  },
  
  /**
   * Get the current screen
   */
  getCurrentScreen: () => {
    const { screenStack, currentScreenIndex } = get()
    if (currentScreenIndex < 0 || currentScreenIndex >= screenStack.length) {
      return null
    }
    return screenStack[currentScreenIndex]
  },
  
  /**
   * Clear the entire screen stack
   */
  clearScreenStack: () => {
    set({
      screenStack: [],
      currentScreenIndex: -1,
      accumulatedContext: {},
    })
    console.log('🗑️ Screen stack cleared')
  },
  
  // === Legacy methods (kept for backward compatibility) ===
  
  /**
   * Push a new navigation entry onto the stack
   */
  pushNavigation: (entry) => {
    const newEntry: NavigationEntry = {
      ...entry,
      timestamp: new Date().toISOString(),
    }
    
    set((state) => ({
      stack: [...state.stack, newEntry],
      currentEntry: newEntry,
      // Merge context from this navigation
      accumulatedContext: {
        ...state.accumulatedContext,
        ...entry.contextData,
      },
    }))
  },
  
  /**
   * Pop the most recent navigation entry
   */
  popNavigation: () => {
    const { stack } = get()
    
    if (stack.length === 0) {
      return null
    }
    
    const popped = stack[stack.length - 1]
    const newStack = stack.slice(0, -1)
    const newCurrent = newStack[newStack.length - 1] || null
    
    set({
      stack: newStack,
      currentEntry: newCurrent,
    })
    
    return popped
  },
  
  /**
   * Clear all navigation history
   */
  clearNavigation: () => {
    set({
      stack: [],
      currentEntry: null,
      accumulatedContext: {},
      screenStack: [],
      currentScreenIndex: -1,
    })
  },
  
  /**
   * Set accumulated context (replaces existing)
   */
  setAccumulatedContext: (context) => {
    set({ accumulatedContext: context })
  },
  
  /**
   * Merge additional context into accumulated context
   */
  mergeContext: (context) => {
    set((state) => ({
      accumulatedContext: {
        ...state.accumulatedContext,
        ...context,
      },
    }))
  },
  
  /**
   * Go back one step in navigation
   */
  goBack: () => {
    return get().popNavigation()
  },
  
  /**
   * Go to a specific index in the navigation stack
   */
  goToIndex: (index) => {
    const { stack } = get()
    
    if (index < 0 || index >= stack.length) {
      console.warn('Invalid navigation index:', index)
      return
    }
    
    const newStack = stack.slice(0, index + 1)
    const newCurrent = newStack[newStack.length - 1]
    
    set({
      stack: newStack,
      currentEntry: newCurrent,
    })
  },
}))

/**
 * Get navigation breadcrumb path
 * 
 * Returns an array of component names representing the navigation path
 */
export function getNavigationPath(stack: NavigationEntry[]): string[] {
  return stack.map(entry => entry.componentName)
}

/**
 * Get screen breadcrumb path
 * 
 * Returns an array of screen names from the screen stack
 */
export function getScreenBreadcrumbs(screenStack: ScreenState[], currentIndex: number): string[] {
  return screenStack.slice(0, currentIndex + 1).map(screen => screen.componentName)
}

/**
 * Get parent request ID for follow-on generation
 * 
 * Returns the request ID of the current screen (to set as parent)
 */
export function getParentRequestId(currentEntry: NavigationEntry | null): string | undefined {
  return currentEntry?.requestId
}

/**
 * Build CTA context for follow-on generation
 * 
 * Combines accumulated context with current screen's context
 */
export function buildCTAContext(
  accumulatedContext: Record<string, unknown>,
  ctaContextData: Record<string, unknown>
): Record<string, unknown> {
  return {
    ...accumulatedContext,
    ...ctaContextData,
  }
}
