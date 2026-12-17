import { useState } from 'react'
import { Header } from '../components/layout/Header'
import { Footer } from '../components/layout/Footer'
import { Modal } from '../components/ui/Modal'
import { Preview } from '../components/ui/Preview'
import { Instruments } from '../components/markets/Instruments'
import { Hero } from '../sections/Hero'
import { Ticker } from '../sections/Ticker'
import { Gallery } from '../sections/Gallery'
import { Features } from '../sections/Features'
import type { DialogView } from '../types/markets'

export function MarketsPage() {
  const [index, select] = useState(2)
  const [view, open] = useState<DialogView | null>(null)
  const [saved, setSaved] = useState<string[]>([])
  function toggle(symbol: string) {
    setSaved((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol],
    )
  }
  return (
    <div id="top">
      <a href="#markets" className="skip">
        Skip to markets
      </a>
      <Header open={open} select={select} />
      <main>
        <Hero open={open} />
        <Ticker />
        <Gallery index={index} select={select} open={open} />
        <Features open={open} />
      </main>
      <Footer open={open} />
      {view && (
        <Modal key={view.type} onClose={() => open(null)}>
          <div className="eyebrow">Demo preview</div>
          {view.type === 'instruments' ? (
            <Instruments {...view} saved={saved} toggle={toggle} />
          ) : (
            <Preview view={view} open={open} />
          )}
        </Modal>
      )}
    </div>
  )
}
