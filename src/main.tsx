import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/brand-tokens.css'
import './styles/theme.css'
import './styles/dialog.css'
import './styles/foxnance.css'
import { App } from './App'
import './styles/hover-trace.css'
import './styles/card-sizing.css'
import './styles/legal-footer.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
