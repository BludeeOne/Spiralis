import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// the app's theory takes a moment to start, so it does that behind the welcome screen
if (import.meta.env.MODE === 'app') void import('./theory/onPhone')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
