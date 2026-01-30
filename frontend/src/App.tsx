import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'
import { ToastProvider } from './components/ui/ToastProvider'
import { ThemeSwitcher } from './components/ThemeSwitcher'
import GenerateScreenPage from './pages/GenerateScreenPage'
import ComponentRegistryPage from './pages/ComponentRegistryPage'
import TemplatesPage from './pages/TemplatesPage'
import SettingsPage from './pages/SettingsPage'
import DesignSystemPage from './pages/DesignSystemPage'
import hitachiLogo from './assets/hitachi-logo.png'
import styles from './App.module.css'

function Navigation() {
  return (
    <nav className="ds-bg-container ds-border-b ds-border-subtle">
      <div className="ds-mx-auto ds-p-md">
        <div className="ds-flex ds-align-center ds-justify-between">
          <div className="ds-flex ds-align-center ds-gap-sm">
            <Link to="/" className="ds-flex ds-align-center">
              <img 
                src={hitachiLogo} 
                alt="Hitachi" 
                className={styles.logo}
              />
            </Link>
          </div>
          <div className="ds-flex ds-align-center ds-gap-xs">
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </nav>
  )
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className={`ds-min-h-screen ds-bg-page ${styles.appContainer}`}>
          <Navigation />
          <Routes>
            <Route path="/" element={<GenerateScreenPage />} />
            <Route path="/templates" element={<div className="ds-container-fluid ds-mx-auto ds-p-md"><TemplatesPage /></div>} />
            <Route path="/components" element={<div className="ds-container-fluid ds-mx-auto ds-p-md"><ComponentRegistryPage /></div>} />
            <Route path="/design-system" element={<div className="ds-container-fluid ds-mx-auto ds-p-md"><DesignSystemPage /></div>} />
            <Route path="/settings" element={<div className="ds-container-fluid ds-mx-auto ds-p-md"><SettingsPage /></div>} />
          </Routes>
        </div>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
