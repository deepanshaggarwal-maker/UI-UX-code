import React from 'react'
import ReactDOM from 'react-dom/client'
import * as ReactDOMNamespace from 'react-dom'
import * as ReactJSXRuntime from 'react/jsx-runtime'
import { registerLicense } from '@syncfusion/ej2-base'
import App from './App.tsx'
import './index.css'

// Register Syncfusion license key
const syncfusionKey = import.meta.env.VITE_SYNCFUSION_LICENSE_KEY
if (syncfusionKey) {
  registerLicense(syncfusionKey)
} else {
  console.warn('Syncfusion license key not configured. Components will show watermarks.')
}

// Import Syncfusion CSS globally for dynamically loaded components
// IMPORTANT: Import Syncfusion CSS BEFORE design-system.css so custom styles override defaults
// Using Material 3 theme with native CSS variable support for Hitachi Design System
import '@syncfusion/ej2-base/styles/material3.css'
import '@syncfusion/ej2-buttons/styles/material3.css'
import '@syncfusion/ej2-calendars/styles/material3.css'
import '@syncfusion/ej2-dropdowns/styles/material3.css'
import '@syncfusion/ej2-inputs/styles/material3.css'
import '@syncfusion/ej2-layouts/styles/material3.css'
import '@syncfusion/ej2-lists/styles/material3.css'
import '@syncfusion/ej2-navigations/styles/material3.css'
import '@syncfusion/ej2-notifications/styles/material3.css'
import '@syncfusion/ej2-popups/styles/material3.css'
import '@syncfusion/ej2-splitbuttons/styles/material3.css'
import '@syncfusion/ej2-grids/styles/material3.css'
import '@syncfusion/ej2-react-grids/styles/material3.css'
import '@syncfusion/ej2-interactive-chat/styles/material3.css'

// Import Hitachi Design System CSS with custom classes (ds-*) LAST
// This ensures design system styles override Syncfusion's default Material 3 theme
import './design-system.css'

// Expose React and ReactDOM globally for dynamically loaded components
// ReactDOMNamespace includes createPortal and other utilities needed by Syncfusion
;(window as any).React = React
;(window as any).ReactDOM = ReactDOMNamespace
;(window as any).ReactJSXRuntime = ReactJSXRuntime

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
