import { HomeHero } from '../sections/HomeHero'
import { HomeContent } from '../sections/HomeContent'
import type { OpenPreview } from '../data/homepage'

export function Homepage({ open }: { open: OpenPreview }) {
  return (
    <>
      <link rel="preload" as="image" href="/foxnance/fox-hero.webp" />
      <HomeHero />
      <HomeContent open={open} />
    </>
  )
}
