import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { loadBook } from './hooks/useBook'
import { startOffline } from './lib/offline'
import { applyTheme } from './lib/theme'
import './index.css'
import './looks.css'

applyTheme()
void loadBook()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme)

// Only in production: the dev server's modules must never be cached.
if (import.meta.env.PROD) startOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
