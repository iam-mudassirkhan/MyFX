import { HomeHero } from '../sections/HomeHero'
import { HomeContent } from '../sections/HomeContent'
import { heroMedia, type OpenPreview } from '../data/homepage'

export function Homepage({ open }: { open: OpenPreview }) {
  return (
    <>
      <link rel="preload" as="image" href={heroMedia.src} />
      <HomeHero />
      <HomeContent open={open} />
    </>
  )
}
