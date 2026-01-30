import React from 'react'
import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { useNavigationStore, getScreenBreadcrumbs, type ScreenState } from '@/hooks/navigationStore'
import styles from './NavigationControls.module.css'

export interface NavigationControlsProps {
  /**
   * Callback when back navigation is triggered
   * Returns the previous screen to display
   */
  onBack?: (screen: ScreenState) => void
  
  /**
   * Callback when forward navigation is triggered
   * Returns the next screen to display
   */
  onForward?: (screen: ScreenState) => void
  
  /**
   * Callback when a breadcrumb is clicked
   */
  onBreadcrumbClick?: (screen: ScreenState, index: number) => void
  
  /**
   * Whether to show breadcrumbs
   */
  showBreadcrumbs?: boolean
  
  /**
   * Maximum breadcrumbs to display (older ones are collapsed)
   */
  maxBreadcrumbs?: number
}

/**
 * NavigationControls Component
 * 
 * Provides Back/Forward buttons and breadcrumb navigation for screen history.
 * 
 * Usage:
 * ```tsx
 * <NavigationControls
 *   onBack={(screen) => setSelectedComponent(screen)}
 *   onForward={(screen) => setSelectedComponent(screen)}
 *   showBreadcrumbs={true}
 * />
 * ```
 */
export function NavigationControls({
  onBack,
  onForward,
  onBreadcrumbClick,
  showBreadcrumbs = true,
  maxBreadcrumbs = 5,
}: NavigationControlsProps): React.ReactNode {
  const {
    screenStack,
    currentScreenIndex,
    canGoBack,
    canGoForward,
    goBackScreen,
    goForwardScreen,
  } = useNavigationStore()
  
  const handleBack = () => {
    if (!canGoBack()) return
    
    const previousScreen = goBackScreen()
    if (previousScreen && onBack) {
      onBack(previousScreen)
    }
  }
  
  const handleForward = () => {
    if (!canGoForward()) return
    
    const nextScreen = goForwardScreen()
    if (nextScreen && onForward) {
      onForward(nextScreen)
    }
  }
  
  const handleBreadcrumbClick = (index: number) => {
    if (index === currentScreenIndex) return // Already on this screen
    
    const targetScreen = screenStack[index]
    if (targetScreen && onBreadcrumbClick) {
      // Update store to this index
      useNavigationStore.setState({ currentScreenIndex: index })
      onBreadcrumbClick(targetScreen, index)
    }
  }
  
  // Get breadcrumbs up to current position
  const breadcrumbs = getScreenBreadcrumbs(screenStack, currentScreenIndex)
  
  // Collapse breadcrumbs if too many
  const displayBreadcrumbs = breadcrumbs.length > maxBreadcrumbs
    ? [
        breadcrumbs[0], // Always show first
        '...',
        ...breadcrumbs.slice(-maxBreadcrumbs + 2), // Show last N-2
      ]
    : breadcrumbs
  
  // Don't render if no navigation history
  if (screenStack.length === 0) {
    return null
  }
  
  return (
    <div className={styles.navigationControls}>
      <div className={styles.navButtons}>
        <ButtonComponent
          cssClass="e-outline e-small"
          iconCss="e-icons e-chevron-left"
          disabled={!canGoBack()}
          onClick={handleBack}
          title="Go back to previous screen"
          aria-label="Go back"
        >
          Back
        </ButtonComponent>
        
        <ButtonComponent
          cssClass="e-outline e-small"
          iconCss="e-icons e-chevron-right"
          iconPosition="Right"
          disabled={!canGoForward()}
          onClick={handleForward}
          title="Go forward to next screen"
          aria-label="Go forward"
        >
          Forward
        </ButtonComponent>
      </div>
      
      {showBreadcrumbs && breadcrumbs.length > 0 && (
        <nav className={styles.breadcrumbs} aria-label="Navigation history">
          {displayBreadcrumbs.map((name, idx) => {
            // Handle collapsed indicator
            if (name === '...') {
              return (
                <span key="ellipsis" className={styles.breadcrumbEllipsis}>
                  ...
                </span>
              )
            }
            
            // Calculate actual index in screenStack
            const actualIndex = breadcrumbs.length > maxBreadcrumbs
              ? (idx === 0 ? 0 : breadcrumbs.length - (displayBreadcrumbs.length - idx))
              : idx
            
            const isActive = actualIndex === currentScreenIndex
            const screen = screenStack[actualIndex]
            
            return (
              <React.Fragment key={screen?.id || idx}>
                {idx > 0 && <span className={styles.breadcrumbSeparator}>›</span>}
                <button
                  className={`${styles.breadcrumbItem} ${isActive ? styles.breadcrumbActive : ''}`}
                  onClick={() => handleBreadcrumbClick(actualIndex)}
                  disabled={isActive}
                  title={screen?.prompt || name}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {name}
                </button>
              </React.Fragment>
            )
          })}
        </nav>
      )}
      
      <div className={styles.navInfo}>
        <span className={styles.navCounter}>
          {currentScreenIndex + 1} of {screenStack.length}
        </span>
      </div>
    </div>
  )
}

/**
 * Compact navigation buttons only (no breadcrumbs)
 */
export function NavigationButtons({
  onBack,
  onForward,
}: Pick<NavigationControlsProps, 'onBack' | 'onForward'>): React.ReactNode {
  return (
    <NavigationControls
      onBack={onBack}
      onForward={onForward}
      showBreadcrumbs={false}
    />
  )
}
