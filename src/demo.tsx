import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/brand-tokens.css'
import './styles/theme.css'
import './styles/layout.css'
import './styles/hero.css'
import './styles/markets.css'
import './styles/gallery.css'
import './styles/dialog.css'
import './styles/border-light.css'
import { MarketsPage } from './pages/MarketsPage'
import { brand } from './data/brand'

document.title = 'Markets | ' + brand
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MarketsPage />
  </StrictMode>,
)
