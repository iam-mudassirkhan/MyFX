import type { ComponentPropsWithoutRef } from 'react'
import { visit } from '../../routing'

type Props = ComponentPropsWithoutRef<'a'> & { href: string }

export function SiteLink({ onClick, ...props }: Props) {
  return (
    <a
      {...props}
      onClick={(event) => {
        const link = event.currentTarget
        if (
          event.button !== 0 ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          link.target ||
          link.hasAttribute('download') ||
          event.defaultPrevented
        )
          return
        const url = new URL(link.href)
        onClick?.(event)
        if (event.defaultPrevented || url.origin !== location.origin) return
        if (url.pathname === location.pathname && url.hash) return
        event.preventDefault()
        if (url.pathname === location.pathname) {
          if (url.search !== location.search) {
            visit(url)
            return
          }
          if (location.hash) history.pushState(null, '', url)
          window.scrollTo({ top: 0, behavior: 'instant' })
          return
        }
        visit(url)
      }}
    />
  )
}
