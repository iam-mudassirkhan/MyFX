import { ArrowUp } from 'lucide-react'
import { Brand } from '../ui/Brand'
import { brand } from '../../data/brand'
import type { OpenDialog } from '../../types/markets'

export function Footer({ open }: { open: OpenDialog }) {
  return (
    <footer>
      <div className="wrap">
        <div className="footer-nav flex items-center justify-between gap-6 flex-wrap">
          <Brand />
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <a href="#markets">Markets</a>
            <button onClick={() => open({ type: 'instruments' })}>Instruments</button>
            <button onClick={() => open({ type: 'platform' })}>Platforms</button>
            <button onClick={() => open({ type: 'partners' })}>Partners</button>
            <button onClick={() => open({ type: 'academy' })}>Academy</button>
            <button onClick={() => open({ type: 'about' })}>About Us</button>
          </nav>
          <a className="circle" href="#top" aria-label="Back to top">
            <ArrowUp size={17} />
          </a>
        </div>
        <p>
          <strong>Risk notice.</strong> Leveraged forex and CFD trading can lead to rapid losses.
          All prices are simulated for demonstration purposes. This preview does not provide
          investment advice or execute trades.
        </p>
        <p>
          © {new Date().getFullYear()} {brand} · Markets preview
        </p>
      </div>
    </footer>
  )
}
