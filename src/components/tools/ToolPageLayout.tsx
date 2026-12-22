import { useEffect, type ReactNode } from 'react'
import { InstrumentHero } from '../markets/InstrumentHero'
import { toolArtwork, type ToolArt } from '../../data/toolResources'
import { toolsPath } from '../../routing'
import '../../styles/instrument.css'
import '../../styles/tools.css'

interface Props {
  title: string
  accent: string
  breadcrumb: string
  description: string
  art: Extract<ToolArt, 'calculator' | 'globe'>
  artworkAlt: string
  overview?: boolean
  children: ReactNode
}

export function ToolPageLayout({ title, accent, breadcrumb, description, art, artworkAlt, overview, children }: Props) {
  useEffect(() => {
    const pageTitle = `${title} | Foxnance`
    const previousTitle = document.title
    const metadata = [
      ['meta[name="description"]', description],
      ['meta[property="og:title"]', pageTitle],
      ['meta[property="og:description"]', description],
    ].flatMap(([selector, content]) => {
      const element = document.querySelector<HTMLMetaElement>(selector)
      if (!element) return []
      const previous = element.content
      element.content = content
      return [{ element, previous }]
    })
    document.title = pageTitle
    return () => {
      document.title = previousTitle
      for (const { element, previous } of metadata) element.content = previous
    }
  }, [title, description])

  const artwork = toolArtwork(art, true)
  return (
    <div className="fx-wrap tool-page">
      <InstrumentHero
        name={title}
        heading={accent}
        description={description}
        breadcrumb={breadcrumb}
        artwork={artwork.src}
        artworkWidth={artwork.width}
        artworkHeight={artwork.height}
        alt={artworkAlt}
        accountLink={(overview ? '' : toolsPath) + '#trading-resources'}
        actionLabel="Explore tools"
      />
      {children}
    </div>
  )
}
